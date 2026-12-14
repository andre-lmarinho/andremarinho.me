const easings = {
  smooth: (x: number) => x * x * (3 - 2 * x),
  out: (x: number) => 1 - (1 - x) ** 3,
  linear: (x: number) => x,
};

// [time, value, easing into this frame]; time runs from 0 to 1.
type Keyframe = readonly [number, number, (keyof typeof easings)?];

export function sampleKeyframes(t: number, frames: readonly Keyframe[]) {
  let previous = frames[0];
  if (!previous) return 0;
  if (t <= previous[0]) return previous[1];
  for (const frame of frames.slice(1)) {
    const [a, v] = previous;
    const [b, w, ease = "smooth"] = frame;
    if (t <= b) return v + (w - v) * easings[ease]((t - a) / (b - a));
    previous = frame;
  }
  return previous[1];
}

export type Paint = (
  part: string,
  attributes: Record<string, string | number>,
) => void;

type IconAnimation = {
  duration: number;
  draw: (t: number, paint: Paint) => void;
};

const round = (x: number) => Number(x.toFixed(3));
const translate = (x: number, y: number) =>
  `translate(${round(x)} ${round(y)})`;

function home(t: number, paint: Paint) {
  const lift = sampleKeyframes(t, [
    [0, 0],
    [0.09, 0.35],
    [0.23, -0.65, "out"],
    [0.36, 0.12],
    [0.49, 0],
    [0.75, 0],
    [0.85, 0.28],
    [0.96, -0.12],
    [1, 0],
  ]);
  const chimney = sampleKeyframes(t, [
    [0, 0],
    [0.12, 0],
    [0.23, -1.8, "out"],
    [0.34, 0.35],
    [0.45, -0.55],
    [0.58, 0],
    [0.8, 0],
    [0.89, -0.7],
    [1, 0],
  ]);
  const swing = sampleKeyframes(t, [
    [0, 0],
    [0.12, 0],
    [0.35, 1, "out"],
    [0.44, 0.91],
    [0.54, 0.98],
    [0.65, 0.98],
    [0.89, 0],
    [0.94, 0.12],
    [1, 0],
  ]);
  const edge = 9 + 5.95 - 4.15 * swing;
  const upper = 12.1 + 1.1 * swing;
  const lower = 21.5 - 1.25 * swing;
  paint("shell", { transform: translate(0, lift) });
  paint("chimney", { y: round(3 + chimney) });
  paint("door", {
    d: `M9 12.1L${round(edge)} ${round(upper)}L${round(edge)} ${round(lower)}L9 21.5Z`,
    opacity: round(0.72 + 0.21 * swing),
  });
  paint("handle", {
    x: round(Math.max(9, edge - 1.6)),
    opacity: round(0.8 * (1 - swing)),
  });
}

function about(t: number, paint: Paint) {
  const lift = sampleKeyframes(t, [
    [0, 0],
    [0.08, 0.25],
    [0.21, -0.65, "out"],
    [0.33, -0.25],
    [0.75, -0.25],
    [0.91, 0.12],
    [1, 0],
  ]);
  const raise = sampleKeyframes(t, [
    [0, 0],
    [0.28, 0],
    [0.39, 1, "out"],
    [0.77, 1],
    [0.84, 0.12],
    [0.9, 0],
    [1, 0],
  ]);
  const angle = sampleKeyframes(t, [
    [0, 180],
    [0.1, 180],
    [0.18, 174],
    [0.28, 74, "out"],
    [0.38, 6],
    [0.46, 31],
    [0.54, 4],
    [0.62, 31],
    [0.7, 4],
    [0.77, 16],
    [0.9, 155],
    [0.98, 178],
    [1, 180],
  ]);
  const rest = Math.atan2(3.8, 2.13);
  const upperAngle = rest + ((25 * Math.PI) / 180 - rest) * raise;
  const upperLength = Math.hypot(3.8, 2.13);
  const elbowX = 15.02 + upperLength * Math.cos(upperAngle);
  const elbowY = 11.6 + upperLength * Math.sin(upperAngle);
  paint("upper-arm", { d: `M15.02 11.6L${round(elbowX)} ${round(elbowY)}` });
  paint("forearm", {
    transform: `${translate(elbowX, elbowY)} rotate(${round(angle)})`,
  });
  paint("head", { cy: round(5.28 + lift) });
}

