export type OgImageFormat = "png";

export type OgImageFontWeight =
  | 100
  | 200
  | 300
  | 400
  | 500
  | 600
  | 700
  | 800
  | 900;

export type OgImageFontStyle = "normal" | "italic";

export interface OgImageSize {
  width: number;
  height: number;
}

export interface OgImageFont {
  name: string;
  path: string | URL;
  weight?: OgImageFontWeight;
  style?: OgImageFontStyle;
  lang?: string;
}

export type OgImageTemplate<Props> = (props: Props) => unknown | Promise<unknown>;

export interface GetOgImageOptions<Props = Record<string, unknown>> {
  template: OgImageTemplate<Props>;
  props: Props;
  path: string;
  size?: Partial<OgImageSize>;
  fonts: OgImageFont[];
  format?: OgImageFormat;
  debug?: boolean;
}

export interface OgImageResult {
  src: string;
  width: number;
  height: number;
  format: OgImageFormat;
}

export interface OgImagePngCompressionOptions {
  compressionLevel?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  palette?: boolean;
  quality?: number;
  effort?: number;
}

export interface OgImageCompressionOptions {
  png?: OgImagePngCompressionOptions;
}

export type OgImageCompression = boolean | OgImageCompressionOptions;

export interface OgImageIntegrationOptions {
  outputDir?: string;
  cacheDir?: string;
  cache?: boolean;
  compression?: OgImageCompression;
}

export interface OgImageJob<Props = unknown> {
  publicPath: string;
  template: OgImageTemplate<Props>;
  props: Props;
  size: OgImageSize;
  fonts: OgImageFont[];
  format: OgImageFormat;
  debug: boolean;
  signature: string;
}

export interface NormalizedOgImageCompressionOptions {
  png: {
    compressionLevel: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
    palette: boolean;
    quality?: number;
    effort?: number;
  };
}
