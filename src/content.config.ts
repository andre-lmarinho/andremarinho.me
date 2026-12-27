import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const date = z
  .union([z.string(), z.date()])
  .optional()
  .transform((value) =>
    value instanceof Date ? value.toISOString().slice(0, 10) : value,
  );

const tags = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((value) =>
    typeof value === "string"
      ? value.split(",").map((tag) => tag.trim())
      : (value ?? []),
  );

const posts = defineCollection({
  loader: glob({ pattern: "**/*.mdx", base: "./src/content/posts" }),
  schema: z.object({
    title: z.string().trim().min(1),
    description: z.string(),
    date,
    tags,
    project: z.string().optional(),
  }),
});

const projects = defineCollection({
  loader: glob({
    pattern: "*/index.mdx",
    base: "./src/content/projects",
    generateId: ({ entry }) => entry.split("/")[0],
  }),
  schema: z.object({
    title: z.string().trim().min(1),
    summary: z.string().trim().min(1),
    seoDescription: z.string().trim().min(1),
    date,
    tags,
    link: z.string().optional(),
    architecture: z.string().optional(),
    result: z.object({ value: z.string(), text: z.string() }).optional(),
    category: z.enum(["case-study", "developer-tool"]).default("case-study"),
  }),
});

const components = defineCollection({
  loader: glob({
    pattern: "*/index.mdx",
    base: "./src/content/components",
    generateId: ({ entry }) => entry.split("/")[0],
  }),
  schema: z.object({
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    date,
    tags,
  }),
});

export const collections = { posts, projects, components };
