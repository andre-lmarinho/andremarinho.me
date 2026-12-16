// The permission boundary as a crossing with a lane per policy. What the agent may
// do on its own passes under an open arm, what is off meets a shutter, and an email
// waits until someone approves it. Leaving the card brings it back to the line.
//
// The same geometry feeds the interactive cover and the static Open Graph art.
// Nothing here uses an SVG id, so any number of covers can share a page.
type Point = { x: number; y: number };

const ORIGIN = { x: 46, y: 304 };
// Screen direction of the crossing, and of the lanes as they come towards us.
export const WIDE = { x: 0.95, y: -0.17 };
export const NEAR = { x: 0.42, y: 0.42 };
const round = (value: number) => Math.round(value * 10) / 10;
export const at = (wide: number, near: number, up = 0): Point => ({
  x: round(ORIGIN.x + wide * WIDE.x + near * NEAR.x),
  y: round(ORIGIN.y + wide * WIDE.y + near * NEAR.y - up),
});
const shape = (...points: number[][]) =>
  `M${points
    .map(([wide, near, up]) => at(wide, near, up))
    .map(({ x, y }) => `${x} ${y}`)
    .join("L")}Z`;
// The three sides of a block that face the viewer: front, left end and top.
const block = (
  [left, right]: number[],
  [back, front]: number[],
  [low, high]: number[],
) => ({
  front: shape(
    [left, front, low],
    [right, front, low],
    [right, front, high],
    [left, front, high],
  ),
  end: shape(
    [left, back, low],
    [left, front, low],
    [left, front, high],
    [left, back, high],
  ),
  top: shape(
    [left, back, high],
    [right, back, high],
    [right, front, high],
    [left, front, high],
  ),
});
// An upright sheet facing the viewer, with its own origin at the top left.
const facing = (wide: number, near: number, up: number) => {
  const { x, y } = at(wide, near, up);
  return `matrix(${WIDE.x} ${WIDE.y} 0 1 ${x} ${y})`;
};
const ground = `matrix(${WIDE.x} ${WIDE.y} ${NEAR.x} ${NEAR.y} ${ORIGIN.x} ${ORIGIN.y})`;

export const LANE = 185;
export const POST = 14;
const CLEAR = 108;
const BEAM = 46;
const DEEP = [-11, 11];
const lanes = ["Auto", "Ask", "Off"].map((name, i) => ({
  name,
  left: i * LANE,
  middle: i * LANE + (LANE + POST) / 2,
}));
const [auto, ask, off] = lanes;
const post = (i: number) =>
  block([i * LANE, i * LANE + POST], DEEP, [7, CLEAR]);
const island = (i: number) =>
  block([i * LANE - 5, i * LANE + POST + 5], [-58, 46], [0, 7]);
const beam = block([-8, LANE * 3 + POST + 8], DEEP, [CLEAR, CLEAR + BEAM]);
const shutter = [off.left + POST, off.left + LANE];

// Arms swing in the plane of the crossing, from a hinge on the post to their left.
const ARM = { length: LANE - POST - 10, up: 47, near: 16 };
const stripes = Array.from(
  { length: 5 },
  (_, i) => `M${18 + i * 30}-5.500h15l-6 11h-15Z`,
).join("");

// The sheets in the lanes: [width, height, depth], standing on their near edge.
const sheet = (
  middle: number,
  near: number,
  [w, h, depth]: number[],
  up = 0,
) => ({
  ...block(
    [middle - w / 2, middle + w / 2],
    [near - depth, near],
    [up, up + h],
  ),
  plane: facing(middle - w / 2, near, up + h),
  shade: `M${middle - w / 2} ${near}h${w}l34 22h${-w}Z`,
});
const EMAIL = { w: 124, h: 74 };
const WAIT = -34;
const GONE = 122;
const email = sheet(ask.middle + 10, WAIT, [EMAIL.w, EMAIL.h, 10]);
const event = sheet(auto.middle - 4, 72, [76, 76, 8]);
const CARD = { w: 164, h: 100 };
const card = sheet(off.middle + 12, 104, [CARD.w, CARD.h, 9]);
const pass = {
  x: round((GONE - WAIT) * NEAR.x),
  y: round((GONE - WAIT) * NEAR.y),
};

export const boundaryStyle = `--pass-x:${pass.x};--pass-y:${pass.y}`;

