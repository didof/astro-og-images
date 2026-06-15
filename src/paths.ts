import { isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function cleanOutputDir(outputDir: string): string {
  const cleaned = outputDir.replace(/^\/+|\/+$/g, "");
  return cleaned || "og";
}

export function ensureFormatExtension(path: string, format: string): string {
  return /\.[a-z0-9]+$/i.test(path) ? path : `${path}.${format}`;
}

export function normalizePublicPath(
  inputPath: string,
  outputDir: string,
  format: string,
): string {
  const cleanedOutputDir = cleanOutputDir(outputDir);
  const withoutLeadingSlash = inputPath.replace(/^\/+/, "");
  const withOutputDir = withoutLeadingSlash.startsWith(`${cleanedOutputDir}/`)
    ? withoutLeadingSlash
    : `${cleanedOutputDir}/${withoutLeadingSlash}`;

  return `/${ensureFormatExtension(withOutputDir, format)}`;
}

export function resolveFromRoot(pathOrUrl: string | URL, rootDir: string): string {
  if (pathOrUrl instanceof URL) {
    return fileURLToPath(pathOrUrl);
  }

  return isAbsolute(pathOrUrl) ? pathOrUrl : resolve(rootDir, pathOrUrl);
}
