// @vitest-environment node
import { expect, it, vi } from "vitest";
import { getComponents, getPosts, getProjects } from "../content";

const content = vi.hoisted(() => {
  const entry = (
    collection: "posts" | "projects" | "components",
    id: string,
    data: Record<string, unknown> = {},
  ) => ({
    id,
    collection,
    data: { title: id, tags: [], ...data },
  });
  return {
    posts: [
      entry("posts", "older", { date: "2026-01-02" }),
      entry("posts", "newer", { date: "2026-03-04" }),
      entry("posts", "undated"),
    ],
    projects: [
      entry("projects", "older", { date: "2026-01-02" }),
      entry("projects", "newer", { date: "2026-03-04" }),
      entry("projects", "undated"),
    ],
    components: [
      entry("components", "carousel", { title: "Carousel" }),
      entry("components", "navbar", { title: "Navbar" }),
    ],
  };
});

vi.mock("astro:content", () => ({
  getCollection: async (name: keyof typeof content) => content[name],
}));

it("orders posts newest first and keeps undated entries last", async () => {
  expect((await getPosts()).map(({ id }) => id)).toEqual([
    "newer",
    "older",
    "undated",
  ]);
});

it("orders projects newest first and keeps undated entries last", async () => {
  expect((await getProjects()).map(({ id }) => id)).toEqual([
    "newer",
    "older",
    "undated",
  ]);
});

it("orders components by title", async () => {
  expect((await getComponents()).map(({ id }) => id)).toEqual([
    "carousel",
    "navbar",
  ]);
});
