# astro-og-images

Generate static Open Graph images during Astro builds from code-owned templates.

It renders a Satori template to SVG, rasterizes it with Resvg, and writes the final PNG into your Astro `dist` folder. In dev, queued images are served by Astro middleware.

## Install

```sh
pnpm add astro-og-images
```

`sharp` is optional and installed by default through `optionalDependencies`. It is used only to compress PNG output. If your target environment cannot install native packages, set `compression: false`.

## Astro Config

```js
// astro.config.mjs
import { defineConfig } from "astro/config";
import { astroOgImages } from "astro-og-images";

export default defineConfig({
  integrations: [
    astroOgImages({
      outputDir: "og",
      compression: true,
    }),
  ],
});
```

## Generate An Image

```tsx
// src/og/card.tsx
export function Card({ title }: { title: string }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        padding: 80,
        background: "#101014",
        color: "white",
        fontFamily: "Inter",
        fontSize: 72,
        fontWeight: 700,
      }}
    >
      {title}
    </div>
  );
}
```

```astro
---
import { getOgImage } from "astro-og-images";
import { Card } from "../og/card";

const image = await getOgImage({
  template: Card,
  props: { title: "Hello OG" },
  path: "hello",
  fonts: [
    {
      name: "Inter",
      path: "./public/fonts/Inter-Bold.ttf",
      weight: 700,
    },
  ],
});
---

<meta property="og:image" content={new URL(image.src, Astro.site)} />
```

The default output is `/og/hello.png` at `1200x630`.

## Compression

Compression is enabled by default and uses `sharp` to keep social images small.

```js
astroOgImages({
  compression: {
    png: {
      compressionLevel: 9,
      palette: false,
    },
  },
});
```

Disable it when native dependencies are not available:

```js
astroOgImages({
  compression: false,
});
```

## Image Component

For inline previews, import the Astro component:

```astro
---
import OgImage from "astro-og-images/component";
import { Card } from "../og/card";
---

<OgImage
  template={Card}
  props={{ title: "Hello OG" }}
  path="hello"
  fonts={[{ name: "Inter", path: "./public/fonts/Inter-Bold.ttf", weight: 700 }]}
  alt=""
/>
```

## Caveats

- Only PNG output is supported.
- At least one local font is required.
- Templates must use styles supported by Satori.
- Each output path must map to one unique template and props set during build.
- Compression requires `sharp`; install it or set `compression: false`.

## License

MIT
