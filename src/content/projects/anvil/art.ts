// The workspace as an optical bench, pulled apart along its axis. Each agent step
// is a numbered plate, the sandbox is the glass chamber, and the app is whatever
// the plate inside it projects. A new step sends the running one back along the
// rail as a checkpoint; leaving the card brings that checkpoint back.
//
// Nothing here uses an SVG id, so any number of covers can share a page.
//
// The same geometry feeds the interactive cover and the static Open Graph art.
type Point = { x: number; y: number };

const ORIGIN = { x: 205, y: 288 };
// Screen direction of the bench, and of the width of everything standing on it.
export const ALONG = { x: 0.93, y: 0.2 };
export const ACROSS = { x: 0.72, y: -0.3 };
const round = (value: number) => Math.round(value * 10) / 10;
export const at = (along: number, across: number, up = 0): Point => ({
  x: round(ORIGIN.x + along * ALONG.x + across * ACROSS.x),
  y: round(ORIGIN.y + along * ALONG.y + across * ACROSS.y - up),
});
const shape = (...points: Point[]) =>
  `M${points.map(({ x, y }) => `${x} ${y}`).join("L")}Z`;
// A sheet facing down the bench, with its own origin at the top left.
const facing = (along: number, up: number, across = 0) => {
  const { x, y } = at(along, across, up);
  return `matrix(${ACROSS.x} ${ACROSS.y} 0 1 ${x} ${y})`;
};
// The three sides of a block that face the viewer.
const block = (
  [from, to]: number[],
  [near, far]: number[],
  [low, high]: number[],
) => ({
  side: shape(
    at(from, near, high),
    at(to, near, high),
    at(to, near, low),
    at(from, near, low),
  ),
  end: shape(
    at(to, near, high),
    at(to, far, high),
    at(to, far, low),
    at(to, near, low),
  ),
  top: shape(
    at(from, near, high),
    at(from, far, high),
    at(to, far, high),
    at(to, near, high),
  ),
});
const hatch = (along: number, [near, far]: number[], height: number) =>
  Array.from({ length: Math.floor((far - near) / 8) }, (_, i) => {
    const { x, y } = at(along, near + 5 + i * 8);
    return `M${x} ${y}v${height}`;
  }).join("");

export const BASE = 20;
const WIDTH = [-12, 177];
const bench = block([-190, 56], WIDTH, [-BASE, 0]);
const stand = block([210, 242], [-8, 238], [-BASE, 0]);

const CHAMBER = { from: -44, to: 44, near: -6, far: 171, height: 114 };
const { from, to, near, far, height } = CHAMBER;
const glass = block([from, to], [near, far], [0, height]);

const PLATE = { w: 165, h: 100, depth: 7 };
const RACK = -104;
const LIFT = 130;
// Every step rewrites part of the one before it.
const plates = [
  {
    step: 1,
    along: RACK - 48,
    code: "M14 46h58M28 60h74M28 74h46M14 88h30",
  },
  {
    step: 2,
    along: 0,
    code: "M46 20h52M14 46h58M28 60h74M112 60h28M28 74h92M14 88h30",
  },
  {
    step: 3,
    along: 0,
    code: "M46 20h52M108 20h40M14 46h104M28 60h48M86 60h62M28 74h92M14 88h30M54 88h40",
  },
].map((plate) => ({
  ...plate,
  ...block(
    [plate.along - PLATE.depth, plate.along],
    [0, PLATE.w],
    [0, PLATE.h],
  ),
}));

