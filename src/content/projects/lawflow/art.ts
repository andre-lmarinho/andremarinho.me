// The pipeline as a file drawer: one divider per stage, and the proposal standing
// out of its own. Accepting it is what files it under the next stage, as in the
// product, where the client's acceptance closes the deal and nobody drags a card.
//
// Faces stay frontal and depth runs up and to the right, so every label reads
// straight. Nothing here uses an SVG id, so any number of covers can share a page.
//
// The same geometry feeds the interactive cover and the static Open Graph art.
const STEP = { x: 26, y: -21 };
const FRONT = { x: 84, y: 290, w: 320, h: 84 };
const DEPTH = 5.5;
const LIP = 7;
const round = (value: number) => Math.round(value * 10) / 10;
const back = (depth: number) => ({
  x: round(FRONT.x + STEP.x * depth),
  y: round(FRONT.y + STEP.y * depth),
});

const DIVIDER = { w: FRONT.w - LIP * 2, h: 78, rise: 14 };
const TAB = { w: 88, h: 20, step: 54 };
const stages = [
  { name: "New", sheets: [0.22, 0.36, 0.5, 0.64, 0.78] },
  { name: "Qualified", sheets: [0.3, 0.5, 0.7] },
  { name: "Meeting", sheets: [0.35, 0.6] },
  { name: "Proposal", sheets: [0.8] },
  { name: "Closed", sheets: [0.6, 0.75, 0.9] },
].map((stage, i) => {
  const { x, y } = back(i + 0.4);
  const left = x + LIP;
  const top = round(y - DIVIDER.rise);
  const tab = left + i * TAB.step;
  return {
    ...stage,
    depth: i + 0.4,
    tab: { x: round(tab + TAB.w / 2), y: round(top - 4.5) },
    outline:
      `M${left} ${top + DIVIDER.h}V${top}H${round(tab)}` +
      `l5-${TAB.h - 4}q1-4 5-4h${TAB.w - 20}q4 0 5 4l5 ${TAB.h - 4}` +
      `H${left + DIVIDER.w}v${DIVIDER.h}Z`,
  };
});

const PAGE = { w: 194, h: 160, x: 40 };
const SEAL = { x: 149, y: 51, petals: 10 };
const start = back(4);
const page = { x: start.x + PAGE.x, y: round(start.y + 56 - PAGE.h) };
const side = back(DEPTH);
const right = FRONT.x + FRONT.w;
// The proposal is drawn in front of the last divider and again behind it. Only
// one shows at a time, and they trade places while it is clear of the drawer.

export const drawerOpening = {
  x: side.x - 4,
  y: side.y - 10,
  w: FRONT.w + 8,
  h: FRONT.h + 12,
};

export const coverStyle = `--step-x:${STEP.x};--step-y:${STEP.y}`;

const flankHatch = Array.from({ length: 24 }, (_, i) => {
  const { x, y } = back((DEPTH * (i + 1)) / 25);
  return `M${round(x + FRONT.w)} ${y}v${FRONT.h}`;
}).join("");

