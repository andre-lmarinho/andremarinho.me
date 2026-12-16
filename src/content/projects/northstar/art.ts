// The product as an instrument for reading a sky. Events are the stars engraved
// on the plate, and never move. A signal is the figure someone names among them,
// raised off the plate. An outcome is the part of the rim the rule points at.
// Turning the rule to another outcome raises the signal associated with it.
//
// Nothing here uses an SVG id, so any number of covers can share a page.
//
// The same geometry feeds the interactive cover and the static Open Graph art.
type Point = [x: number, y: number];

const CENTER = { x: 320, y: 174 };
const TILT = 0.6;
const RIM = { inner: 204, outer: 238, edge: 252, depth: 22 };
const RISE = 44;
const round = (value: number) => Math.round(value * 10) / 10;
const plate = `matrix(1 0 0 ${TILT} ${CENTER.x} ${CENTER.y})`;
const project = ([x, y]: Point) => ({
  x: round(CENTER.x + x),
  y: round(CENTER.y + y * TILT),
});
const polar = (degrees: number, radius: number): Point => {
  const angle = (degrees * Math.PI) / 180;
  return [round(Math.cos(angle) * radius), round(Math.sin(angle) * radius)];
};

// Each outcome takes a quarter of the rim. Labels on the near side are turned
// to read from the front.
const outcomes = [
  { name: "Revenue", middle: 45, turn: -45 },
  { name: "Conversion", middle: 135, turn: 45 },
  { name: "Activation", middle: 225, turn: -45 },
  { name: "Time to value", middle: 315, turn: 45 },
].map(({ name, middle, turn }) => {
  const [from, to] = [middle - 44.2, middle + 44.2];
  const near = middle < 180;
  const [x, y] = polar(middle, near ? 225 : 211);
  return {
    name,
    key: name.split(" ")[0].toLowerCase(),
    label: `translate(${x} ${y}) rotate(${turn})`,
    sector:
      `M${polar(from, RIM.outer).join(" ")}A${RIM.outer} ${RIM.outer} 0 0 1 ${polar(to, RIM.outer).join(" ")}` +
      `L${polar(to, RIM.inner).join(" ")}A${RIM.inner} ${RIM.inner} 0 0 0 ${polar(from, RIM.inner).join(" ")}Z`,
  };
});

// A signal lists the events it gathers, and the strokes that join them.
const signals: {
  name: string;
  key: string;
  events: Point[];
  strokes: number[][];
  tag: { x: number; w: number };
}[] = [
  {
    name: "Completed setup",
    key: "setup",
    events: [
      [-34, 126],
      [-80, 88],
      [-118, 118],
      [-158, 72],
      [-112, 34],
    ],
    strokes: [[0, 1, 2, 3, 4]],
    tag: { x: 150, w: 138 },
  },
  {
    name: "Invited teammate",
    key: "invite",
    events: [
      [30, 118],
      [76, 84],
      [64, 32],
      [122, 104],
      [164, 60],
      [128, 146],
    ],
    strokes: [
      [0, 1, 3, 4],
      [1, 2],
      [3, 5],
    ],
    tag: { x: 346, w: 140 },
  },
];

// A fixed scatter, so the sky is the same on every build. Nothing lands on the
// center or crowds an event that belongs to a signal.
const named = signals.flatMap(({ events }) => events);
const stars = Array.from({ length: 170 }, (_, i): Point => {
  const [x, y] = polar(i * 137.5, 196 * Math.sqrt((i + 0.5) / 170));
  return [
    Math.round(x + Math.sin(i * 12.9) * 8),
    Math.round(y + Math.sin(i * 78.2) * 8),
  ];
}).filter(
  ([x, y], i) =>
    i % 5 !== 2 &&
    Math.hypot(x, y) > 34 &&
    Math.hypot(x, y) < 194 &&
    named.every((event) => Math.hypot(event[0] - x, event[1] - y) > 15),
);
const dots = (points: Point[]) =>
  points.map(([x, y]) => `M${x} ${y}h0`).join("");

const { edge, depth } = RIM;
const left = CENTER.x - edge;
const wall = `M${left} ${CENTER.y}v${depth}a${edge} ${edge * TILT} 0 0 0 ${edge * 2} 0v${-depth}Z`;
const wallHatch = Array.from({ length: 59 }, (_, i) => {
  const { x, y } = project(polar(3 + i * 3, edge));
  return `M${x} ${y}v${depth}`;
}).join("");
const rule = "M-44-7H152L207 0 152 7H-44Z";

export const skyStyle = `--rise:${-RISE}px`;

