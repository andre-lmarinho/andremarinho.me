// @vitest-environment node
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { JSDOM } from "jsdom";
import { expect, it, vi } from "vitest";
import WorkExperience from "../WorkExperience.astro";

it("renders inclusive durations with one period for a single-role company", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-01T00:00:00Z"));
  try {
    const container = await AstroContainer.create();
    const html = await container.renderToString(WorkExperience);
    const document = new JSDOM(html).window.document;
    const [independent, duonorth, hemocat] = document.querySelectorAll(
      "#experience + ol > li",
    );

    expect(independent.querySelectorAll("time")).toHaveLength(1);
    expect(independent.querySelector("h3")?.textContent?.trim()).toBe(
      "Full Stack Engineer",
    );
    expect(independent.querySelector("h3 + p")?.textContent).toBe(
      "Independent Contractor",
    );
    expect(independent.textContent).toContain("07.2023 – Present · 3y 06m");
    expect(duonorth.textContent).toContain("08.2017 – 06.2023 · 5y 11m");
    expect(duonorth.textContent).toContain("11.2020 – 06.2023 · 2y 08m");
    expect(hemocat.textContent).toContain("03.2014 – 08.2017 · 3y 06m");
    expect(hemocat.textContent).toContain("08.2015 – 08.2017 · 2y 01m");
    expect(independent.querySelector("time")?.dateTime).toBe("2023-07");
    expect(hemocat.querySelectorAll("h4")).toHaveLength(2);
  } finally {
    vi.useRealTimers();
  }
});
