// A condominium in section, standing on the money it shares. Every month is a
// layer of the fund, made of one part from each apartment. Apartment 203 still
// owes its part, so its place in the month is open. Its payment leaves the room,
// runs down the building and closes the month, and the apartment is settled.
//
// Nothing here uses an SVG id, so any number of covers can share a page.
// The same geometry feeds the interactive cover and the static Open Graph art.
type Pattern = "dots" | "slant" | "ribs";

// The drawing is in three axes: along the front, into the depth, and up.
const ORIGIN = { x: 54, y: 283 };
export const ALONG = [0.98, 0.09];
export const INTO = [0.55, -0.27];
const VAULT = { w: 472, d: 124, h: 112, base: 21 };
const GROUND = { h: 7, out: 14 };
const FLOOR = { h: 45, slab: 6 };
const ROOM = { x: 12, w: 82, h: 36, d: 17 };
const round = (value: number) => Math.round(value * 100) / 100;
export const at = (u: number, v: number, z: number) => [
  round(ORIGIN.x + ALONG[0] * u + INTO[0] * v),
  round(ORIGIN.y + ALONG[1] * u + INTO[1] * v - z),
];
const shape = (...points: number[][]) =>
  `M${points.map((point) => point.join(" ")).join("L")}Z`;

const line = (...points: number[][]) =>
  `M${points.map((point) => point.join(" ")).join("L")}`;

// Each plane lets a pattern or a text be written flat, from its top left corner.
const front = (u: number, v: number, z: number) =>
  `matrix(${ALONG.join(" ")} 0 1 ${at(u, v, z).join(" ")})`;
const side = (u: number, v: number, z: number) =>
  `matrix(${INTO.join(" ")} 0 1 ${at(u, v, z).join(" ")})`;
const box = (
  u: number,
  v: number,
  z: number,
  w: number,
  d: number,
  h: number,
) => ({
  front: shape(
    at(u, v, z),
    at(u + w, v, z),
    at(u + w, v, z + h),
    at(u, v, z + h),
  ),
  side: shape(
    at(u + w, v, z),
    at(u + w, v + d, z),
    at(u + w, v + d, z + h),
    at(u + w, v, z + h),
  ),
  top: shape(
    at(u, v, z + h),
    at(u + w, v, z + h),
    at(u + w, v + d, z + h),
    at(u, v + d, z + h),
  ),
});

const steps = (from: number, to: number, by: number) =>
  Array.from(
    { length: Math.max(0, Math.ceil((to - from) / by)) },
    (_, i) => from + i * by,
  );
const fill = (pattern: Pattern, w: number, h: number) => {
  if (pattern === "dots")
    return steps(4, h - 1, 5)
      .flatMap((y, row) =>
        steps(row % 2 ? 7 : 3, w - 1, 8).map((x) => `M${x} ${round(y)}h0`),
      )
      .join("");
  if (pattern === "ribs")
    return steps(3, w, 5)
      .map((x) => `M${x} 0v${h}`)
      .join("");
  if (pattern === "slant")
    return steps(5 - h, w, 6)
      .map((x) => [Math.max(0, x), Math.min(w, x + h), x])
      .map(
        ([from, to, x]) => `M${from} ${h - (from - x)}L${to} ${h - (to - x)}`,
      )
      .join("");
  return "";
};

