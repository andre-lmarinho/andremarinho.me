// Drawn in plan and projected: central Rome stands on the ground, the itinerary
// floats above it, and a thread ties each stop to its place. Moving a stop to
// another day swings its thread while the place stays where it is.
//
// The same geometry feeds the interactive cover and the static Open Graph art.
type Point = [x: number, y: number];

const CX = 0.88;
const CY = 0.44;
const ORIGIN = { x: 318, y: 184 };
const round = (value: number) => Math.round(value * 10) / 10;

export const plane = (z = 0) =>
  `matrix(${CX} ${CY} ${-CX} ${CY} ${ORIGIN.x} ${round(ORIGIN.y - z)})`;

const project = ([x, y]: Point, z = 0) => ({
  x: round(ORIGIN.x + (x - y) * CX),
  y: round(ORIGIN.y + (x + y) * CY - z),
});
const polyline = (points: { x: number; y: number }[]) =>
  points.map(({ x, y }) => `${x} ${y}`).join("L");
const xml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

const SLAB = { x: -171, y: -65, w: 164, z: 58, depth: 10 };
const ROW = 35;
const TILE = { x: SLAB.x + 8, w: SLAB.w - 16, h: ROW - 8, depth: 6 };
const TOP = SLAB.z + TILE.depth;
const slabLength = ROW * 6 + 10;
const rowY = (row: number) => SLAB.y + 9 + row * ROW;

const days = [
  { day: 1, row: 0, shift: 0 },
  { day: 2, row: 3, shift: -1 },
];
// `shift` is how many rows the stop travels when the Colosseum changes days.
const stops: {
  name: string;
  day: 1 | 2;
  row: number;
  shift: number;
  at: Point;
}[] = [
  { name: "Villa Borghese", day: 1, row: 1, shift: 0, at: [155, -185] },
  { name: "Trevi Fountain", day: 2, row: 4, shift: -1, at: [129, -12] },
  { name: "Trastevere", day: 2, row: 5, shift: 0, at: [43, 135] },
  { name: "Colosseum", day: 1, row: 2, shift: 2, at: [203, 112] },
];
const held = stops[3];
// Picking a stop up pulls it past the edge of the itinerary, then raises it.
const OUT = { x: round(22 * CX), y: round(22 * CY - 22) };

export const tripStyle = `--row-x:${round(-ROW * CX)};--row-y:${round(ROW * CY)};--out-x:${OUT.x};--out-y:${OUT.y}`;

function sides(
  x: number,
  y: number,
  w: number,
  h: number,
  z: number,
  depth: number,
) {
  const left = project([x, y + h], z);
  const near = project([x + w, y + h], z);
  const right = project([x + w, y], z);
  return {
    front: `M${left.x} ${left.y}L${near.x} ${near.y}v${depth}L${left.x} ${round(left.y + depth)}Z`,
    side: `M${near.x} ${near.y}L${right.x} ${right.y}v${depth}L${near.x} ${round(near.y + depth)}Z`,
  };
}

const slab = sides(SLAB.x, SLAB.y, SLAB.w, slabLength, SLAB.z, SLAB.depth);
const slabHatch = Array.from({ length: Math.floor(slabLength / 5) }, (_, i) => {
  const { x, y } = project([SLAB.x + SLAB.w, SLAB.y + 4 + i * 5], SLAB.z);
  return `M${x} ${y}v${SLAB.depth}`;
}).join("");
const SHADE = { x: SLAB.x + 30, y: SLAB.y + 30 };
const shadeHatch = Array.from(
  { length: Math.floor(SLAB.w / 5) },
  (_, i) => `M${SHADE.x + 2 + i * 5} ${SHADE.y}v${slabLength}`,
).join("");

// The Colosseum as people remember it: the tall outer facade on one side, broken
// off at a slant, and the lower ring it used to enclose showing beside it.
// Angles run clockwise in plan; 142 is the far left of the drawing, -38 the far
// right, and everything between them faces the viewer.
const FACADE = { from: 200, slant: 52, to: 32, height: 39 };
const RING = { scale: 0.86, height: 26 };
const TIER = 13;
const at = (angle: number, z: number, scale = 1) => {
  const radians = (angle * Math.PI) / 180;
  return project(
    [
      held.at[0] + Math.cos(radians) * 42 * scale,
      held.at[1] + Math.sin(radians) * 33 * scale,
    ],
    z,
  );
};
const arc = (from: number, to: number, z: number, scale = 1) => {
  const steps = Math.ceil(Math.abs(to - from) / 8);
  return Array.from({ length: steps + 1 }, (_, i) =>
    at(from + ((to - from) * i) / steps, z, scale),
  );
};
const shape = (...points: { x: number; y: number }[][]) =>
  `M${polyline(points.flat())}Z`;
