import { readFile } from "node:fs/promises";
import { join } from "node:path";
import satori from "satori";
import sharp from "sharp";
import { monogram } from "@/lib/site";

const size = { width: 1200, height: 630 };
const fontDir = join(process.cwd(), "src/assets/fonts");

// Dark palette from global.css. Open Graph cards stay dark in both schemes.
const colors = {
  background: "#141414",
  foreground: "#efede9",
  mutedForeground: "#b2afaa",
  primary: "#dcd6ce",
  border: "#323231",
};

const svgDataUri = (svg: string) =>
  `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

// Isometric grid behind project drawings. It follows the 2:1 plan projection
// and fades out before the text column.
const projectBackdrop = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <pattern id="iso" width="96" height="48" patternUnits="userSpaceOnUse">
      <path d="M0 0L96 48M0 48L96 0" fill="none" stroke="${colors.foreground}" stroke-width="1"/>
    </pattern>
    <linearGradient id="fade" x1="220" y1="0" x2="1080" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset="0.55" stop-color="#fff" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#fff" stop-opacity="1"/>
    </linearGradient>
    <radialGradient id="glow" cx="850" cy="315" r="440" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${colors.foreground}" stop-opacity="0.055"/>
      <stop offset="1" stop-color="${colors.foreground}" stop-opacity="0"/>
    </radialGradient>
    <mask id="fade-mask">
      <rect width="1200" height="630" fill="url(#fade)"/>
    </mask>
  </defs>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <rect width="1200" height="630" fill="url(#iso)" opacity="0.065" mask="url(#fade-mask)"/>
</svg>`;

const toPngDataUri = async (svg: string) =>
  `data:image/png;base64,${(
    await sharp(Buffer.from(svg)).png().toBuffer()
  ).toString("base64")}`;

// librsvg ignores @font-face and only sees fonts known to fontconfig. Rendering
// text from a font file registers it for the rest of the process.
let illustrationFonts: Promise<unknown> | undefined;
const registerIllustrationFonts = () => {
  illustrationFonts ??= Promise.all(
    ["InstrumentSans-Regular.ttf", "InstrumentSans-SemiBold.ttf"].map((file) =>
      sharp({
        text: {
          text: "A",
          font: "Instrument Sans",
          fontfile: join(fontDir, file),
        },
      })
        .png()
        .toBuffer(),
    ),
  );
  return illustrationFonts;
};

// Same framing as the header and footer marks: the path's tight 62 × 50 box.
const mark = svgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="12 13 62 50"><path fill="${colors.foreground}" d="${monogram}"/></svg>`,
);

// Mirrors the footer: hatch fill, muted outline, and a radial light catch.
const watermark = svgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="12 13 62 50" fill="none">
    <defs>
      <pattern id="hatch" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <path d="M0 0v1.6" stroke="${colors.foreground}" stroke-width="0.25" opacity="0.16"/>
      </pattern>
      <radialGradient id="light" cx="35" cy="28" r="55" gradientUnits="userSpaceOnUse">
        <stop stop-color="${colors.foreground}" stop-opacity="0.9"/>
        <stop offset="1" stop-color="${colors.foreground}" stop-opacity="0.05"/>
      </radialGradient>
    </defs>
    <path d="${monogram}" fill="url(#hatch)"/>
    <path d="${monogram}" stroke="#3b3b3a" stroke-width="0.75"/>
    <path d="${monogram}" stroke="url(#light)" stroke-width="0.55"/>
  </svg>`,
);

