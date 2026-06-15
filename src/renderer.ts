import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import satori from "satori";
import type { Font, SatoriOptions } from "satori";
import { compressPng } from "./compression.js";
import { resolveFromRoot } from "./paths.js";
import type { NormalizedOgImageCompressionOptions, OgImageJob } from "./types.js";

const require = createRequire(import.meta.url);

export async function renderOgImageJob(
  job: OgImageJob,
  rootDir: string,
  compression: false | NormalizedOgImageCompressionOptions,
): Promise<Buffer> {
  if (job.format !== "png") {
    throw new Error(`Unsupported OG image format: ${job.format}`);
  }

  if (job.fonts.length === 0) {
    throw new Error("At least one local font is required to render an OG image.");
  }

  const fontFiles = job.fonts.map((font) => resolveFromRoot(font.path, rootDir));
  const fonts: Font[] = await Promise.all(
    job.fonts.map(async (font, index) => ({
      name: font.name,
      data: await readFile(fontFiles[index]),
      weight: font.weight,
      style: font.style,
      lang: font.lang,
    })),
  );

  const element = await job.template(job.props);
  const satoriOptions: SatoriOptions = {
    width: job.size.width,
    height: job.size.height,
    fonts,
    debug: job.debug,
  };

  const svg = await satori(element as Parameters<typeof satori>[0], satoriOptions);
  const { Resvg } = require("@resvg/resvg-js") as typeof import("@resvg/resvg-js");
  const renderer = new Resvg(svg, {
    fitTo: { mode: "original" },
    font: {
      loadSystemFonts: false,
      fontFiles,
      defaultFontFamily: job.fonts[0]?.name,
    },
    logLevel: "warn",
  });

  return compressPng(renderer.render().asPng(), compression);
}
