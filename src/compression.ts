import type {
  NormalizedOgImageCompressionOptions,
  OgImageCompression,
} from "./types.js";

export function normalizeCompression(
  compression: OgImageCompression | NormalizedOgImageCompressionOptions | undefined,
): false | NormalizedOgImageCompressionOptions {
  if (compression === false) return false;

  if (compression === true || compression === undefined) {
    return {
      png: {
        compressionLevel: 9,
        palette: false,
      },
    };
  }

  return {
    png: {
      compressionLevel: compression.png?.compressionLevel ?? 9,
      palette: compression.png?.palette ?? false,
      quality: compression.png?.quality,
      effort: compression.png?.effort,
    },
  };
}

export async function compressPng(
  buffer: Buffer,
  compression: false | NormalizedOgImageCompressionOptions,
): Promise<Buffer> {
  if (!compression) return buffer;

  type SharpFactory = typeof import("sharp");
  let sharp: SharpFactory;
  try {
    const sharpModule = (await import("sharp")) as unknown as SharpFactory & {
      default?: SharpFactory;
    };
    sharp = sharpModule.default ?? sharpModule;
  } catch {
    throw new Error(
      "astro-og-images compression requires sharp. Install sharp or set compression: false.",
    );
  }

  return sharp(buffer)
    .png({
      compressionLevel: compression.png.compressionLevel,
      palette: compression.png.palette,
      quality: compression.png.quality,
      effort: compression.png.effort,
    })
    .toBuffer();
}