function sceneContent() {
  // The far halves first: the email starts behind the arm and ends in front of
  // the post on its right, and never meets the one on its left again.
  const laneIslands = lanes
    .map((_, i) => {
      const { front, end, top } = island(i);
      return `<path class="side" d="${end}"/><path class="top" d="${top + front}"/>`;
    })
    .join("");

  const firstPosts = [0, 1]
    .map((i) => {
      const { front, end } = post(i);
      return `<path class="side" d="${end}"/><path class="top" d="${front}"/>`;
    })
    .join("");

  const slats = Array.from({ length: 11 }, (_, i) => {
    const a = at(shutter[0], 0, 8 + i * 9);
    const b = at(shutter[1], 0, 8 + i * 9);
    return `M${a.x} ${a.y}L${b.x} ${b.y}`;
  }).join("");

  const lastPosts = [2, 3]
    .map((i) => {
      const last = island(i);
      const { front, end } = post(i);
      const lastIsland =
        i === 3
          ? `<path class="side" d="${last.end}"/><path class="top" d="${last.top + last.front}"/>`
          : "";
      return `${lastIsland}<path class="side" d="${end}"/><path class="top" d="${front}"/>`;
    })
    .join("");

  const policies = lanes
    .map(({ name, middle }, i) => {
      const seam =
        i > 0
          ? `<path class="seam" d="M${i * LANE + POST / 2} 0V${BEAM}"/>`
          : "";
      return `${seam}<text class="policy" x="${middle}" y="33">${name}</text>`;
    })
    .join("");

  const arms = [auto, ask]
    .map(
      ({
        name,
        left,
      }) => `<g transform="${facing(left + POST / 2, ARM.near, ARM.up)}">
        <path class="top" d="M-10-15H10V${ARM.up - 7}H-10Z"/>
        <g class="arm ${name.toLowerCase()}">
          <path class="bar" d="M-16-5.500H${ARM.length}v11H-16Z"/>
          <path class="stripe" d="${stripes}"/>
        </g>
        <circle class="hinge" r="4.500"/>
      </g>`,
    )
    .join("");

  return `<path class="shade" transform="${ground}" d="M0-11h${LANE * 3 + POST}l40 26H40Z${event.shade}${card.shade}"/>
    <g class="passing">
      <path class="shade" transform="${ground}" d="${email.shade}"/>
    </g>
    ${laneIslands}
    ${firstPosts}
    <path class="shutter" d="${block(shutter, [0, 0], [0, CLEAR]).front}"/>
    <path class="slats" d="${slats}"/>
    ${lastPosts}
    <path class="side" d="${beam.end}"/>
    <path class="top" d="${beam.top + beam.front}"/>
    <g transform="${facing(0, DEEP[1], CLEAR + BEAM)}">
      ${policies}
    </g>
    <g class="passing">
      <path class="edge" d="${email.end + email.top}"/>
      <path class="paper" d="${email.front}"/>
      <g transform="${email.plane}">
        <path class="fold" d="M0 ${EMAIL.h}L48 35M${EMAIL.w} ${EMAIL.h}L80 35"/>
        <path class="flap" d="M0 0L58 43q6 4 12 0L${EMAIL.w} 0"/>
      </g>
    </g>
    ${arms}
    <path class="edge" d="${event.end + event.top}"/>
    <path class="sheet" d="${event.front}"/>
    <g transform="${event.plane}">
      <path class="month" d="M0 0H76V19H0Z"/>
      <path class="rings" d="M20-5V7M56-5V7"/>
      <path class="days" d="M11 31h10M26 31h10M41 31h10M56 31h10M11 46h10M41 46h10M56 46h10M11 61h10M26 61h10M41 61h10"/>
      <path class="today" d="M23 39h16v14H23Z"/>
    </g>
    <path class="edge" d="${card.end + card.top}"/>
    <path class="sheet" d="${card.front}"/>
    <g transform="${card.plane}">
      <text x="14" y="29">Send reply?</text>
      <path class="lines" d="M14 43h112"/>
      <g class="button">
        <rect x="13" y="57" width="92" height="30" rx="5"/>
        <text class="before" x="59" y="77.500">Approve</text>
        <text class="after" x="59" y="77.500">Approved</text>
      </g>
      <text class="edit" x="130" y="77.500">Edit</text>
    </g>`;
}

export function renderCoverSvg() {
  return `<svg class="gate" viewBox="0 0 640 360" aria-hidden="true">${sceneContent()}</svg>`;
}

// Static dark treatment for Open Graph images: same geometry, no ambient backdrop,
// no motion, and colors resolved so sharp can rasterize it on its own.
const colors = {
  ground: "#141414",
  ink: "#efede9",
  line: "#b2afaa",
  body: "#323231",
  card: "#3f3f3d",
  dim: "#252524",
  raised: "#dcd6ce",
};

export function renderOpenGraphSvg() {
  const style = `
    svg { stroke-linejoin: round; }
    text { font-family: 'Instrument Sans', 'DejaVu Sans', sans-serif; font-size: 18px; font-weight: 600; fill: ${colors.ink}; stroke: none; }
    .shade { fill: #000; opacity: 0.5; }
    .top, .side, .shutter { fill: ${colors.body}; stroke: ${colors.ink}; stroke-width: 1.4; }
    .side, .shutter { fill: ${colors.dim}; }
    .slats, .seam { stroke: ${colors.line}; }
    .policy { font-size: 27px; text-anchor: middle; }
    .bar { fill: ${colors.card}; stroke: ${colors.ink}; stroke-width: 1.4; }
    .stripe, .hinge { fill: ${colors.ink}; }
    .arm { transform: rotate(-80deg); transform-origin: 0 0; }
    .arm.ask { transform: rotate(0deg); }
    .edge { fill: ${colors.dim}; stroke: ${colors.ink}; stroke-width: 1.3; }
    .sheet { fill: ${colors.card}; stroke: ${colors.ink}; stroke-width: 1.4; }
    .passing .edge { fill: ${colors.raised}; }
    .paper { fill: ${colors.ink}; stroke: ${colors.ink}; stroke-width: 1.4; }
    .fold, .flap { fill: none; stroke: ${colors.ground}; stroke-width: 2.2; }
    .fold { opacity: 0.5; }
    .month, .today { fill: ${colors.line}; }
    .rings { stroke: ${colors.ink}; stroke-width: 3; }
    .days { stroke: ${colors.line}; stroke-width: 6; opacity: 0.55; }
    .lines { stroke: ${colors.line}; stroke-width: 4; }
    .button rect { fill: ${colors.card}; stroke: ${colors.ink}; stroke-width: 1.4; }
    .button text { text-anchor: middle; }
    .button text, .edit { font-size: 16px; }
    .edit { text-anchor: middle; fill: ${colors.line}; }
    .before { opacity: 1; }
    .after { display: none; }
    path, circle, rect { vector-effect: non-scaling-stroke; }
  `;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><style>${style}</style>${sceneContent()}</svg>`;
}