export async function createOpenGraphImage({
  title,
  subtitle,
  description,
  illustration,
  path = "",
}: {
  title: string;
  subtitle?: string;
  description?: string;
  /** Standalone SVG drawn in its own 16:9 viewBox. */
  illustration?: string;
  path?: string;
}) {
  const [instrumentSans, instrumentSansSemiBold, jetBrainsMono] =
    await Promise.all([
      readFile(join(fontDir, "InstrumentSans-Regular.ttf")),
      readFile(join(fontDir, "InstrumentSans-SemiBold.ttf")),
      readFile(join(fontDir, "JetBrainsMono-Regular.ttf")),
    ]);

  // Satori parses embedded SVG as geometry and drops its style block, so
  // rasterize the illustration with the vendored fonts first.
  if (illustration) await registerIllustrationFonts();
  const illustrationSrc = illustration
    ? await toPngDataUri(illustration)
    : undefined;
  const backdropSrc = illustration
    ? await toPngDataUri(projectBackdrop)
    : undefined;

  // Keep long titles clear of the watermark and footer; leave room for a cover.
  const titleSize = illustration
    ? title.length > 24
      ? 48
      : title.length > 14
        ? 56
        : 68
    : title.length > 64
      ? 58
      : title.length > 40
        ? 68
        : 84;

  const card = {
    type: "div",
    props: {
      style: {
        position: "relative",
        boxSizing: "border-box",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        overflow: "hidden",
        backgroundColor: colors.background,
        fontFamily: "Instrument Sans",
        padding: "64px 72px 56px",
      },
      children: [
        ...(backdropSrc
          ? [
              {
                type: "img",
                props: {
                  src: backdropSrc,
                  width: 1200,
                  height: 630,
                  style: {
                    position: "absolute",
                    left: 0,
                    top: 0,
                    width: 1200,
                    height: 630,
                    objectFit: "cover",
                  },
                },
              },
            ]
          : []),
        {
          type: "img",
          props: {
            src: mark,
            width: 55,
            height: 44,
            style: { width: 55, height: 44, objectFit: "contain" },
          },
        },
        ...(illustration
          ? []
          : [
              {
                type: "img",
                props: {
                  src: watermark,
                  width: 500,
                  height: 403,
                  style: {
                    position: "absolute",
                    right: -110,
                    bottom: -110,
                    width: 500,
                    height: 403,
                    objectFit: "contain",
                  },
                },
              },
            ]),
        {
          type: "div",
          props: {
            style: {
              position: "relative",
              display: "flex",
              flexDirection: "column",
              width: "100%",
            },
            children: [
              {
                type: "div",
                props: {
                  style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 40,
                    width: "100%",
                  },
                  children: [
                    {
                      type: "div",
                      props: {
                        style: {
                          display: "flex",
                          flexDirection: "column",
                          flex: illustration ? 1 : undefined,
                          gap: 24,
                          maxWidth: illustration ? undefined : 760,
                        },
                        children: [
                          {
                            type: "div",
                            props: {
                              style: {
                                display: "flex",
                                flexDirection: "column",
                                gap: 14,
                              },
                              children: [
                                {
                                  type: "div",
                                  props: {
                                    style: {
                                      display: "flex",
                                      color: colors.foreground,
                                      fontWeight: 600,
                                      fontSize: titleSize,
                                      lineHeight: 1.05,
                                      letterSpacing: "-0.02em",
                                    },
                                    children: title,
                                  },
                                },
                                ...(subtitle
                                  ? [
                                      {
                                        type: "div",
                                        props: {
                                          style: {
                                            display: "flex",
                                            fontFamily: "JetBrains Mono",
                                            color: colors.mutedForeground,
                                            fontSize: 25,
                                            lineHeight: 1.3,
                                          },
                                          children: subtitle,
                                        },
                                      },
                                    ]
                                  : []),
                              ],
                            },
                          },
                          ...(description
                            ? [
                                {
                                  type: "div",
                                  props: {
                                    style: {
                                      display: "flex",
                                      color: colors.mutedForeground,
                                      fontSize: illustration ? 26 : 28,
                                      lineHeight: 1.4,
                                      maxWidth: illustration ? 520 : 700,
                                    },
                                    children: description,
                                  },
                                },
                              ]
                            : []),
                        ],
                      },
                    },
                    ...(illustration
                      ? [
                          {
                            type: "img",
                            props: {
                              src: illustrationSrc,
                              width: 500,
                              height: 281,
                              style: {
                                width: 500,
                                height: 281,
                                flexShrink: 0,
                                objectFit: "contain",
                              },
                            },
                          },
                        ]
                      : []),
                  ],
                },
              },
              {
                type: "div",
                props: {
                  style: {
                    display: "flex",
                    flexDirection: "column",
                    gap: 22,
                    marginTop: 44,
                  },
                  children: [
                    {
                      type: "span",
                      props: {
                        style: {
                          display: "flex",
                          height: 1,
                          width: "100%",
                          backgroundColor: colors.border,
                        },
                      },
                    },
                    {
                      type: "span",
                      props: {
                        style: {
                          display: "flex",
                          fontFamily: "JetBrains Mono",
                          fontSize: 22,
                          color: colors.primary,
                        },
                        children: `andremarinho.me${path}`,
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
      ],
    },
  };

  const svg = await satori(card as Parameters<typeof satori>[0], {
    ...size,
    fonts: [
      {
        name: "Instrument Sans",
        data: instrumentSans,
        style: "normal",
        weight: 400,
      },
      {
        name: "Instrument Sans",
        data: instrumentSansSemiBold,
        style: "normal",
        weight: 600,
      },
      {
        name: "JetBrains Mono",
        data: jetBrainsMono,
        style: "normal",
        weight: 400,
      },
    ],
  });
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
}
