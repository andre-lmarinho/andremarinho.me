// @vitest-environment node
import { expect, it, vi } from "vitest";
import { getComponents } from "../components";
import { getPosts } from "../posts";
import { getProjects } from "../projects";

const content = vi.hoisted(() => {
  const entry = (id: string, data: Record<string, unknown> = {}) => ({
    id,
    data: { title: id, tags: [], ...data },
  });
  return {
    posts: [
      entry("older", { date: "2026-01-02" }),
      entry("newer", { date: "2026-03-04" }),
      entry("undated"),
    ],
    projects: [
      entry("older", { date: "2026-01-02" }),
      entry("newer", { date: "2026-03-04" }),
      entry("undated"),
    ],
    components: [
      entry("carousel", { title: "Carousel" }),
      entry("navbar", { title: "Navbar" }),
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