function sceneContent() {
  const chartGrid = Array.from(
    { length: 24 },
    (_, i) =>
      `M${polar(i * 15, 292).join(" ")}L${polar(i * 15, 480).join(" ")}`,
  ).join("");
  const engraving = [30, 58, 86, 114, 142, 170]
    .map((r) => `<circle cy="${round((r - 196) * 0.62)}" r="${r}"/>`)
    .join("");
  const outcomeMarks = outcomes
    .map(
      ({ name, key, sector, label }) =>
        `<g class="outcome ${key}"><path d="${sector}"/><text transform="${label}">${name}</text></g>`,
    )
    .join("");
  const traces = signals
    .map(({ key, events, strokes }) => {
      const d = strokes
        .map((stroke) => `M${stroke.map((i) => events[i].join(" ")).join("L")}`)
        .join("");
      return `<path class="trace ${key}" d="${d}"/>`;
    })
    .join("");

  const signalMarks = signals
    .map(({ name, key, events, strokes, tag }) => {
      const points = events.map(project);
      const stems = points
        .map(
          ({ x, y }, i) =>
            `<path class="stem" pathLength="1" style="--nth:${i}" d="M${x} ${y}v${-RISE}"/>`,
        )
        .join("");
      const joining = strokes
        .map(
          (stroke) =>
            `<path class="stroke" pathLength="1" d="M${stroke.map((i) => `${points[i].x} ${points[i].y - RISE}`).join("L")}"/>`,
        )
        .join("");
      const nodes = points
        .map(
          ({ x, y }, i) =>
            `<circle class="node" style="--nth:${i}"${key === "setup" ? ` transform="translate(0 -${RISE})"` : ""} cx="${x}" cy="${y}" r="5.5"/>`,
        )
        .join("");
      return `<g class="signal ${key}">
      ${stems}
      ${joining}
      ${nodes}
      <g class="tag">
        <rect x="${tag.x}" y="108" width="${tag.w}" height="25" rx="3"/>
        <text x="${tag.x + tag.w / 2}" y="126">${name}</text>
      </g>
    </g>`;
    })
    .join("");

  return `<g class="chart" transform="${plate}">
    ${[292, 336, 384, 436].map((r) => `<circle r="${r}"/>`).join("")}
    <path d="${chartGrid}"/>
  </g>
  <ellipse class="shade" cx="${CENTER.x + 24}" cy="${CENTER.y + depth + 16}" rx="${edge}" ry="${edge * TILT}"/>
  <path class="wall" d="${wall}"/>
  <path class="hatch" d="${wallHatch}"/>
  <g transform="${plate}">
    <circle class="disc" r="${edge}"/>
    <circle class="degrees" r="245"/>
    <circle class="degrees tens" r="245"/>
    ${outcomeMarks}
    <circle class="field" r="200"/>
    <g class="engraving">
      ${engraving}
      <path d="M-200 0H200M0-200V200"/>
    </g>
    <path class="star" d="${dots(stars.filter((_, i) => i % 4))}"/>
    <path class="star bright" d="${dots(stars.filter((_, i) => i % 4 === 0))}"/>
    <path class="star bright" d="${dots(named)}"/>
    ${traces}
  </g>
  ${["rule-side", "rule"].map((part, i) => `<g transform="matrix(1 0 0 ${TILT} ${CENTER.x} ${CENTER.y - i * 6})"><path class="turning ${part}" transform="rotate(135)" d="${rule}"/></g>`).join("")}
  <ellipse class="cap" cx="${CENTER.x}" cy="${CENTER.y - 8}" rx="21" ry="12.6"/>
  <path class="north" transform="matrix(1 0 0 ${TILT} ${CENTER.x} ${CENTER.y - 8})" d="M0-17L4-4 17 0 4 4 0 17-4 4-17 0-4-4Z"/>
  ${signalMarks}`;
}

export function renderCoverSvg() {
  return `<svg class="instrument" viewBox="0 0 640 360" aria-hidden="true">${sceneContent()}</svg>`;
}

// Static dark treatment for Open Graph images: same geometry, no ambient backdrop,
// no motion, and colors resolved so sharp can rasterize it on its own.
const colors = {
  ground: "#141414",
  ink: "#efede9",
  line: "#8a8987",
  body: "#333332",
  field: "#242423",
  faint: "#393838",
};

export function renderOpenGraphSvg() {
  const style = `
    text { font-family: 'Instrument Sans', 'DejaVu Sans', sans-serif; font-weight: 600; text-anchor: middle; fill: ${colors.ink}; }
    .chart { fill: none; stroke: ${colors.faint}; }
    .shade { fill: #000; opacity: 0.5; }
    .wall, .disc { fill: ${colors.body}; stroke: ${colors.ink}; stroke-width: 1.4; }
    .hatch { stroke: ${colors.ink}; opacity: 0.45; }
    .degrees { fill: none; stroke: ${colors.line}; stroke-width: 8; stroke-dasharray: 1.2 7.352; }
    .tens { stroke: ${colors.ink}; stroke-width: 13; stroke-dasharray: 2 40.76; }
    .outcome path { fill: ${colors.body}; stroke: ${colors.ink}; stroke-width: 1.2; }
    .outcome text { font-size: 20px; fill: ${colors.ink}; }
    .outcome.conversion path { fill: ${colors.ink}; }
    .outcome.conversion text { fill: ${colors.ground}; }
    .field { fill: ${colors.field}; stroke: ${colors.ink}; stroke-width: 1.2; }
    .engraving { fill: none; stroke: ${colors.faint}; }
    .star { stroke: ${colors.line}; stroke-width: 4; stroke-linecap: round; }
    .bright { stroke: ${colors.ink}; stroke-width: 7; }
    .trace { fill: none; stroke: ${colors.line}; stroke-width: 1.4; stroke-dasharray: 4 4; }
    .trace.invite { display: none; }
    .rule { fill: ${colors.ink}; }
    .rule-side { fill: ${colors.line}; }
    .cap { fill: ${colors.body}; stroke: ${colors.ink}; stroke-width: 1.4; }
    .north { fill: ${colors.ink}; }
    .stem, .stroke { fill: none; stroke: ${colors.ink}; }
    .stem { stroke: ${colors.line}; }
    .stroke { stroke-width: 2.4; stroke-linejoin: round; }
    .signal.invite .stem, .signal.invite .stroke, .signal.invite .tag { display: none; }
    .node { fill: ${colors.ground}; stroke: ${colors.ink}; stroke-width: 2; }
    .tag rect { fill: ${colors.ink}; }
    .tag text { font-size: 15px; fill: ${colors.ground}; }
    .chart *, .disc, .degrees, .outcome path, .field, .engraving *, .star, .trace { vector-effect: non-scaling-stroke; }
  `;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><style>${style}</style>${sceneContent()}</svg>`;
}