function sceneContent() {
  const stageMarkup = stages
    .toReversed()
    .map(({ name, depth, sheets, tab, outline }) => {
      const sheetMarkup = sheets
        .toReversed()
        .map((offset, i) => {
          const { x, y } = back(depth + offset);
          return `<path class="sheet" d="M${x + LIP + 5} ${round(y + 60)}v${-66 - (i % 2) * 3}h${DIVIDER.w - 10}v${66 + (i % 2) * 3}Z"/>`;
        })
        .join("");
      const pageMarkup =
        name === "Closed" || name === "Proposal"
          ? `<g class="page ${name === "Closed" ? "behind" : "before"}">
      <g transform="translate(${page.x} ${page.y})">
        <path class="thickness" d="M${PAGE.w} 0l4-3v${PAGE.h}l-4 3ZM0 0l4-3h${PAGE.w}l-4 3Z"/>
        <rect class="paper" width="${PAGE.w}" height="${PAGE.h}"/>
        <text class="label" x="16" y="30">Legal fees</text>
        <text class="amount" x="16" y="57">R$ 6,500</text>
        <path class="rule" d="M16 74h68M16 84h52M16 112h164M16 124h164M16 136h164M16 148h96"/>
        <g transform="translate(${SEAL.x} ${SEAL.y})">
          <circle class="blank" r="33"/>
          ${Array.from(
            { length: SEAL.petals },
            (_, i) =>
              `<ellipse class="petal" style="--turn:${(i * 180) / SEAL.petals}deg" rx="37" ry="22"/>`,
          ).join("")}
          <g class="mark">
            <circle r="16"/>
            <path d="M-7 .5L-2 5.5 7.5-5"/>
          </g>
        </g>
      </g>
    </g>`
          : "";
      return `${sheetMarkup}${pageMarkup}<g class="divider ${name.toLowerCase()}">
      <path d="${outline}"/>
      <text x="${tab.x}" y="${tab.y}">${name}</text>
    </g>`;
    })
    .join("");

  return `<path class="recess" d="M${side.x - 4} ${side.y - 10}h${FRONT.w + 8}v${FRONT.h + 12}h${-FRONT.w - 8}Z"/>
  <path class="shade" d="M${side.x + FRONT.w} ${side.y}l74 62V360H${side.x}V${side.y + FRONT.h}h${FRONT.w}Z"/>
  <g class="cast">
    <rect x="${page.x}" y="${page.y}" width="${PAGE.w}" height="${PAGE.h}"/>
  </g>
  <path class="inside" d="M${FRONT.x} ${FRONT.y}L${side.x} ${side.y}h${FRONT.w}v${FRONT.h}L${FRONT.x} ${FRONT.y + FRONT.h}Z"/>
  <path class="rim" d="M${FRONT.x} ${FRONT.y}L${side.x} ${side.y}h${LIP}L${FRONT.x + LIP} ${FRONT.y}Z"/>
  ${stageMarkup}
  <path class="flank" d="M${right} ${FRONT.y}L${side.x + FRONT.w} ${side.y}v${FRONT.h}L${right} ${FRONT.y + FRONT.h}Z"/>
  <path class="flank-hatch" d="${flankHatch}"/>
  <path class="rim" d="M${right} ${FRONT.y}L${side.x + FRONT.w} ${side.y}h${-LIP}L${right - LIP} ${FRONT.y}Z"/>
  <rect class="panel" x="${FRONT.x}" y="${FRONT.y}" width="${FRONT.w}" height="${FRONT.h}"/>
  <rect class="plate" x="${FRONT.x + 106}" y="${FRONT.y + 13}" width="108" height="27"/>
  <text class="title" x="${FRONT.x + 160}" y="${FRONT.y + 32}">Pipeline</text>
  <path class="handle" d="M${FRONT.x + 136} ${FRONT.y + 53}h48q0 20-24 20t-24-20Z"/>`;
}

export function renderCoverSvg() {
  return `<svg class="drawer" viewBox="0 0 640 360" aria-hidden="true">${sceneContent()}</svg>`;
}

// Dark resolution of the cover tokens, matching the Open Graph card palette.
const colors = {
  ground: "#141414",
  ink: "#efede9",
  line: "#8a8987",
  body: "#323231",
  card: "#474645",
  recess: "#010101",
  inside: "#050505",
  flank: "#222222",
  shadow: "#000",
};

// Static dark treatment for Open Graph images: same geometry, no ambient backdrop,
// no motion, and colors resolved so sharp can rasterize it on its own.
export function renderOpenGraphSvg() {
  const style = `
    text { font-family: 'Instrument Sans', 'DejaVu Sans', sans-serif; font-size: 15.5px; font-weight: 600; fill: ${colors.ink}; }
    .drawer { stroke-linejoin: round; }
    .recess { fill: ${colors.recess}; }
    .shade, .cast { fill: ${colors.shadow}; fill-opacity: 0.45; }
    .inside { fill: ${colors.inside}; }
    .rim, .panel, .flank { fill: ${colors.body}; stroke: ${colors.ink}; stroke-width: 1.4; }
    .flank { fill: ${colors.flank}; }
    .flank-hatch { stroke: ${colors.ink}; opacity: 0.4; }
    .plate { fill: ${colors.card}; stroke: ${colors.ink}; stroke-width: 1.4; }
    .handle { fill: ${colors.ink}; }
    .sheet { fill: ${colors.card}; stroke: ${colors.line}; }
    .title { font-size: 17px; text-anchor: middle; }
    .divider path { fill: ${colors.body}; stroke: ${colors.ink}; stroke-width: 1.3; }
    .divider text { text-anchor: middle; }
    .proposal path { fill: ${colors.ink}; stroke: ${colors.ground}; }
    .proposal text { fill: ${colors.ground}; }
    .closed path { fill: ${colors.body}; stroke: ${colors.ink}; }
    .closed text { fill: ${colors.ink}; }
    .paper { fill: ${colors.ink}; }
    .thickness { fill: ${colors.line}; }
    .page text { fill: ${colors.ground}; }
    .page .label { font-size: 14px; font-weight: 500; opacity: 0.75; }
    .page .amount { font-size: 20px; }
    .rule { stroke: ${colors.ground}; stroke-width: 2; opacity: 0.35; }
    .page, .cast { transform: translate(0, -20px); }
    .behind, .petal, .mark { display: none; }
    .cast rect { transform: translate(34px, 22px); }
    .blank, .petal { fill: none; stroke: ${colors.ground}; }
    .blank { stroke-width: 1.4; stroke-dasharray: 4 4; opacity: 0.7; }
    .mark path { fill: none; stroke: ${colors.ink}; stroke-width: 3.2; stroke-linecap: round; vector-effect: non-scaling-stroke; }
  `;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><style>${style}</style>${sceneContent()}</svg>`;
}
