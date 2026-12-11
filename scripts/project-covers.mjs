import sharp from "sharp";

const width = 1440;
const height = 810;
const ink = "#0f172a";
const green = "#166534";
const paper = "#f8fafc";
const mint = "#e9f3ed";
const font = "src/assets/fonts/InstrumentSans-SemiBold.ttf";
const mono = "src/assets/fonts/JetBrainsMono-Regular.ttf";

const rect = (x, y, w, h, fill = paper, radius = 14) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}"/>`;
const path = (d, extra = "") => `<path d="${d}" fill="none" ${extra}/>`;
const dot = (x, y, r = 5, fill = green) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const label = (x, y, text) =>
  `<text x="${x}" y="${y}" fill="${green}" stroke="none" font-family="monospace" font-size="17" letter-spacing="1">${text}</text>`;
const dashed = 'stroke-dasharray="7 9"';
const faint = 'opacity=".35"';
const code = (x, y, lengths) =>
  lengths.map((length, i) => path(`M${x} ${y + i * 20}h${length}`, faint)).join("");
const panel = (x, y, w, h, title) =>
  rect(x, y, w, h) + path(`M${x} ${y + 45}h${w}`, faint) +
  label(x + 18, y + 29, title);
const pin = (x, y) =>
  `<g transform="translate(${x} ${y})"><path d="M0 26Q-19 5-19-7a19 19 0 0 1 38 0Q19 5 0 26Z" fill="${paper}"/>${dot(0, -7, 5)}</g>`;
const check = (x, y) => path(`M${x} ${y}l6 6 11-13`, 'stroke-width="3"');

