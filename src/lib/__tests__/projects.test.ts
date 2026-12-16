// @vitest-environment node
import { expect, it, vi } from "vitest";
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
        date: id === "undated" ? undefined : "2026-07-17",
        tags: [],
      },
    };
  },
}));

it("returns null for missing projects", async () => {
  expect(await getProject("missing")).toBeNull();
});

it("returns projects without a publication date", async () => {
  expect(await getProject("undated")).toMatchObject({
    slug: "undated",
    date: "",
  });
});

it("loads both project descriptions", async () => {
  expect(await getProject("turistar")).toMatchObject({
    slug: "turistar",
    summary: "Example project.",
    seoDescription: "A longer description of the example project.",
  });
});