// The app, before and after the step: [x, y, width, height] on the screen.
const SCREEN = { along: 230, w: 230, h: 168, depth: 10 };
const screen = block(
  [SCREEN.along - SCREEN.depth, SCREEN.along],
  [0, SCREEN.w],
  [0, SCREEN.h],
);
const parts = [
  { before: [16, 52, 198, 28], after: [16, 48, 198, 60], line: 46 },
  { before: [16, 88, 198, 28], after: [16, 116, 95, 38], line: 60 },
  { before: [16, 124, 198, 28], after: [119, 116, 95, 38], line: 74 },
].map(({ before, after, line }, i) => {
  const start = at(0, PLATE.w - 12, PLATE.h - line);
  const reach = (y: number) =>
    round(at(SCREEN.along - SCREEN.depth, 0, SCREEN.h - y).y - start.y);
  const dx = round(at(SCREEN.along - SCREEN.depth, 0).x - start.x);
  const dy = reach(before[1] + before[3] / 2);
  const toDy = round(
    reach(after[1] + after[3] / 2 + i * 5) - reach(before[1] + before[3] / 2),
  );
  return {
    start,
    style: [
      `--x:${before[0]};--y:${before[1]};--w:${before[2]};--h:${before[3]}`,
      `--to-x:${after[0] - before[0]};--to-y:${after[1] - before[1]}`,
      `--to-w:${after[2] - before[2]};--to-h:${after[3] - before[3]}`,
    ].join(";"),
    ray: [
      `--dx:${dx}`,
      `--dy:${dy}`,
      `--to-dy:${toDy}`,
      `--start-x:${start.x};--start-y:${start.y}`,
    ].join(";"),
    // Rest transforms for the static art; the cover CSS overrides them.
    rayTransform: `matrix(${dx} ${dy} 0 1 ${start.x} ${start.y})`,
    rectTransform: `matrix(${before[2]} 0 0 ${before[3]} ${before[0]} ${before[1]})`,
    pathTransform: `translate(${before[0]} ${before[1]})`,
  };
});

// The light between the plate in the chamber and the back of the screen.
const back = SCREEN.along - SCREEN.depth;
const beam = shape(
  at(0, PLATE.w, PLATE.h),
  at(back, 0, SCREEN.h),
  at(back, 0),
  at(0, PLATE.w),
);

export const benchStyle = `--rack-x:${round(RACK * ALONG.x)};--rack-y:${round(RACK * ALONG.y)};--up:${LIFT}`;

const floor = `matrix(${ALONG.x} ${ALONG.y} ${ACROSS.x} ${ACROSS.y} ${ORIGIN.x} ${ORIGIN.y + BASE})`;
const shadow = (
  [start, end]: number[],
  [left, right]: number[],
  reach: number,
) =>
  `M${start} ${left}L${end} ${left}l${reach} 26V${right + 26}H${start + reach}L${start} ${right}Z`;
const shadows =
  shadow([-190, 56], WIDTH, 34) + shadow([210, 242], [-8, 238], 46);

function scene() {
  const tags = [
    { along: -182, name: "Checkpoints" },
    { along: -34, name: "Sandbox" },
  ]
    .map(({ along, name }) => {
      const { x, y } = at(along, WIDTH[0], -15);
      return `<text class="tag" transform="matrix(${ALONG.x} ${ALONG.y} 0 1 ${x} ${y})">${name}</text>`;
    })
    .join("");

  const benchRail = [40, 125]
    .map((across) => {
      const a = at(-190, across);
      const b = at(56, across);
      return `M${a.x} ${a.y}L${b.x} ${b.y}`;
    })
    .join("");

  const rackRail = [RACK - 48, RACK, 0]
    .map((along) => {
      const a = at(along + 3, -6);
      const b = at(along + 3, PLATE.w + 6);
      return `M${a.x} ${a.y}L${b.x} ${b.y}`;
    })
    .join("");

  const chamberPane =
    shape(
      at(from, far),
      at(to, far),
      at(to, far, height),
      at(from, far, height),
    ) +
    shape(
      at(from, near),
      at(from, far),
      at(from, far, height),
      at(from, near, height),
    );

  const plateMarks = plates
    .map(({ step, along, code, side, end, top }) => {
      const pane = step === 2 ? `<path class="pane" d="${chamberPane}"/>` : "";
      const rest = step === 3 ? ` transform="translate(0 ${-LIFT})"` : "";
      return `${pane}<g class="plate step-${step}"${rest}><path class="edge" d="${side + top}"/><path class="face" d="${end}"/><g transform="${facing(along, PLATE.h)}"><text x="13" y="28">${step}</text><path class="code" d="${code}"/></g></g>`;
    })
    .join("");

  const rayMarks = parts
    .map(
      ({ ray, rayTransform }) =>
        `<path class="ray" style="${ray}" transform="${rayTransform}" d="M0 0H1"/>`,
    )
    .join("");

  const glint = [12, 22, 60]
    .map((along) => {
      const a = at(from + along, near, 18);
      const b = at(from + along + 18, near, height - 14);
      return `M${a.x} ${a.y}L${b.x} ${b.y}`;
    })
    .join("");

  const partMarks = parts
    .map(
      ({ style, rectTransform, pathTransform }, i) =>
        `<g class="part${i === 0 ? " changed" : ""}" style="${style}"><rect width="1" height="1" transform="${rectTransform}"/><path d="M10 11h56M10 19h34" transform="${pathTransform}"/></g>`,
    )
    .join("");

  return `<path class="shade" transform="${floor}" d="${shadows}"/>

  <path class="top" d="${bench.top}"/>
  <path class="side" d="${bench.side}"/>
  <path class="side end" d="${bench.end}"/>
  <path class="hatch" d="${hatch(56, WIDTH, BASE)}"/>
  <path class="rail" d="${benchRail}"/>
  ${tags}
  <path class="rail" d="${rackRail}"/>
  ${plateMarks}

  <path class="ray beam" d="${beam}"/>
  ${rayMarks}

  <path class="pane front" d="${glass.side + glass.end}"/>
  <path class="glint" d="${glint}"/>
  <path class="frame" d="${glass.top}"/>

  <path class="top" d="${stand.top}"/>
  <path class="side" d="${stand.side}"/>
  <path class="side end" d="${stand.end}"/>
  <path class="hatch" d="${hatch(242, [-8, 238], BASE)}"/>
  <path class="edge" d="${screen.side + screen.top}"/>
  <path class="face" d="${screen.end}"/>
  <g transform="${facing(SCREEN.along, SCREEN.h)}">
    <text class="heading" x="16" y="34">Blog</text>
    <path class="menu" d="M138 28h18M167 28h18M196 28h18"/>
    ${partMarks}
  </g>`;
}

