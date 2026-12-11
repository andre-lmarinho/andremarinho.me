export function initPostFilters() {
  const index = document.querySelector("[data-post-index]");
  const filters = index?.querySelector<HTMLElement>("[data-post-filters]");
  const status = filters?.querySelector("[data-post-count]");
  if (!index || !filters || !status) return;

  const buttons =
    filters.querySelectorAll<HTMLButtonElement>("[data-post-filter]");
  const posts = Array.from(
    index.querySelectorAll<HTMLElement>("[data-post-tags]"),
    (row) => ({
      row,
      tags: JSON.parse(row.dataset.postTags ?? "[]") as string[],
    }),
  );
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
      },
      { signal: controller.signal },
    );
  }
  filters.hidden = false;
  const stopOverflow = initFilterOverflow(filters, Array.from(buttons));
  return () => {
    stopOverflow?.();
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
    let visible = buttons.length;

    toggle.hidden = used <= width;
    if (!toggle.hidden) {
      while (visible > 1) {
        visible--;
        used -= widths[visible] + gap;
        toggle.textContent = `${buttons.length - visible} Show all`;
        if (used + gap + toggle.getBoundingClientRect().width <= width) break;
      }
      if (expanded) toggle.textContent = "Show fewer";
    }

    toggle.setAttribute("aria-expanded", String(expanded && !toggle.hidden));
    if (!expanded) {
      for (const button of buttons.slice(visible)) {
        if (focused === button) toggle.focus();
        button.hidden = true;
      }
    }
    if (toggle.hidden && focused === toggle) buttons[0]?.focus();
  };

  const onToggle = () => {
    expanded = !expanded;
    update();
  };
  toggle.addEventListener("click", onToggle);
  const observer = new ResizeObserver(() => {
    if (row.getBoundingClientRect().width !== lastWidth) update();
  });
  update();
  observer.observe(row);
  document.fonts.addEventListener("loadingdone", update);
  return () => {
    observer.disconnect();
    toggle.removeEventListener("click", onToggle);
    document.fonts.removeEventListener("loadingdone", update);
  };
}
