class PostIndex extends HTMLElement {
  private stopFilters?: () => void;

  connectedCallback() {
    this.stopFilters = initPostFilters(this);
    window.addEventListener("pageshow", this.onPageShow);
  }

  disconnectedCallback() {
    window.removeEventListener("pageshow", this.onPageShow);
    this.stopFilters?.();
    this.stopFilters = undefined;
  }

  private onPageShow = (event: PageTransitionEvent) => {
    if (!event.persisted) return;
    this.stopFilters?.();
    this.stopFilters = initPostFilters(this);
  };
}

if (!customElements.get("post-index")) {
  customElements.define("post-index", PostIndex);
}

function initPostFilters(index: HTMLElement) {
  const filters = index.querySelector<HTMLElement>("[data-post-filters]");
  const status = filters?.querySelector("[data-post-count]");
  if (!filters || !status) return;

  const buttons =
    filters.querySelectorAll<HTMLButtonElement>("[data-post-filter]");
  const posts = Array.from(
    index.querySelectorAll<HTMLElement>("[data-post-tags]"),
    (row) => ({
      row,
      tags: JSON.parse(row.dataset.postTags ?? "[]") as string[],
    }),
  );
  filters.hidden = false;
  const overflow = initFilterOverflow(filters, Array.from(buttons));
  const controller = new AbortController();
  for (const button of buttons) {
    button.addEventListener(
      "click",
      () => {
        const tag = button.dataset.postFilter ?? "";
        let count = 0;
        for (const { row, tags } of posts) {
          row.hidden = tag !== "" && !tags.includes(tag);
          if (!row.hidden) count++;
        }
        for (const filter of buttons) {
          filter.setAttribute("aria-pressed", String(filter === button));
        }
        status.textContent = `${count} ${count === 1 ? "post" : "posts"}`;
        overflow?.update();
      },
      { signal: controller.signal },
    );
  }
  return () => {
    overflow?.cleanup();
    controller.abort();
  };
}

function initFilterOverflow(
  filters: HTMLElement,
  buttons: HTMLButtonElement[],
) {
  const row = filters.querySelector<HTMLElement>("[data-post-filter-row]");
  const toggle = filters.querySelector<HTMLButtonElement>(
    "[data-post-filter-toggle]",
  );
  if (!row || !toggle) return;

  let expanded = toggle.getAttribute("aria-expanded") === "true";
  let lastWidth = -1;
  const update = () => {
    const width = row.getBoundingClientRect().width;
    lastWidth = width;
    const gap = Number.parseFloat(getComputedStyle(row).columnGap) || 0;
    const focused = document.activeElement;

    for (const button of buttons) button.hidden = false;
    const widths = buttons.map(
      (button) => button.getBoundingClientRect().width,
    );
    let used = widths.reduce((sum, buttonWidth) => sum + buttonWidth, 0);
    used += gap * (buttons.length - 1);
    toggle.hidden = used <= width;
    const collapsed = new Set<HTMLButtonElement>();
    if (!toggle.hidden) {
      toggle.setAttribute("aria-expanded", "false");
      used += gap + toggle.getBoundingClientRect().width;
      for (let i = buttons.length - 1; i > 0 && used > width; i--) {
        const button = buttons[i];
        if (button.getAttribute("aria-pressed") === "true") continue;
        collapsed.add(button);
        used -= widths[i] + gap;
      }
    }

    toggle.setAttribute("aria-expanded", String(expanded && !toggle.hidden));
    if (!expanded) {
      for (const button of collapsed) {
        if (focused === button) toggle.focus();
        button.hidden = true;
      }
    }
    if (toggle.hidden && focused === toggle) buttons[0]?.focus();
  };

  const onToggle = () => {
    expanded = !expanded;
    const firstHidden = buttons.find((button) => button.hidden);
    update();
    if (expanded) firstHidden?.focus();
  };
  toggle.addEventListener("click", onToggle);
  const observer = new ResizeObserver(() => {
    if (row.getBoundingClientRect().width !== lastWidth) update();
  });
  update();
  observer.observe(row);
  document.fonts.addEventListener("loadingdone", update);
  return {
    update,
    cleanup() {
      observer.disconnect();
      toggle.removeEventListener("click", onToggle);
      document.fonts.removeEventListener("loadingdone", update);
    },
  };
}