// Two floors of four, each with a riser beside it that runs down to the vault.
const pitch = VAULT.w / 4;
export const street = VAULT.h + GROUND.h;
export const pit = -VAULT.base;
const homes = [1, 2].flatMap((floor) =>
  [1, 2, 3, 4].map((column) => {
    const unit = floor * 100 + column;
    const u = pitch * (column - 1) + ROOM.x;
    const z = street + (floor - 1) * FLOOR.h + 3;
    const { w, h, d } = ROOM;
    // How much of the back wall the edge of the opening covers.
    const hidden = (d * INTO[0]) / ALONG[0];
    return {
      unit,
      opening: shape(
        at(u, 0, z),
        at(u + w, 0, z),
        at(u + w, 0, z + h),
        at(u, 0, z + h),
      ),
      floor: shape(
        at(u, 0, z),
        at(u + w, 0, z),
        at(u + w - hidden, d, z),
        at(u, d, z),
      ),
      jamb: shape(
        at(u, 0, z),
        at(u, d, z),
        at(u + hidden, 0, z + h),
        at(u, 0, z + h),
      ),
      sill: front(u, 0, z),
      wall: front(u, d, z + h),
      riser: at(u + w + 13, 0, z + 5),
      tap: at(u + w, 0, z + 5),
    };
  }),
);
const payer = homes[6];
const risers = homes
  .map(({ unit, tap, riser }, i) =>
    unit > 200
      ? line(tap, riser, [riser[0], homes[i - 4].riser[1] + 11])
      : line(tap, riser),
  )
  .join("");
const roof = street + 2 * FLOOR.h + FLOOR.slab;

const MONTH = 19;
const months: { name: string; pattern: Pattern }[] = [
  { name: "August", pattern: "dots" },
  { name: "September", pattern: "slant" },
  { name: "October", pattern: "ribs" },
];
const level = months.length * MONTH;

// The current month, in parts that sit below the apartments they come from.
const PART = { w: pitch / 2, h: 23 };
const parts = [101, 201, 102, 202, 103, 203, 104, 204].map((unit, i) => ({
  unit,
  faces: box(i * PART.w, 0, level, PART.w, VAULT.d, PART.h),
  label: front((i + 0.5) * PART.w, 0, level + PART.h / 2 - 5.2),
}));

const glass = box(0, 0, 0, VAULT.w, VAULT.d, VAULT.h);
const ground = box(
  -GROUND.out,
  -GROUND.out,
  VAULT.h,
  VAULT.w + 2 * GROUND.out,
  VAULT.d + 2 * GROUND.out,
  GROUND.h,
);
const block = box(0, 0, street, VAULT.w, VAULT.d, roof - street);
const tower = box(262, 46, roof, 86, 52, 17);
const base = box(-5, -5, -VAULT.base, VAULT.w + 10, VAULT.d + 10, VAULT.base);
const surface = box(0, 0, 0, VAULT.w, VAULT.d, level).top;
// Down the riser of the column, and into the vault behind the glass.
const landing = homes[2].riser[0];
const target = [landing, round(homes[2].riser[1] + street + 8 - level - 6)];

