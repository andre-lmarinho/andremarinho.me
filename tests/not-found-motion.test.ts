import { afterEach, describe, expect, it, vi } from "vitest";

const scriptPath = "/src/pages/404.astro?astro&type=script&index=0&lang.ts";
await import(scriptPath);

afterEach(() => {
  window.dispatchEvent(new Event("pagehide"));
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("404 motion", () => {
  const setup = ({ reduced = false, fine = true } = {}) => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: query.includes("reduced-motion") ? reduced : fine,
      })),
    );

    const element = document.createElement("not-found-motion");
    document.body.append(element);

    vi.spyOn(element, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 200,
      height: 100,
    } as DOMRect);

    const move = () => {
      element.dispatchEvent(
        Object.assign(
          new MouseEvent("pointermove", {
            clientX: 200,
            clientY: 0,
          }),
          { pointerType: "mouse" },
        ),
      );
    };

    return { element, move };
  };

  it("follows a mouse when motion is allowed", () => {
    const { element, move } = setup();
    move();
    expect(element.style.getPropertyValue("--nf-x")).toBe("12px");
  });

  it.each([{ reduced: true }, { fine: false }])(
    "disables motion for %o",
    (preferences) => {
      const { element, move } = setup(preferences);
      move();
      expect(element.style.cssText).toBe("");
    },
  );
});
