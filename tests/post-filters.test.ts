import { expect, it, vi } from "vitest";
import "@/components/content/post-filters";

it("filters by an exact tag, announces the count, and restores all posts", () => {
  document.body.innerHTML = `
    <post-index>
      <div data-post-filters hidden>
        <button data-post-filter="" aria-pressed="true">All</button>
        <button data-post-filter="AI" aria-pressed="false">AI</button>
        <p data-post-count role="status"></p>
      </div>
      <ol>
        <li data-post-tags='["AI","Career"]'>One</li>
        <li data-post-tags='["AI Agents"]'>Two</li>
        <li data-post-tags='[]'>Three</li>
      </ol>
    </post-index>`;

  const index = document.querySelector("post-index");
  if (!index) throw new Error("Missing post index");
  try {
    const all = document.querySelector<HTMLButtonElement>(
      '[data-post-filter=""]',
    );
    const ai = document.querySelector<HTMLButtonElement>(
      '[data-post-filter="AI"]',
    );
    const visiblePosts = () =>
      index.querySelectorAll("[data-post-tags]:not([hidden])");
    expect(
      document.querySelector("[data-post-filters]")?.hasAttribute("hidden"),
    ).toBe(false);
    ai?.click();
    expect(visiblePosts()).toHaveLength(1);
    expect(visiblePosts()[0]?.textContent).toBe("One");
    expect(ai?.getAttribute("aria-pressed")).toBe("true");
    expect(all?.getAttribute("aria-pressed")).toBe("false");
    expect(document.querySelector("[data-post-count]")?.textContent).toBe(
      "1 post",
    );

    all?.click();
    expect(visiblePosts()).toHaveLength(3);
    expect(ai?.getAttribute("aria-pressed")).toBe("false");

    index.remove();
    ai?.click();
    expect(visiblePosts()).toHaveLength(3);
    document.body.append(index);
    ai?.click();
    expect(visiblePosts()).toHaveLength(1);
  } finally {
    document.body.replaceChildren();
  }
});

it("reserves room for the toggle, expands and collapses, and responds to resize", () => {
  document.body.innerHTML = `
    <template>
      <post-index>
        <div data-post-filters hidden>
          <fieldset data-post-filter-row style="column-gap: 8px">
            <button data-post-filter=""></button>
            <button data-post-filter="A"></button>
            <button data-post-filter="B"></button>
            <button data-post-filter="C"></button>
            <button data-post-filter-toggle aria-expanded="false" hidden></button>
          </fieldset>
          <p data-post-count></p>
        </div>
      </post-index>
    </template>`;

  const index = document.querySelector("template")?.content.firstElementChild;
  const row = index?.querySelector("[data-post-filter-row]");
  const toggle = index?.querySelector<HTMLButtonElement>(
    "[data-post-filter-toggle]",
  );
  if (!index || !row || !toggle) throw new Error("Missing filter controls");

  let width = 190;
  let resize: (() => void) | undefined;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(update: () => void) {
        resize = update;
      }
      observe() {}
      disconnect() {
        resize = undefined;
      }
    },
  );
  const fonts = Object.getOwnPropertyDescriptor(document, "fonts");
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: new EventTarget(),
  });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      return new DOMRect(
        0,
        0,
        this === row ? width : this === toggle ? 70 : 50,
      );
    },
  );

  const visibleFilters = () =>
    row.querySelectorAll("[data-post-filter]:not([hidden])");
  try {
    document.body.append(index);
    expect(visibleFilters()).toHaveLength(2);
    expect(toggle.hidden).toBe(false);

    toggle.click();
    expect(visibleFilters()).toHaveLength(4);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(visibleFilters()[2]);

    const lastFilter = row.querySelector<HTMLButtonElement>(
      '[data-post-filter="C"]',
    );
    lastFilter?.click();

    toggle.click();
    expect(visibleFilters()).toHaveLength(2);
    expect(visibleFilters()[1]).toBe(lastFilter);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    width = 240;
    resize?.();
    expect(visibleFilters()).toHaveLength(4);
    expect(toggle.hidden).toBe(true);
  } finally {
    document.body.replaceChildren();
    if (fonts) Object.defineProperty(document, "fonts", fonts);
    else Reflect.deleteProperty(document, "fonts");
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