const covers = [
  ["anvil", "Anvil", "Review AI-written code",
    panel(24, 85, 210, 224, "AGENT") +
    rect(44, 156, 154, 43, mint, 8) + code(57, 178, [113]) +
    rect(68, 219, 143, 46, mint, 8) + code(80, 242, [103]) +
    panel(308, 45, 304, 304, "WORKSPACE") +
    path("M376 90v259", faint) + code(323, 122, [34, 29, 38, 24, 30]) +
    code(405, 129, [135, 166, 108, 156, 92, 127, 137]) +
    rect(399, 276, 184, 47, "url(#hatch)", 7) + label(415, 306, "+ changes") +
    panel(686, 85, 210, 224, "PREVIEW") +
    rect(707, 154, 168, 110, mint, 8) + path("M729 237l37-42 27 26 29-40 32 56Z", faint) +
    path("M234 197h74m304 0h74", dashed) + dot(271, 197) + dot(649, 197)],
  ["lawflow", "LawFlow", "A CRM for law firms",
    [52, 338, 624].map((x, i) =>
      panel(x, 73, 242, 249, ["LEADS", "PROPOSALS", "ACCEPTED"][i]) +
      [0, 1, 2].slice(0, 3 - i).map((row) =>
        rect(x + 19, 138 + row * 55, 204, 39, row === 0 ? mint : paper, 7) +
        dot(x + 38, 158 + row * 55, 5) + code(x + 54, 158 + row * 55, [80 + row * 15])
      ).join("") + (i === 2 ? check(x + 189, 157) : "")
    ).join("") + path("M294 196h44m242 0h44", dashed) +
    path("M322 190l7 6-7 6m286-12 7 6-7 6")],
  ["northstar", "Northstar", "Product analytics",
    panel(44, 54, 570, 286, "PRODUCT ANALYTICS") +
    path("M87 129v161h484M87 162h484M87 210h484M87 258h484", faint) +
    `<path d="M87 270l63-37 58 12 63-58 57 16 60-43 63 18 61-53 59 9v156H87Z" fill="url(#hatch)" stroke="none"/>` +
    path("M87 270l63-37 58 12 63-58 57 16 60-43 63 18 61-53 59 9", 'stroke-width="4"') +
    dot(271, 187) + dot(388, 160) + dot(512, 125) +
    panel(678, 67, 192, 105, "REVENUE") + code(698, 137, [122]) +
    panel(678, 220, 192, 105, "CONVERSION") + code(698, 288, [96]) +
    path("M614 123h64m-64 154h64", dashed)],
  ["turistar", "Turistar", "A shared trip planner",
    panel(37, 48, 545, 302, "MAP") +
    path("M59 141l87 55 102-57 122 38 87-70 101 37M57 275l81-49 98 58 130-47 124 40 69-49M117 103l30 93-9 30 35 105M281 99l-33 40-12 145 37 48M452 103l5 4-19 85 52 85-29 54M509 102l-18 73 67 18", faint) +
    path("M128 248c65 29 90-79 155-60s79 71 130 33 65-57 97-78", 'stroke-width="4" stroke-dasharray="9 8"') +
    pin(128, 248) + pin(283, 188) + pin(510, 143) +
    panel(649, 69, 235, 260, "ITINERARY") +
    path("M681 148v133", dashed) +
    [0, 1, 2].map((i) => dot(681, 149 + i * 60) +
      rect(704, 130 + i * 60, 157, 37, mint, 7) +
      code(718, 149 + i * 60, [115 - i * 16])).join("") +
    path("M582 199h67", dashed)],
  ["meu-condominio", "Meu Condomínio", "Condo finances and access",
    panel(49, 58, 520, 280, "FINANCIAL LEDGER") +
    path("M173 104v234m228-234v234M49 157h520m-520 53h520m-520 53h520", faint) +
    [0, 1, 2, 3].map((i) => code(69, 131 + i * 53, [62]) +
      code(193, 131 + i * 53, [142 - i * 11]) + code(422, 131 + i * 53, [95])).join("") +
    rect(61, 272, 491, 40, "url(#hatch)", 5) +
    panel(652, 100, 218, 192, "RECORD HISTORY") +
    path("M682 168v92", dashed) + [0, 1, 2].map((i) =>
      dot(682, 173 + i * 38) + code(703, 173 + i * 38, [132 - i * 16])).join("") +
    path("M569 291c40 0 42-94 83-94", dashed)],
  ["kestrel", "Kestrel", "Email and calendar agent",
    panel(36, 83, 222, 217, "ACTION REQUEST") +
    rect(62, 163, 170, 82, mint, 8) + path("M62 170l85 44 85-44M62 241l57-42m113 42-57-42") +
    panel(352, 49, 222, 285, "PERMISSION") +
    ["AUTO", "ASK", "OFF"].map((text, i) => rect(375, 119 + 63 * i, 176, 46, i === 1 ? mint : paper, 8) +
      label(393, 148 + 63 * i, text) + dot(531, 142 + 63 * i, 6, i === 1 ? green : paper)).join("") +
    panel(668, 83, 222, 217, "ACTIVITY LOG") +
    [0, 1, 2].map((i) => check(691, 156 + i * 42) + code(723, 157 + i * 42, [121 - 14 * i])).join("") +
    path("M258 191h94m222 0h94", dashed) + dot(305, 191) + dot(621, 191)],
  ["devlinger", "Dev Linger", "Find running dev services",
    panel(74, 57, 455, 281, "LINUX SYSTEM TRAY") +
    ["DEV SERVER", "DOCKER", "LOCAL WORKER"].map((text, i) =>
      rect(98, 127 + i * 62, 407, 46, i === 0 ? mint : paper, 7) +
      dot(121, 150 + i * 62) + label(147, 156 + i * 62, text) +
      code(405, 150 + i * 62, [72 - i * 9])).join("") +
    panel(653, 112, 200, 171, "PROCESS") +
    path("M671 230h24l13-37 16 63 14-45 16 19h82", 'stroke-width="3"') +
    path("M529 197h124", dashed) + dot(590, 197)],
  ["skills", "Engineering Skills", "Website review skills",
    panel(52, 106, 289, 181, "AGENT") +
    path("M77 186l17 12-17 12m32 0h42", 'stroke-width="3"') + code(77, 248, [186]) +
    ["SEO", "CONTENT", "USABILITY"].map((text, i) =>
      rect(588, 62 + i * 99, 264, 70, i === 1 ? mint : paper, 10) +
      check(613, 96 + i * 99) + label(647, 103 + i * 99, text) +
      path(`M341 197h110q47 0 47 ${i === 1 ? 0 : i === 0 ? -100 : 100}h90`, dashed)).join("") +
    dot(451, 197)],
  ["create-mvp", "Create MVP", "Scaffold a SaaS app",
    panel(38, 95, 365, 203, "TERMINAL") +
    label(65, 179, "$ create-mvp") + code(66, 220, [253, 184, 117]) +
    panel(551, 44, 326, 305, "PROJECT TREE") +
    path("M584 113v191m0-149h24m-24 62h24m-24 62h24", dashed) +
    ["APP", "DATABASE", "AUTH"].map((text, i) =>
      rect(608, 135 + i * 62, 240, 39, i === 0 ? mint : paper, 7) +
      label(628, 162 + i * 62, text)).join("") +
    path("M403 196h148", dashed) + dot(477, 196)],
  ["typed-svg-sprite", "Typed SVG Sprite", "Typed icons for React",
    panel(34, 61, 213, 272, "SVG SOURCES") +
    [0, 1, 2].map((i) => rect(59, 124 + 61 * i, 162, 41, mint, 7) +
      dot(81, 145 + 61 * i, 6, paper) + code(101, 145 + 61 * i, [95 - 12 * i])).join("") +
    panel(344, 101, 231, 193, "GENERATED SPRITE") +
    rect(374, 169, 170, 89, "url(#hatch)", 8) + label(403, 221, "symbol[]") +
    panel(672, 61, 213, 272, "TYPED ICONS") +
    rect(700, 124, 156, 156, mint, 8) +
    path("M778 124v156m-78-78h156M732 164h15m-7-7v14m62 50 16 20m0-20-16 20") +
    dot(816, 163, 10, paper) + check(726, 242) +
    path("M247 197h97m231 0h97", dashed) + dot(293, 197) + dot(625, 197)],
];