const oval = (z: number, scale: number) => shape(arc(0, 352, z, scale));
// Openings are drawn on the curved wall, so they narrow as it turns away.
const arcade = (angles: number[], z: number, scale = 1) =>
  angles
    .map((angle) =>
      shape(
        [at(angle + 5, z, scale), at(angle + 5, z + 5.5, scale)],
        [at(angle + 3, z + 8, scale), at(angle, z + 9, scale)],
        [at(angle - 3, z + 8, scale), at(angle - 5, z + 5.5, scale)],
        [at(angle - 5, z, scale)],
      ),
    )
    .join("");
const facadeBays = [132, 116, 100, 84, 68, 52];
const ringBays = [20, 4, -12, -27];

function planContent() {
  const dayMarks = days
    .map(
      ({ day, row, shift }) => `<g class="carried" style="--shift:${shift}">
      <g transform="${plane(SLAB.z)}">
        <rect class="badge" x="${TILE.x}" y="${rowY(row) + 1}" width="25" height="25" rx="6"/>
        <text class="badge-day" x="${TILE.x + 12.5}" y="${rowY(row) + 19.5}">${day}</text>
        <text x="${TILE.x + 35}" y="${rowY(row) + 19.5}">Day ${day}</text>
      </g>
    </g>`,
    )
    .join("");

  const stopMarks = stops
    .map((stop) => {
      const { name, day, row, shift, at: place } = stop;
      const isHeld = stop === held;
      const y = rowY(row);
      const { front, side } = sides(TILE.x, y, TILE.w, TILE.h, TOP, TILE.depth);
      const ground = project(place, isHeld ? RING.height - 5 : 0);
      const pin = project(place, isHeld ? 76 : 24);
      const radius = isHeld ? 16 : 13;
      const head = project([TILE.x + TILE.w, y + TILE.h / 2], TOP);
      const dx = round(head.x - pin.x);
      const dy = round(head.y - pin.y);
      const sag = round(Math.hypot(dx, dy) * 0.19);
      // Where the thread ends up, for the ink that runs down it afterwards.
      const endX = round(dx - shift * ROW * CX);
      const endY = round(dy + shift * ROW * CY);
      const threadStyle = `--shift:${shift};--sag:${sag};--dx:${dx};--dy:${dy};--x:${pin.x};--y:${pin.y}`;
      const threadTransform = `matrix(0 ${sag} ${dx} ${dy} ${pin.x} ${pin.y})`;
      return `<g class="stop ${isHeld ? "held" : `day-${day}`}">
      <g class="thread" style="${threadStyle}" transform="${threadTransform}">
        <path class="casing" d="M0 0Q1 .5 0 1"/>
        <path d="M0 0Q1 .5 0 1"/>
      </g>
      ${
        day === 2
          ? `<path class="ink" pathLength="1" d="M${round(pin.x + endX)} ${round(pin.y + endY)}Q${round(pin.x + endX / 2)} ${round(pin.y + endY / 2 + sag)} ${pin.x} ${pin.y}"/>`
          : ""
      }
      <ellipse class="foot" cx="${ground.x}" cy="${ground.y}" rx="7" ry="3.5"/>
      <path class="stem" d="M${ground.x} ${ground.y}V${pin.y}"/>
      <circle class="pin" cx="${pin.x}" cy="${pin.y}" r="${radius}"/>
      <svg aria-hidden="true" x="${pin.x - 10}" y="${pin.y - 12}" width="20" height="24" overflow="hidden">
        <g class="roll">
          <text class="numeral" x="10" y="17.5">${day}</text>
          ${isHeld ? '<text class="numeral" x="10" y="43.5">2</text>' : ""}
        </g>
      </svg>
    </g>
    ${
      isHeld
        ? `<g class="cast carried held" style="--shift:${shift}">
      <rect transform="${plane(SLAB.z)}" x="${TILE.x}" y="${y}" width="${TILE.w}" height="${TILE.h}" rx="3"/>
    </g>`
        : ""
    }
    <g class="tile carried${isHeld ? " held" : ""}" style="--shift:${shift}">
      <path class="tile-side" d="${front + side}"/>
      <g transform="${plane(TOP)}">
        <rect x="${TILE.x}" y="${y}" width="${TILE.w}" height="${TILE.h}" rx="2"/>
        <circle class="photo" cx="${TILE.x + 15}" cy="${y + TILE.h / 2}" r="8"/>
        <text class="name" x="${TILE.x + 31}" y="${y + 19}">${xml(name)}</text>
      </g>
      <circle class="knot" cx="${head.x}" cy="${head.y}" r="2.4"/>
    </g>`;
    })
    .join("");

  return `<g transform="${plane()}">
    <path class="shade" d="M${SHADE.x} ${SHADE.y}h${SLAB.w}v${slabLength}h${-SLAB.w}Z"/>
    <path class="shade-hatch" d="${shadeHatch}"/>
  </g>
  <g class="colosseum">
    <path class="inside" d="${shape(
      arc(FACADE.from, 142, FACADE.height),
      arc(142, FACADE.from, 0),
    )}"/>
    <path d="${shape(
      arc(142, -38, RING.height, RING.scale),
      arc(-38, 142, 0, RING.scale),
    )}"/>
    <path d="${oval(RING.height, RING.scale)}"/>
    <path class="inside" d="${oval(RING.height, 0.66)}"/>
    <path class="floor" d="${oval(RING.height - 5, 0.4)}"/>
    <path class="opening" d="${[2, 2 + TIER].map((z) => arcade(ringBays, z, RING.scale)).join("")}"/>
    <path d="${shape(
      arc(142, FACADE.slant, FACADE.height),
      arc(FACADE.to, 142, 0),
    )}"/>
    <path class="opening" d="${arcade(facadeBays, 2) + arcade(facadeBays, 2 + TIER) + arcade(facadeBays.slice(0, -1), 2 + TIER * 2)}"/>
  </g>
  <path class="slab" d="${slab.front + slab.side}"/>
  <path class="slab-hatch" d="${slabHatch}"/>
  <rect class="slab" transform="${plane(SLAB.z)}" x="${SLAB.x}" y="${SLAB.y}" width="${SLAB.w}" height="${slabLength}"/>
  ${dayMarks}
  <g class="slot carried held" style="--shift:${held.shift}">
    <rect transform="${plane(SLAB.z)}" x="${TILE.x}" y="${rowY(held.row)}" width="${TILE.w}" height="${TILE.h}" rx="3"/>
  </g>
  ${stopMarks}`;
}