function sceneContent() {
  const partsMarkup = parts
    .map(({ unit, faces, label }) =>
      unit === payer.unit
        ? `<g class="part">
      <path class="open" d="${faces.front}"/>
      <text class="open" transform="${label}">${unit}</text>
      <g class="paid">
        <g transform="translate(${target[0]} ${target[1] - PART.h})">
          <g class="spread">
            <path transform="translate(${-target[0]} ${PART.h - target[1]})" d="${faces.top}"/>
          </g>
        </g>
        <path d="${faces.front}"/>
        <text transform="${label}">${unit}</text>
      </g>
    </g>`
        : `<g class="part">
      <path d="${faces.top}"/>
      <path d="${faces.side}"/>
      <path d="${faces.front}"/>
      <text transform="${label}">${unit}</text>
    </g>`,
    )
    .join("");

  const monthsMarkup = months
    .map(({ name, pattern }, i) => {
      const z = i * MONTH;
      const faces = box(0, 0, z, VAULT.w, VAULT.d, MONTH);
      return `<g class="layer ${pattern}">
      <path d="${faces.side}"/>
      <path d="${faces.front}"/>
      <path class="pattern" transform="${front(126, 0, z + MONTH)}" d="${fill(pattern, VAULT.w - 216, MONTH)}"/>
      <path class="pattern" transform="${side(VAULT.w, 0, z + MONTH)}" d="${fill(pattern, VAULT.d, MONTH)}"/>
      <g transform="${front(0, 0, z + MONTH / 2 - 5.2)}">
        <text x="9">${name} fees</text>
        <text class="amount" x="${VAULT.w - 9}">R$ 2,400</text>
      </g>
    </g>`;
    })
    .join("");

  const windowsMarkup = [0, 1]
    .map(
      (floor) =>
        `<g transform="${side(VAULT.w, 0, street + (floor + 1) * FLOOR.h)}">
          <path d="M0 0H${VAULT.d}"/>
          ${[16, 72]
            .map(
              (x) => `<path class="window" d="M${x} 9h36v25h-36Z"/>
          <path d="M${x + 18} 9v25"/>`,
            )
            .join("")}
        </g>`,
    )
    .join("");

  const homesMarkup = homes
    .map(
      ({ unit, opening, floor, jamb, sill, wall }) =>
        `<g class="home${unit === payer.unit ? " payer" : ""}">
        <path class="room" d="${opening}"/>
        ${
          unit === payer.unit
            ? `<g transform="${sill}">
          <path class="money" d="M0 0v${-ROOM.h}h${ROOM.w}v${ROOM.h}Z"/>
        </g>`
            : ""
        }
        <path class="jamb" d="${jamb}"/>
        <path class="jamb" d="${floor}"/>
        <g transform="${wall}">
          <text x="5" y="28">${unit}</text>
          ${
            unit === payer.unit
              ? `<text class="due" x="37.5" y="28">Due</text>`
              : ""
          }
          <path class="check" pathLength="1" d="M42 22.5l5.5 5.5 10.5-11.5"/>
        </g>
        <path class="frame" d="${opening}"/>
      </g>`,
    )
    .join("");

  return `<path class="cast" d="${shape(
    at(0, -5, -VAULT.base),
    at(VAULT.w + 5, -5, -VAULT.base),
    at(VAULT.w + 92, 34, -VAULT.base),
    at(VAULT.w + 92, VAULT.d + 44, -VAULT.base),
    at(80, VAULT.d + 44, -VAULT.base),
  )}"/>

    <g class="solid">
      <path d="${base.side}"/>
      <path d="${base.top}"/>
      <path d="${base.front}"/>
      <path
        class="hatch"
        transform="${side(VAULT.w + 5, -5, 0)}"
        d="${steps(6, VAULT.d + 10, 6)
          .map((x) => `M${x} 0v${VAULT.base}`)
          .join("")}"
      />
      <text transform="${front(12, -5, -16.5)}">Shared fund</text>
    </g>

    <path class="inside" d="${glass.front}"/>
    <path class="inside" d="${glass.side}"/>
    <path class="inside" d="${glass.top}"/>
    <path
      class="edge"
      d="${
        line(
          at(0, 0, VAULT.h),
          at(0, VAULT.d, VAULT.h),
          at(0, VAULT.d, level),
        ) + line(at(0, VAULT.d, level), at(VAULT.w, VAULT.d, level))
      }"
    />
    <path class="surface" d="${surface}"/>
    <path
      class="shine"
      d="${[
        [150, 26],
        [184, 7],
      ]
        .map(([u, w]) =>
          shape(
            at(u, 0, VAULT.h),
            at(u + w, 0, VAULT.h),
            at(u + w - 16, 0, level + PART.h),
            at(u - 16, 0, level + PART.h),
          ),
        )
        .join("")}"
    />

    ${partsMarkup}
    <text transform="${side(VAULT.w, 0, level + PART.h / 2 - 5.2)}" x="9">
      November
    </text>

    ${monthsMarkup}

    <path class="edge" d="${glass.side}"/>
    <path class="edge" d="${glass.front}"/>

    <g class="solid">
      <path d="${ground.side}"/>
      <path d="${ground.top}"/>
      <path d="${block.side}"/>
      <path d="${block.top}"/>
      <path
        class="parapet"
        d="${shape(
          at(9, 9, roof),
          at(VAULT.w - 9, 9, roof),
          at(VAULT.w - 9, VAULT.d - 9, roof),
          at(9, VAULT.d - 9, roof),
        )}"
      />
      <path d="${block.front}"/>
      <path d="${tower.side}"/>
      <path d="${tower.top}"/>
      <path d="${tower.front}"/>
      <path
        class="hatch"
        transform="${side(262 + 86, 46, roof + 17)}"
        d="${steps(5, 52, 5)
          .map((x) => `M${x} 0v17`)
          .join("")}"
      />
      ${windowsMarkup}
      <path d="${line(
        at(0, 0, street + FLOOR.h),
        at(VAULT.w, 0, street + FLOOR.h),
      )}"/>
      <path d="${line(
        at(0, 0, street + 2 * FLOOR.h),
        at(VAULT.w, 0, street + 2 * FLOOR.h),
      )}"/>
    </g>

    <path class="riser" d="${risers}"/>
    <path class="riser bore" d="${risers}"/>
    ${homesMarkup}
    <path class="stream" pathLength="1" d="${line(payer.tap, payer.riser, target)}"/>
    <g class="solid"><path d="${ground.front}"/></g>`;
}

