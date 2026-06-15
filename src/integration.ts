import { fileURLToPath } from "node:url";
import {
  configureOgImages,
  flushQueuedOgImagesToDir,
  getQueuedOgImageCount,
  isQueuedOgImagePath,
  renderQueuedOgImage,
} from "./registry.js";
import type { OgImageIntegrationOptions } from "./types.js";

type AstroLogger = {
  info(message: string): void;
  error(message: string): void;
};

type AstroIntegration = {
  name: string;
  hooks: {
    "astro:config:setup": (args: {
      config: { root: URL };
      command: "dev" | "build" | "preview" | "sync";
    }) => void;
    "astro:server:setup": (args: { server: any; logger: AstroLogger }) => void;
    "astro:build:done": (args: { dir: URL; logger: AstroLogger }) => Promise<void>;
  };
};

export function astroOgImages(
  options: OgImageIntegrationOptions = {},
): AstroIntegration {
  return {
    name: "astro-og-images",
    hooks: {
      "astro:config:setup": ({ config, command }) => {
        configureOgImages({
          rootDir: fileURLToPath(config.root),
          outputDir: options.outputDir ?? "og",
          cacheDir: options.cacheDir ?? ".astro/og-images",
          cache: options.cache ?? true,
          compression: options.compression,
          command,
        });
      },
      "astro:server:setup": ({ server, logger }) => {
        server.middlewares.use(async (request: any, response: any, next: () => void) => {
          if (!request.url) return next();

          const pathname = new URL(request.url, "http://localhost").pathname;
          if (!isQueuedOgImagePath(pathname)) return next();

          try {
            const buffer = await renderQueuedOgImage(pathname);
            if (!buffer) return next();

            response.statusCode = 200;
            response.setHeader("Content-Type", "image/png");
            response.setHeader("Cache-Control", "no-cache");
            response.end(buffer);
          } catch (error) {
            logger.error(error instanceof Error ? error.message : String(error));
            response.statusCode = 500;
            response.end("Failed to render OG image.");
          }
        });
      },
      "astro:build:done": async ({ dir, logger }) => {
        const queued = getQueuedOgImageCount();
        if (queued === 0) {
          logger.info("No OG images queued.");
          return;
        }

        const written = await flushQueuedOgImagesToDir(dir);
        logger.info(`Generated ${written} OG image${written === 1 ? "" : "s"}.`);
      },
    },
  };
}