function projects(t: number, paint: Paint) {
  const open = sampleKeyframes(t, [
    [0, 0],
    [0.09, 0],
    [0.32, 1, "out"],
    [0.41, 0.96],
    [0.52, 1],
    [0.72, 1],
    [0.9, 0],
    [1, 0],
  ]);
  const rise = sampleKeyframes(t, [
    [0, 0],
    [0.32, 0],
    [0.49, 1, "out"],
    [0.57, 0.94],
    [0.64, 0.98],
    [0.69, 0.98],
    [0.77, 0],
    [1, 0],
  ]);
  const tilt = sampleKeyframes(t, [
    [0, 0],
    [0.32, 0],
    [0.49, -6],
    [0.57, 2],
    [0.68, -1],
    [0.77, 0],
    [1, 0],
  ]);
  const settle = sampleKeyframes(t, [
    [0, 0],
    [0.09, 0.34],
    [0.32, -0.32],
    [0.45, 0],
    [0.76, 0],
    [0.91, 0.26],
    [1, 0],
  ]);
  const lip = 8.8 + 5.2 * open;
  const lx = 2 - 0.65 * open;
  const rx = 22 + 0.65 * open;
  paint("paper-clip", {
    d: `M4 0H20V${round(lip)}L19.6 20.9H4.4L4 ${round(lip)}Z`,
  });
  paint("shell", { transform: translate(0, settle) });
  paint("rear", {
    fill: `color-mix(in srgb,currentColor ${round(100 - 48 * open)}%,var(--color-background))`,
  });
  paint("inside", {
    d: `M3.8 8.5H20.2L${round(rx - 1.1)} ${round(lip + 0.6)}H${round(lx + 1.1)}Z`,
    opacity: round(open),
  });
  paint("paper", {
    transform: `${translate(0, 14.9 - 12.7 * rise)} rotate(${round(tilt)} 12 7)`,
  });
  paint("front", {
    d: `M${round(lx + 1.4)} ${round(lip)}H${round(rx - 1.4)}Q${round(rx)} ${round(lip)} ${round(rx)} ${round(lip + 1.3)}L21.7 19.6Q21.5 21.2 20.2 21.2H3.8Q2.5 21.2 2.3 19.6L${round(lx)} ${round(lip + 1.3)}Q${round(lx)} ${round(lip)} ${round(lx + 1.4)} ${round(lip)}Z`,
  });
}

function posts(t: number, paint: Paint) {
  const shift = sampleKeyframes(t, [
    [0, 0],
    [0.1, 0.3],
    [0.25, -1.1, "out"],
    [0.73, -1.1],
    [0.91, 0.2],
    [1, 0],
  ]);
  const rotation = sampleKeyframes(t, [
    [0, 0],
    [0.14, -4],
    [0.3, 0],
    [0.77, 0],
    [0.9, 2.5],
    [1, 0],
  ]);
  const fold = sampleKeyframes(t, [
    [0, 0],
    [0.13, -2],
    [0.26, 0.8],
    [0.4, 0],
    [0.79, 0],
    [0.9, -0.9],
    [1, 0],
  ]);
  const lineOne = sampleKeyframes(t, [
    [0, 8],
    [0.12, 8],
    [0.22, 0],
    [0.31, 0],
    [0.48, 8, "linear"],
    [1, 8],
  ]);
  const lineTwo = sampleKeyframes(t, [
    [0, 6],
    [0.13, 6],
    [0.25, 0],
    [0.55, 0],
    [0.72, 6, "linear"],
    [1, 6],
  ]);
  const pen = sampleKeyframes(t, [
    [0, 0],
    [0.19, 0],
    [0.3, 1, "out"],
    [0.74, 1],
    [0.85, 0],
    [1, 0],
  ]);
  const penX = sampleKeyframes(t, [
    [0, 19],
    [0.2, 18],
    [0.31, 7],
    [0.48, 15, "linear"],
    [0.55, 7],
    [0.72, 13, "linear"],
    [0.85, 21],
    [1, 21],
  ]);
  const penY = sampleKeyframes(t, [
    [0, 7],
    [0.2, 8],
    [0.31, 12.6],
    [0.48, 12.6],
    [0.51, 10.2],
    [0.55, 16.4],
    [0.72, 16.4],
    [0.85, 9],
    [1, 9],
  ]);
  paint("line-one", {
    d: `M7 12.6h${round(lineOne)}`,
    opacity: lineOne < 0.05 ? 0 : 1,
  });
  paint("line-two", {
    d: `M7 16.4h${round(lineTwo)}`,
    opacity: lineTwo < 0.05 ? 0 : 1,
  });
  paint("sheet", {
    transform: `${translate(shift, 0)} rotate(${round(rotation)} 12 12)`,
  });
  paint("fold", {
    transform: `${translate(0, fold * 0.5)} rotate(${round(fold * 7)} 15 7.5)`,
  });
  paint("pen", {
    opacity: round(pen),
    transform: `${translate(penX, penY)} rotate(40)`,
  });
}

export const iconAnimations = {
  home: { duration: 1180, draw: home },
  about: { duration: 1320, draw: about },
  projects: { duration: 1350, draw: projects },
  posts: { duration: 1450, draw: posts },
} satisfies Record<string, IconAnimation>;

export type IconName = keyof typeof iconAnimations;