export function renderCoverSvg() {
  return `<svg viewBox="0 0 640 360" aria-hidden="true">${sceneContent()}</svg>`;
}

// Static dark treatment for Open Graph images: same geometry, no ambient
// backdrop, no motion, and colors resolved so sharp can rasterize it on its own.
const colors = {
  ground: "#141414",
  ink: "#efede9",
  line: "#8a8987",
  body: "#333332",
  side: "#262625",
  inside: "#252525",
};

export function renderOpenGraphSvg() {
  const style = `
    path { stroke-linejoin: round; }
    text { font-family: 'Instrument Sans', 'DejaVu Sans', sans-serif; font-size: 14.5px; font-weight: 600; fill: ${colors.ink}; stroke: none; }
    .amount { text-anchor: end; }
    .cast { fill: #000; fill-opacity: 0.5; }
    .solid path, .layer path, .part path, .home path { fill: ${colors.body}; stroke: ${colors.ink}; stroke-width: 1.3; }
    .solid .parapet { fill: ${colors.side}; stroke-width: 1; }
    .solid .hatch { opacity: 0.45; }
    .inside { fill: ${colors.inside}; }
    .edge { fill: none; stroke: ${colors.ink}; stroke-width: 1.3; }
    .surface { fill: ${colors.side}; stroke: ${colors.ink}; stroke-width: 1.3; }
    .shine { fill: #fff; fill-opacity: 0.09; }
    .layer .pattern { fill: none; stroke: ${colors.line}; stroke-width: 1.1; }
    .dots .pattern { stroke: ${colors.ink}; stroke-width: 2.2; stroke-linecap: round; }
    .solid .window { fill: ${colors.side}; stroke-width: 1.1; }
    .home .room { stroke: none; }
    .home .jamb { fill: ${colors.side}; stroke-width: 1; }
    .home .frame { fill: none; }
    .home text { font-size: 16px; }
    .riser { fill: none; stroke: ${colors.ink}; stroke-width: 9; }
    .bore { stroke: ${colors.body}; stroke-width: 6.4; }
    .home .check { fill: none; stroke-width: 2.4; stroke-linecap: round; }
    .home .money { fill: ${colors.ink}; stroke: none; }
    .payer text { fill: ${colors.ground}; }
    .payer .due { font-size: 14.5px; }
    .part text { text-anchor: middle; }
    .part .open { fill: #000; fill-opacity: 0.5; stroke: ${colors.ink}; stroke-dasharray: 4 3; }
    .part text.open { fill: ${colors.ink}; fill-opacity: 1; stroke: none; }
    .paid, .payer .check, .stream { display: none; }
  `;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><style>${style}</style>${sceneContent()}</svg>`;
}
