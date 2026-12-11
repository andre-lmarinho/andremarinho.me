// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import cover from "@/content/projects/turistar/cover.webp";
import demo from "@/content/projects/turistar/demo.webp";
import { getProject } from "../projects";

vi.mock("astro:content", () => ({
  getEntry: async (_name: string, id: string) => {
    if (id === "missing") return undefined;
    return {
      id,
      data: {
        title: id,
        summary: "Example project.",
        seoDescription: "A longer description of the example project.",
        date: id === "draft" ? undefined : "2026-07-17",
        tags: [],
        alt: "Cover",
        demo:
          id === "turistar"
            ? { alt: "Demo", caption: "Example screen" }
            : undefined,
      },
    };
  },
}));

afterEach(() => vi.unstubAllEnvs());

it("returns null for missing projects and unpublished drafts", async () => {
  vi.stubEnv("NODE_ENV", "production");
  expect(await getProject("missing")).toBeNull();
  expect(await getProject("draft")).toBeNull();
});

it("allows draft previews during development", async () => {
  vi.stubEnv("NODE_ENV", "development");
  expect((await getProject("draft"))?.date).toBe("");
});

it("loads the project's cover image and both descriptions", async () => {
  expect(await getProject("turistar")).toMatchObject({
    image: { src: cover, alt: "Cover" },
    demo: { src: demo, alt: "Demo", caption: "Example screen" },
    summary: "Example project.",
    seoDescription: "A longer description of the example project.",
  });
});

it("loads a single cover for each project", async () => {
  const project = await getProject("skills");
  expect(project?.image.alt).toBe("Cover");
});