export function renderCoverSvg() {
  return `<svg class="plan" viewBox="0 0 640 360" aria-hidden="true">${planContent()}</svg>`;
}

// Static dark treatment for Open Graph images: same geometry, no ambient backdrop,
// no motion, and colors resolved so sharp can rasterize it on its own.
const colors = {
  ground: "#141414",
  ink: "#efede9",
  line: "#b2afaa",
  roof: "#2a2a29",
  slab: "#323231",
  tile: "#3f3f3d",
  side: "#252524",
  stone: "#747370",
  inside: "#565553",
  heldSide: "#b2b0ad",
};

export function renderOpenGraphSvg() {
  const style = `
    text { font-family: 'Instrument Sans', 'DejaVu Sans', sans-serif; font-size: 17px; font-weight: 600; fill: ${colors.ink}; stroke: none; }
    .shade { fill: #000; opacity: 0.4; }
    .shade-hatch { stroke: ${colors.ink}; opacity: 0.18; }
    .colosseum { fill: ${colors.stone}; stroke: ${colors.ink}; stroke-width: 1.3; stroke-linejoin: round; }
    .inside { fill: ${colors.inside}; }
    .floor { stroke: none; }
    .opening { fill: ${colors.ground}; stroke: none; }
    .slab { fill: ${colors.slab}; stroke: ${colors.ink}; stroke-width: 1.4; stroke-linejoin: round; }
    .slab-hatch { stroke: ${colors.ink}; opacity: 0.45; }
    .badge { fill: ${colors.ink}; }
    .badge-day, .numeral { text-anchor: middle; }
    .badge-day { fill: ${colors.ground}; }
    .numeral { font-size: 15.5px; }
    .name { font-size: 16px; font-weight: 500; }
    .tile { fill: ${colors.tile}; stroke: ${colors.line}; stroke-width: 1.2; stroke-linejoin: round; }
    .tile-side { fill: ${colors.side}; }
    .photo { fill: ${colors.side}; }
    .knot { fill: ${colors.line}; stroke: none; }
    .slot, .cast, .ink { display: none; }
    .foot { fill: ${colors.ink}; }
    .stem, .pin { fill: ${colors.tile}; stroke: ${colors.ink}; stroke-width: 1.6; }
    .thread { fill: none; stroke: ${colors.line}; stroke-width: 1.1; }
    .thread path { vector-effect: non-scaling-stroke; }
    .casing { stroke: ${colors.roof}; stroke-width: 4.1; }
    .tile.held { fill: ${colors.ink}; stroke: ${colors.ink}; stroke-width: 1.7; }
    .tile.held .tile-side { fill: ${colors.heldSide}; }
    .held .photo { fill: ${colors.ground}; }
    .held .knot { fill: ${colors.ink}; }
    .held .stem, .held .pin { fill: ${colors.ink}; stroke: ${colors.ink}; }
    .held .thread { stroke: ${colors.ink}; stroke-width: 1.7; }
    .held .casing { stroke: ${colors.roof}; stroke-width: 4.7; }
    .held text { fill: ${colors.ground}; }
  `;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><style>${style}</style>${planContent()}</svg>`;
}
