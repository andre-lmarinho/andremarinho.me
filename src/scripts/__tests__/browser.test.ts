import { afterEach, describe, expect, it, vi } from "vitest";
import { initNotFound } from "../browser";

let stopNotFound: (() => void) | undefined;

afterEach(() => {
  window.dispatchEvent(new Event("pagehide"));
  stopNotFound?.();
  stopNotFound = undefined;
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("404 motion", () => {
  const setup = ({ reduced = false, fine = true } = {}) => {
    document.body.innerHTML = "<div data-not-found><h1>404</h1></div>";
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: query.includes("reduced-motion") ? reduced : fine,
      })),
    );
    const element = document.querySelector("[data-not-found]") as HTMLElement;
    vi.spyOn(element, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 200,
      height: 100,
    } as DOMRect);
    stopNotFound = initNotFound();
    const move = (pointerType = "mouse") => {
      const event = Object.assign(
        new MouseEvent("pointermove", {
          clientX: 200,
          clientY: 0,
          cancelable: true,
        }),
        { pointerType },
      );
      element.dispatchEvent(event);
      return event;
    };
    return { element, move };
  };

  it("moves at most 12px and resets on pointer leave", () => {
    const { element, move } = setup();
    move();
    expect(element.style.getPropertyValue("--nf-x")).toBe("12px");
    expect(element.style.getPropertyValue("--nf-y")).toBe("-12px");
    element.dispatchEvent(new Event("pointerleave"));
    expect(element.style.cssText).toBe("");
    stopNotFound?.();
    move();
    expect(element.style.cssText).toBe("");
  });

  it("resumes after a document returns from the back-forward cache", () => {
    const { element, move } = setup();
    move();
    window.dispatchEvent(new Event("pagehide"));
    expect(element.style.cssText).toBe("");
    window.dispatchEvent(new Event("pageshow"));
    move();
    expect(element.style.getPropertyValue("--nf-x")).toBe("12px");
  });

  it.each(["touch", "pen"])(
    "ignores %s input without preventing native gestures",
    (pointerType) => {
      const { element, move } = setup();
      expect(move(pointerType).defaultPrevented).toBe(false);
      expect(element.style.cssText).toBe("");
    },
  );

  it.each([{ reduced: true }, { fine: false }])(
    "disables motion for %o",
    (preferences) => {
      const { element, move } = setup(preferences);
      move();
      expect(element.style.cssText).toBe("");
    },
  );
});
