import { satteri } from "@astrojs/markdown-satteri";
import mdx from "@astrojs/mdx";
import vercel from "@astrojs/vercel";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, sharpImageService } from "astro/config";
import { siteUrl } from "./src/lib/site.ts";

export default defineConfig({
  site: siteUrl,
  output: "static",
  adapter: vercel(),
  integrations: [mdx()],
  markdown: {
    processor: satteri({
      features: { smartPunctuation: false },
      hastPlugins: [
        {
          name: "article-markup",
          element: {
            filter: ["a", "pre"],
            visit(node, context) {
              if (node.tagName === "a") {
                const href = String(node.properties.href ?? "");
                if (URL.parse(href, siteUrl)?.origin !== siteUrl) {
                  context.setProperty(node, "target", "_blank");
                  context.setProperty(node, "rel", "noopener noreferrer");
                }
              } else {
                context.setProperty(node, "tabIndex", 0);
              }
            },
          },
        },
      ],
    }),
    shikiConfig: {
      themes: {
        light: "github-light-default",
        dark: "github-dark-default",
      },
      defaultColor: "light-dark()",
      wrap: false,
    },
  },
  image: {
    service: sharpImageService({
      avif: { quality: 47, effort: 3 },
      webp: { quality: 75 },
    }),
  },
  vite: { plugins: [tailwindcss()] },
});
