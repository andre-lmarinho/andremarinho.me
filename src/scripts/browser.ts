import { initPostFilters } from "./post-filters";

export function initNotFound() {
  const element = document.querySelector<HTMLElement>("[data-not-found]");
  if (
    !element ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !window.matchMedia("(hover: hover) and (pointer: fine)").matches
  ) {
    return;
  }
  const controller = new AbortController();
  const reset = () => {
    element.style.removeProperty("--nf-x");
    element.style.removeProperty("--nf-y");
  };
  element.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse") return;
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      element.style.setProperty(
        "--nf-x",
        `${Math.max(-12, Math.min(12, ((event.clientX - rect.left) / rect.width - 0.5) * 24))}px`,
      );
      element.style.setProperty(
        "--nf-y",
        `${Math.max(-12, Math.min(12, ((event.clientY - rect.top) / rect.height - 0.5) * 24))}px`,
      );
    },
    { passive: true, signal: controller.signal },
  );
  element.addEventListener("pointerleave", reset, {
    signal: controller.signal,
  });
  window.addEventListener("pagehide", reset, { signal: controller.signal });
  return () => {
    reset();
    controller.abort();
  };
}

export function initBrowser() {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let stopNotFound: (() => void) | undefined;
  let stopPostFilters: (() => void) | undefined;
  const cleanup = () => {
    stopNotFound?.();
    stopNotFound = undefined;
    stopPostFilters?.();
    stopPostFilters = undefined;
  };
  const initPage = () => {
    cleanup();
    stopNotFound = initNotFound();
    stopPostFilters = initPostFilters();
  };
  document.addEventListener("astro:page-load", initPage, options);
  document.addEventListener(
    "astro:before-preparation",
    (event) => {
      if (
        event.navigationType !== "traverse" &&
        event.from.pathname !== event.to.pathname
      )
        window.scrollTo({ top: 0, behavior: "instant" });
    },
    options,
  );
  document.addEventListener("astro:before-swap", cleanup, options);
  window.addEventListener(
    "pageshow",
    (event) => {
      if (event.persisted) initPage();
    },
    options,
  );
  return () => {
    controller.abort();
    cleanup();
  };
}
