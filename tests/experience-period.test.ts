// @vitest-environment node
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { afterEach, expect, it, vi } from "vitest";
import ExperiencePeriod from "@/components/about/ExperiencePeriod.astro";

afterEach(() => {
  vi.useRealTimers();
});

it.each([
  ["2023-07", "2023-07", "0y 01m"],
  ["2023-01", "2023-12", "1y 00m"],
  ["2022-08", "2023-03", "0y 08m"],
  ["2020-11", "2023-06", "2y 08m"],
])(
  "calculates inclusive duration from %s to %s",
  async (start, end, expected) => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ExperiencePeriod, {
      props: { start, end, class: "" },
    });

    expect(html).toContain(expected);
  },
);

it("calculates ongoing duration using the current month", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-01T00:00:00Z"));

  const container = await AstroContainer.create();
  const html = await container.renderToString(ExperiencePeriod, {
    props: { start: "2023-07", class: "" },
  });

  expect(html).toContain("3y 06m");
});