async function text(input, fontfile, family, size, top, right) {
  const { data, info } = await sharp({
    text: {
      text: `<span foreground="${fontfile === font ? ink : green}">${input}</span>`,
      font: `${family} ${size}`,
      fontfile,
      rgba: true,
    },
  }).png().toBuffer({ resolveWithObject: true });
  return { input: data, left: right ? right - info.width : Math.round((width - info.width) / 2), top };
}

for (const [index, [slug, title, subtitle, art]] of covers.entries()) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs>
      <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M60 0H0v60" fill="none" stroke="#cbd5e1" stroke-opacity=".52"/></pattern>
      <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width="8" height="8" fill="${mint}"/><path d="M0 0v8" stroke="${green}" stroke-opacity=".27"/></pattern>
    </defs>
    <rect width="100%" height="100%" fill="${paper}"/>
    <rect width="100%" height="100%" fill="url(#grid)"/>
    <g stroke="${green}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" transform="translate(260 293)">
      ${path("M-41 47h24m-12-12v24m989 257h24m-12-12v24", faint)}
      ${art}
    </g>
    <path d="M72 736h1296" stroke="#cbd5e1"/>
  </svg>`;
  const layers = await Promise.all([
    text(subtitle, font, "Instrument Sans SemiBold", 58, 98),
    text(title, font, "Instrument Sans SemiBold", 83, 181),
    text(`PROJECT ${String(index + 1).padStart(2, "0")}`, mono, "JetBrains Mono", 19, 756, 188),
    text("andremarinho.me", mono, "JetBrains Mono", 22, 753, 1368),
  ]);
  await sharp(Buffer.from(svg)).composite(layers).webp({ quality: 91 })
    .toFile(`src/content/projects/${slug}/cover.webp`);
}
