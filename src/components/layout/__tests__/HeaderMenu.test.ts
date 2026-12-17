import { afterEach, describe, expect, it } from "vitest";

const scriptPath = "../Header.astro?astro&type=script&index=0&lang.ts";
await import(scriptPath);

const root = document.documentElement;

const addToggle = () => {
  const button = document.createElement("button");
  button.setAttribute("data-menu-toggle", "");
  button.innerHTML = "<svg><path /></svg>";
  document.body.append(button);
  return button;
};

afterEach(() => {
  root.removeAttribute("data-menu-open");
  document.body.replaceChildren();
});

describe("header menu", () => {
  it("opens and closes from a toggle, including clicks on its icon", () => {
    const button = addToggle();

    button
      .querySelector("path")
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(root.hasAttribute("data-menu-open")).toBe(true);

    button.click();
    expect(root.hasAttribute("data-menu-open")).toBe(false);
  });

  it("ignores clicks outside a toggle", () => {
    document.body.click();
    expect(root.hasAttribute("data-menu-open")).toBe(false);
  });

  it("closes after client-side navigation", () => {
    addToggle().click();
    document.dispatchEvent(new Event("astro:after-swap"));
    expect(root.hasAttribute("data-menu-open")).toBe(false);
  });
});
