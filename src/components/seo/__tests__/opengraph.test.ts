// @vitest-environment node
import { readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { expect, it } from "vitest";
import { renderOpenGraphSvg } from "@/content/projects/turistar/art";
import { createOpenGraphImage } from "../opengraph";

it("generates a complete PNG card with the vendored fonts", async () => {
  const response = await createOpenGraphImage({
    title: "Postgres cursors older than a second trip over timestamps and ids",
    description: "A realistic long headline, so the card renders at its worst.",
    path: "/posts/example",
  });
  const png = new Uint8Array(await response.arrayBuffer());
  const header = new DataView(png.buffer);

  expect(response.headers.get("content-type")).toBe("image/png");
  expect([...png.slice(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  expect([header.getUint32(16), header.getUint32(20)]).toEqual([1200, 630]);
});

it("renders a card without an optional description", async () => {
  const response = await createOpenGraphImage({
    title: "Writing",
    path: "/posts",
  });
  const image = sharp(await response.arrayBuffer());
  const { width, height } = await image.metadata();
  expect([width, height]).toEqual([1200, 630]);
});

it("renders a card with a role subtitle", async () => {
  const response = await createOpenGraphImage({
    title: "André Marinho",
    subtitle: "Software Engineer",
    description: "A short introduction.",
  });
  const image = sharp(await response.arrayBuffer());
  const { width, height } = await image.metadata();
  expect([width, height]).toEqual([1200, 630]);
});

it("renders a card with a project illustration", async () => {
  const response = await createOpenGraphImage({
    title: "Turistar",
    description: "A shared trip planner with maps and budgets.",
    illustration: renderOpenGraphSvg(),
    path: "/projects/turistar",
  });
  const image = sharp(await response.arrayBuffer());
  const { width, height } = await image.metadata();
  expect([width, height]).toEqual([1200, 630]);
});

it("draws illustration text with the vendored font", async () => {
  const render = async (family: string) => {
    const response = await createOpenGraphImage({
      title: "Example",
      illustration: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360"><text x="20" y="180" font-size="60" fill="#fff" font-family="${family}">Completed setup</text></svg>`,
    });
    return Buffer.from(await response.arrayBuffer());
  };
  const vendored = await render("Instrument Sans");
  const fallback = await render("Missing Font");
  expect(vendored.equals(fallback)).toBe(false);
});

// JetBrains Mono advances 0.6em: a 22px footer must fit between the 72px gutters.
it("keeps every post footer inside the card", () => {
  const posts = join(process.cwd(), "src/content/posts");
  const widest = readdirSync(posts)
    .filter((name) => name.endsWith(".mdx"))
    .map((name) => `andremarinho.me/posts/${name.slice(0, -".mdx".length)}`)
    .sort((a, b) => b.length - a.length)[0];
  expect(widest.length * 13.2, `"${widest}" overflows`).toBeLessThan(1056);
});

// OG cards use the site's dark palette regardless of the browser preference.
it("uses the site color tokens in the rendered PNG", async () => {
  const css = await readFile(
    join(process.cwd(), "src/styles/global.css"),
    "utf8",
  );
  const declared = new Map(
    [
      ...css.matchAll(
        /--color-([a-z0-9-]+):\s*light-dark\(\s*#[a-f0-9]{6}\s*,\s*(#[a-f0-9]{6})\s*\)\s*;/gi,
      ),
    ].map(([, name, dark]) => [name, dark.toLowerCase()]),
  );
  const response = await createOpenGraphImage({
    title: "Title",
    description: "Description.",
  });
  const { data, info } = await sharp(await response.arrayBuffer())
    .raw()
    .toBuffer({ resolveWithObject: true });
  const colors = new Set<string>();
  for (let pixel = 0; pixel < data.length; pixel += info.channels) {
    colors.add(`#${data.subarray(pixel, pixel + 3).toString("hex")}`);
  }

  for (const token of [
    "background",
    "foreground",
    "muted-foreground",
    "border",
    "primary",
  ]) {
    const color = declared.get(token);
    expect(color, `global.css is missing --color-${token}`).toBeDefined();
    expect(
      colors.has(color as string),
      `the card no longer uses --color-${token}`,
    ).toBe(true);
  }
});
