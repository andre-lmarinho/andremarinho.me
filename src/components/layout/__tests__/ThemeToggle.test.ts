import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const media = {
  matches: false,
  listeners: new Set<() => void>(),
  addEventListener: (_type: string, listener: () => void) => {
    media.listeners.add(listener);
  },
};

const setSystemDark = (dark: boolean) => {
  media.matches = dark;
  for (const listener of media.listeners) listener();
};

vi.stubGlobal("matchMedia", () => media);
const scriptPath = "../ThemeToggle.astro?astro&type=script&index=0&lang.ts";
await import(scriptPath);

const root = document.documentElement;

const addToggle = () => {
  const button = document.createElement("button");
  button.setAttribute("data-theme-toggle", "");
  button.innerHTML = "<svg><path /></svg>";
  document.body.append(button);
  return button;
};

const stubFrames = () => {
  const queue: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    queue.push(callback);
    return queue.length;
  });
  return () => {
    while (queue.length > 0) queue.shift()?.(0);
  };
};

beforeEach(() => {
  localStorage.clear();
  root.removeAttribute("data-theme");
  root.removeAttribute("data-theme-switching");
  media.matches = false;
});

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("theme toggle", () => {
  it("toggles the theme, saves the choice, and clears the guard after two frames", () => {
    const flushFrames = stubFrames();
    root.dataset.theme = "light";
    const button = addToggle();

    button
      .querySelector("path")
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(root.dataset.theme).toBe("dark");
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(root.hasAttribute("data-theme-switching")).toBe(true);

    flushFrames();
    expect(root.hasAttribute("data-theme-switching")).toBe(false);
  });

  it("clears a stored choice that matches the system theme", () => {
    stubFrames();
    root.dataset.theme = "dark";
    localStorage.setItem("theme", "dark");
    const button = addToggle();

    button.click();

    expect(root.dataset.theme).toBe("light");
    expect(localStorage.getItem("theme")).toBeNull();
  });

  it("follows system changes when no choice is saved", () => {
    setSystemDark(true);
    expect(root.dataset.theme).toBe("dark");

    setSystemDark(false);
    expect(root.dataset.theme).toBe("light");
  });

  it("keeps a saved choice across system changes and re-applies after swaps", () => {
    localStorage.setItem("theme", "light");
    setSystemDark(true);
    expect(root.dataset.theme).toBe("light");

    root.removeAttribute("data-theme");
    document.dispatchEvent(new Event("astro:after-swap"));
    expect(root.dataset.theme).toBe("light");

    localStorage.removeItem("theme");
    root.removeAttribute("data-theme");
    document.dispatchEvent(new Event("astro:after-swap"));
    expect(root.dataset.theme).toBe("dark");
  });

  it("toggles with D, ignoring typing and modified keys", () => {
    const flushFrames = stubFrames();
    root.dataset.theme = "light";

    document.body.dispatchEvent(
      new KeyboardEvent("keydown", { key: "d", bubbles: true }),
    );
    expect(root.dataset.theme).toBe("dark");

    root.dataset.theme = "light";
    const input = document.createElement("input");
    document.body.append(input);
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "d", bubbles: true }),
    );
    for (const init of [
      { repeat: true },
      { ctrlKey: true },
      { metaKey: true },
      { altKey: true },
      { shiftKey: true },
    ]) {
      document.body.dispatchEvent(
        new KeyboardEvent("keydown", { key: "d", bubbles: true, ...init }),
      );
    }
    expect(root.dataset.theme).toBe("light");

    document.body.dispatchEvent(
      new KeyboardEvent("keydown", { key: "D", bubbles: true }),
    );
    expect(root.dataset.theme).toBe("dark");
    flushFrames();
  });

  it("ignores clicks outside the toggle", () => {
    root.dataset.theme = "light";
    document.body.click();
    expect(root.dataset.theme).toBe("light");
  });
});
