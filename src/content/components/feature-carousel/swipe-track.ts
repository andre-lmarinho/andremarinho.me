const SNAP_MS = 500;
const SPEED_TRIGGER = 0.12; // px per ms
const DISPLACEMENT_TRIGGER = 0.2; // share of one slide
const PROJECTION_MS = 320;
const MIN_DRAG_PX = 2;
// A pointer that rests this long before release counts as stopped.
const STALE_VELOCITY_MS = 80;

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

type Drag = {
  pointerId: number;
  pointerX: number;
  startX: number;
  lastX: number;
  lastTime: number;
  velocity: number;
};

// A horizontal track of full-width slides that follows the pointer and
// settles on a slide. The viewport's first child is the moving track.
export class SwipeTrack {
  index = 0;
  #x = 0;
  #frame = 0;
  #drag?: Drag;
  #moved = false;
  readonly #track: HTMLElement;

  constructor(
    readonly viewport: HTMLElement,
    readonly count: number,
    // Asks the owner to select a slide; the owner calls go() back.
    readonly onRelease: (index: number) => void,
    readonly isEnabled: () => boolean,
    signal: AbortSignal,
  ) {
    this.#track = viewport.firstElementChild as HTMLElement;
    const options = { signal };
    viewport.addEventListener("pointerdown", (e) => this.#down(e), options);
    viewport.addEventListener("pointermove", (e) => this.#move(e), options);
    viewport.addEventListener("pointerup", () => this.#release(), options);
    viewport.addEventListener("pointercancel", () => this.#cancel(), options);
    // Without capture yet, leaving the viewport ends the gesture.
    viewport.addEventListener(
      "pointerleave",
      (event) => {
        if (!this.viewport.hasPointerCapture(event.pointerId)) this.#cancel();
      },
      options,
    );
    viewport.addEventListener("dragstart", (e) => e.preventDefault(), options);
    // A drag ends with a click on whatever was under the pointer; drop it.
    viewport.addEventListener(
      "click",
      (event) => {
        // detail is 0 for keyboard activation, which is never a drag.
        if (!this.#moved || event.detail === 0) return;
        this.#moved = false;
        event.preventDefault();
        event.stopPropagation();
      },
      { signal, capture: true },
    );

    const resize = new ResizeObserver(() => this.go(this.index, false));
    resize.observe(viewport);
    signal.addEventListener("abort", () => {
      resize.disconnect();
      cancelAnimationFrame(this.#frame);
    });
  }

  go(index: number, animate = true) {
    cancelAnimationFrame(this.#frame);
    this.index = clamp(index, 0, this.count - 1);

    if (!this.isEnabled()) {
      this.#x = 0;
      this.#track.style.transform = "";
      return;
    }

    const from = this.#x;
    const to = this.index * this.#span();
    if (!animate || reducedMotion.matches || Math.abs(to - from) < 1) {
      this.#render(to);
      return;
    }

    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / SNAP_MS);
      this.#render(from + (to - from) * easeInOutCubic(progress));
      if (progress < 1) this.#frame = requestAnimationFrame(step);
    };
    this.#frame = requestAnimationFrame(step);
  }

  #span() {
    const gap = Number.parseFloat(getComputedStyle(this.#track).columnGap);
    return this.viewport.clientWidth + (gap || 0);
  }

  #render(x: number) {
    this.#x = x;
    this.#track.style.transform = `translate3d(${-x}px, 0, 0)`;
  }

  #down(event: PointerEvent) {
    if (!this.isEnabled() || this.count < 2) return;
    if (!event.isPrimary || event.button !== 0) return;
    cancelAnimationFrame(this.#frame);
    this.#moved = false;
    this.#drag = {
      pointerId: event.pointerId,
      pointerX: event.clientX,
      startX: this.#x,
      lastX: this.#x,
      lastTime: event.timeStamp,
      velocity: 0,
    };
  }

  #move(event: PointerEvent) {
    const drag = this.#drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    const dx = event.clientX - drag.pointerX;

    // Capture only once it is a drag, so a tap still clicks its target.
    if (!this.#moved) {
      if (Math.abs(dx) < MIN_DRAG_PX) return;
      this.#moved = true;
      this.viewport.setPointerCapture(event.pointerId);
    }

    const x = clamp(drag.startX - dx, 0, (this.count - 1) * this.#span());
    drag.velocity = (x - drag.lastX) / (event.timeStamp - drag.lastTime || 1);
    drag.lastX = x;
    drag.lastTime = event.timeStamp;
    this.#render(x);
  }

  #release() {
    const drag = this.#drag;
    this.#drag = undefined;
    if (!drag || !this.#moved) return;

    const span = this.#span();
    const stale = performance.now() - drag.lastTime > STALE_VELOCITY_MS;
    const velocity = stale ? 0 : drag.velocity;
    let target: number;

    if (Math.abs(velocity) > SPEED_TRIGGER) {
      // A flick: land where the current speed would carry the track.
      target = Math.round((this.#x + velocity * PROJECTION_MS) / span);
    } else {
      // A slow drag: move one slide per slide dragged past the trigger,
      // the same distance in either direction.
      const shift = (this.#x - drag.startX) / span;
      const slides = Math.max(
        0,
        Math.ceil(Math.abs(shift) - DISPLACEMENT_TRIGGER),
      );
      target = Math.round(drag.startX / span) + Math.sign(shift) * slides;
    }

    this.onRelease(clamp(target, 0, this.count - 1));
  }

  #cancel() {
    if (!this.#drag) return;
    this.#drag = undefined;
    if (this.#moved) this.onRelease(this.index);
  }
}