export function renderCoverSvg() {
  return `<svg class="optics" viewBox="0 0 640 360" aria-hidden="true">${scene()}</svg>`;
}

// Static dark treatment for Open Graph images: same geometry, no ambient backdrop,
// no motion, and colors resolved so sharp can rasterize it on its own.
const colors = {
  ground: "#141414",
  ink: "#efede9",
  line: "#8a8987",
  body: "#333332",
  card: "#474645",
  dim: "#242423",
  shadow: "#000000",
  lifted: "#a6a4a2",
};

export function renderOpenGraphSvg() {
  const style = `
    text { font-family: 'Instrument Sans', 'DejaVu Sans', sans-serif; font-size: 22px; font-weight: 600; fill: ${colors.ink}; stroke: none; }
    .shade { fill: ${colors.shadow}; opacity: 0.5; }
    .top, .side { fill: ${colors.body}; stroke: ${colors.ink}; stroke-width: 1.4; }
    .end { fill: ${colors.dim}; }
    .hatch { stroke: ${colors.ink}; opacity: 0.45; }
    .rail { stroke: ${colors.line}; }
    .tag { font-size: 14.5px; }
    .edge { fill: ${colors.dim}; stroke: ${colors.ink}; stroke-width: 1.3; }
    .face { fill: ${colors.card}; stroke: ${colors.ink}; stroke-width: 1.4; }
    .code { stroke: ${colors.line}; stroke-width: 6; }
    .step-3 .face { fill: ${colors.ink}; }
    .step-3 .edge { fill: ${colors.lifted}; }
    .step-3 .code { stroke: ${colors.ground}; }
    .step-3 text { fill: ${colors.ground}; }
    .pane { fill: #ffffff; fill-opacity: 0.04; stroke: ${colors.line}; }
    .front { stroke: ${colors.ink}; stroke-width: 1.4; }
    .glint { stroke: ${colors.line}; stroke-width: 1.2; opacity: 0.7; }
    .frame { fill: none; stroke: ${colors.ink}; stroke-width: 2.4; }
    .ray { fill: none; stroke: ${colors.ink}; stroke-width: 1.2; vector-effect: non-scaling-stroke; }
    .beam { fill: #ffffff; fill-opacity: 0.11; stroke: none; opacity: 1; }
    .heading { font-size: 23px; }
    .menu { stroke: ${colors.line}; stroke-width: 4; }
    .part rect { fill: ${colors.dim}; stroke: ${colors.line}; vector-effect: non-scaling-stroke; }
    .part path { stroke: ${colors.line}; stroke-width: 4; }
    .changed rect { fill: ${colors.dim}; }
    .changed path { stroke: ${colors.line}; }
  `;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><style>${style}</style>${scene()}</svg>`;
}
