import { constants } from "node:fs";
import {
  access,
  mkdir,
  readFile,
  stat,
  writeFile,
} from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeCompression } from "./compression.js";
import { sha256, stableStringify } from "./hash.js";
import { cleanOutputDir, normalizePublicPath, resolveFromRoot } from "./paths.js";
import { renderOgImageJob } from "./renderer.js";
import type {
  GetOgImageOptions,
  NormalizedOgImageCompressionOptions,
  OgImageFormat,
  OgImageIntegrationOptions,
  OgImageJob,
  OgImageResult,
  OgImageSize,
} from "./types.js";

interface OgImageRuntime {
  rootDir: string;
  outputDir: string;
  cacheDir: string;
  cache: boolean;
  command: "dev" | "build" | "preview" | "sync";
  compression: false | NormalizedOgImageCompressionOptions;
}

const DEFAULT_SIZE: OgImageSize = {
  width: 1200,
  height: 630,
};

interface OgImageStore {
  runtime: OgImageRuntime;
  jobs: Map<string, OgImageJob<any>>;
}

const STORE_KEY = Symbol.for("astro-og-images.store");

const store = ((globalThis as unknown as Record<symbol, OgImageStore>)[
  STORE_KEY
] ??= {
  runtime: {
    rootDir: process.cwd(),
    outputDir: "og",
    cacheDir: join(process.cwd(), ".astro", "og-images"),
    cache: true,
    command: "build",
    compression: normalizeCompression(undefined),
  },
  jobs: new Map<string, OgImageJob<any>>(),
});

export function configureOgImages(
  options: OgImageIntegrationOptions &
    Partial<Pick<OgImageRuntime, "rootDir" | "command">>,
): void {
  const rootDir = options.rootDir ?? store.runtime.rootDir;
  const outputDir = cleanOutputDir(options.outputDir ?? store.runtime.outputDir);

  store.runtime = {
    rootDir,
    outputDir,
    cacheDir: options.cacheDir
      ? resolveFromRoot(options.cacheDir, rootDir)
      : join(rootDir, ".astro", "og-images"),
    cache: options.cache ?? store.runtime.cache,
    command: options.command ?? store.runtime.command,
    compression: normalizeCompression(options.compression ?? store.runtime.compression),
  };
}

export async function getOgImage<Props>(
  options: GetOgImageOptions<Props>,
): Promise<OgImageResult> {
  const format: OgImageFormat = options.format ?? "png";
  const size: OgImageSize = {
    width: options.size?.width ?? DEFAULT_SIZE.width,
    height: options.size?.height ?? DEFAULT_SIZE.height,
  };
  const publicPath = normalizePublicPath(
    options.path,
    store.runtime.outputDir,
    format,
  );
  const signature = stableStringify({
    template: options.template,
    props: options.props,
    size,
    fonts: options.fonts,
    format,
    debug: options.debug ?? false,
  });

  const existing = store.jobs.get(publicPath);
  const job: OgImageJob<Props> = {
    publicPath,
    template: options.template,
    props: options.props,
    size,
    fonts: options.fonts,
    format,
    debug: options.debug ?? false,
    signature,
  };

  if (existing && existing.signature !== signature) {
    if (store.runtime.command === "dev") {
      store.jobs.set(publicPath, job);
      return {
        src: publicPath,
        width: size.width,
        height: size.height,
        format,
      };
    }

    throw new Error(
      `Conflicting OG image jobs registered for ${publicPath}. Use a unique path per image.`,
    );
  }

  if (!existing) {
    store.jobs.set(publicPath, job);
  }

  return {
    src: publicPath,
    width: size.width,
    height: size.height,
    format,
  };
}

export function getQueuedOgImageCount(): number {
  return store.jobs.size;
}

export function isQueuedOgImagePath(pathname: string): boolean {
  return store.jobs.has(pathname);
}

export async function renderQueuedOgImage(pathname: string): Promise<Buffer | null> {
  const job = store.jobs.get(pathname);
  if (!job) return null;

  return renderWithCache(job);
}

export async function flushQueuedOgImagesToDir(outputDirUrl: URL): Promise<number> {
  const outputRoot = fileURLToPath(outputDirUrl);
  let written = 0;

  for (const job of store.jobs.values()) {
    const buffer = await renderWithCache(job);
    const destination = join(outputRoot, job.publicPath.replace(/^\/+/, ""));
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, buffer);
    written += 1;
  }

  return written;
}

async function renderWithCache(job: OgImageJob): Promise<Buffer> {
  const hash = await computeJobHash(job);
  const cacheFile = join(store.runtime.cacheDir, `${hash}.${job.format}`);

  if (store.runtime.cache && (await exists(cacheFile))) {
    return readFile(cacheFile);
  }

  const buffer = await renderOgImageJob(
    job,
    store.runtime.rootDir,
    store.runtime.compression,
  );

  if (store.runtime.cache) {
    await mkdir(store.runtime.cacheDir, { recursive: true });
    await writeFile(cacheFile, buffer);
  }

  return buffer;
}

async function computeJobHash(job: OgImageJob): Promise<string> {
  const fontHashes = await Promise.all(
    job.fonts.map(async (font) => {
      const fontPath = resolveFromRoot(font.path, store.runtime.rootDir);
      const [contents, metadata] = await Promise.all([
        readFile(fontPath),
        stat(fontPath),
      ]);

      return {
        name: font.name,
        path: fontPath,
        weight: font.weight,
        style: font.style,
        lang: font.lang,
        size: metadata.size,
        hash: sha256(contents),
      };
    }),
  );

  return sha256(
    stableStringify({
      template: job.template,
      props: job.props,
      size: job.size,
      fonts: fontHashes,
      format: job.format,
      debug: job.debug,
      compression: store.runtime.compression,
    }),
  );
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}
