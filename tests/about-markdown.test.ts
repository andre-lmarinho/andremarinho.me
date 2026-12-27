import { expect, it } from "vitest";
import { experience } from "@/lib/experience";
import { GET } from "@/pages/about/index.md";

it("publishes the About text with every role", async () => {
  const text = await GET().text();

  expect(text).toMatch(/^# About André Marinho\n\nHi, I'm André/);
  for (const { company, roles } of experience) {
    expect(text).toContain(`### ${company}`);
    for (const { title, start } of roles) {
      expect(text).toContain(`- **${title}** (${start} to `);
    }
  }
});
