import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const width = 1440;
const height = 810;
const paper = "#fcfcfb";
const ink = "#171717";
const line = "#555b91";
const grid = "#e0e0dd";
const font = process.env.COVER_FONT ?? "src/assets/fonts/InstrumentSans-SemiBold.ttf";
const fontFamily = process.env.COVER_FONT_FAMILY ?? "Instrument Sans SemiBold";
const mono = process.env.COVER_MONO ?? "src/assets/fonts/JetBrainsMono-Regular.ttf";
const monoFamily = process.env.COVER_MONO_FAMILY ?? "JetBrains Mono";
const output = process.env.COVER_OUTPUT ?? "src/content/projects";

const path = (d, attrs = "") => `<path d="${d}" fill="none" ${attrs}/>`;
const rect = (x, y, w, h, r = 8, fill = paper, attrs = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${attrs}/>`;
const circle = (x, y, r, fill = paper, attrs = "") =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${attrs}/>`;
const dot = (x, y, r = 3.5) => circle(x, y, r, line, 'stroke="none"');
const label = (x, y, value, attrs = "") =>
  `<text x="${x}" y="${y}" font-family="monospace" font-size="16" letter-spacing="1" fill="${line}" stroke="none" ${attrs}>${value}</text>`;
const fine = 'stroke-width="1.5" opacity=".65"';
const dash = 'stroke-dasharray="6 8" stroke-width="1.5" opacity=".7"';
const hatch = "url(#hatch)";
const mesh = "url(#mesh)";
const plus = (x, y) => path(`M${x-7} ${y}h14m-7-7v14`, fine);
const rows = (x, y, lengths, step = 22) => lengths.map((n,i) =>
  path(`M${x} ${y+i*step}h${n}`, 'stroke-width="2" opacity=".72"')).join("");
const group = (x, y, art, attrs = "") => `<g transform="translate(${x} ${y})" ${attrs}>${art}</g>`;
const arrow = (x, y) => path(`M${x-8} ${y-6}l8 6-8 6`);
const browserFrame = (x, y, w, h, content) => rect(x,y,w,h,12) +
  path(`M${x} ${y+34}h${w}`) + [17,31,45].map(dx=>circle(x+dx,y+17,4,paper,fine)).join("") + content;
const check = (x,y) => path(`M${x-6} ${y}l5 5 10-12`, 'stroke-width="2.8"');
const pin = (x,y) => group(x,y,`<path d="M0 24C-8 12-18 2-18-9a18 18 0 1 1 36 0C18 2 8 12 0 24Z" fill="${paper}"/>` + circle(0,-9,6,mesh));
const file = (x,y,w,h,content="") => group(x,y,
  `<path d="M0 0H${w-27}L${w} 27V${h}H0Z" fill="${paper}"/>` +
  path(`M${w-27} 0v27h27`) + content);
const orbit = (x,y,r) => group(x,y,circle(0,0,r,paper)+
  `<ellipse rx="${r*.4}" ry="${r}" fill="none" ${fine}/><ellipse rx="${r}" ry="${r*.4}" fill="none" ${fine}/>`+
  path(`M${-r} 0h${r*2}M0 ${-r}v${r*2}`,fine));
const tick = (x,y) => path(`M${x} ${y-6}v12`,fine);

// Each illustration uses the same 900 × 390 coordinate space.
const covers = [
  ["anvil", "Anvil", "Review AI-written code",
    browserFrame(146,31,554,304,
      rect(166,82,101,233,3,mesh,fine)+path("M282 65v270",fine)+
      rows(180,105,[62,48,68,39,56,44,62],26)+
      rows(310,103,[172,231,147],25)+
      rect(300,176,379,39,3,hatch,fine)+label(312,201,"+")+rows(340,195,[250])+ 
      rect(300,220,379,39,3,mesh,fine)+label(312,245,"−")+rows(340,239,[180])+
      rows(310,283,[201,137],24))+
    path("M146 122H97L70 97M700 105h58l25 25",dash)+
    orbit(62,83,27)+orbit(791,138,20)+
    path("M62 110v93h84",dash)+
    group(630,242,circle(0,0,65,paper)+circle(0,0,53,mesh,fine)+
      path("M45 45l62 62",'stroke-width="12"')+path("M45 45l62 62",`stroke="${paper}" stroke-width="6"`)+circle(0,0,24,paper,fine)+check(-3,1))+
    plus(100,300)+plus(810,246)],
  ["lawflow", "LawFlow", "A CRM for law firms",
    path("M141 292h618M164 292v18m572-18v18",fine)+
    path("M253 166h132m133 0h132",dash)+arrow(366,166)+arrow(631,166)+
    group(78,62,
      file(18,0,138,178,rows(19,62,[92,79,86,57]))+
      file(0,19,138,178,circle(39,50,13,mesh)+path("M19 89q0-22 20-22t20 22Z",fine)+rows(19,110,[95,77,91],19))+
      rect(12,137,163,80,7,paper)+path("M12 159h163",fine)+rows(30,180,[108,78],18)+label(93,263,"LEADS",'text-anchor="middle"'))+
    group(370,45,file(0,0,160,225,label(23,47,"PROPOSAL")+rows(23,81,[112,94,114,75],23)+rect(23,172,114,33,3,hatch,fine))+
      path("M72 193q12-23 20-8t23-7",fine)+label(80,280,"PROPOSALS",'text-anchor="middle"'))+
    group(655,62,file(0,0,146,196,rows(20,56,[101,79,89],24)+rect(20,137,106,38,3,mesh,fine))+
      circle(116,174,49,paper)+circle(116,174,39,hatch,fine)+path("M96 174l15 14 26-31",'stroke-width="4"')+label(82,263,"ACCEPTED",'text-anchor="middle"'))+
    plus(319,90)+plus(580,263)],
  ["northstar", "Northstar", "Product analytics",
    browserFrame(63,36,573,312,
      rect(88,90,522,229,4,mesh,'stroke="none"')+
      path("M104 111v185h480M104 158h480M104 204h480M104 250h480",fine)+
      `<path d="M104 278l70-45 66 13 65-62 69 24 73-62 65 15 72-53v188H104Z" fill="${hatch}" stroke="none"/>`+
      path("M104 278l70-45 66 13 65-62 69 24 73-62 65 15 72-53",'stroke-width="3.5"')+
      [[174,233],[305,184],[447,146],[584,108]].map(([x,y])=>circle(x,y,5,paper)).join("")+
      path("M447 111v185",dash)+rect(397,72,100,33,4,paper)+label(447,94,"USAGE",'text-anchor="middle"'))+
    path("M636 111h45v-20h42M636 245h45v40h42",dash)+
    group(758,93,circle(0,0,57,paper)+circle(0,0,39,mesh)+label(0,7,"$",'style="font-size:45px" text-anchor="middle"')+label(0,88,"REVENUE",'text-anchor="middle"'))+
    group(758,260,circle(0,0,57,paper)+circle(0,0,39,mesh)+path("M-17 19L18-19",'stroke-width="3"')+circle(-12,-13,7,paper)+circle(12,13,7,paper)+label(0,88,"CONVERSION",'text-anchor="middle"'))+plus(679,183)],
  ["turistar", "Turistar", "A shared trip planner",
    `<path d="M58 88L218 42 384 88 547 42V302L384 348 218 302 58 348Z" fill="${paper}"/>`+
    `<path d="M218 42L384 88V348L218 302Z" fill="${mesh}" ${fine}/>`+
    path("M218 42v260M384 88v260",fine)+
    path("M67 169l85-32 66 29 73-33 93 45 82-61 81 32M58 269l100-61 60 39 78-51 88 48 80-41 83 18M116 72l36 65 6 71 18 107M315 69l-24 64 5 63 30 130M491 59l-25 58-2 86 35 113",fine)+
    path("M115 252C173 280 193 169 268 192S345 273 408 215 472 134 508 119",'stroke-width="3.4" stroke-dasharray="8 7"')+
    pin(115,252)+pin(268,192)+pin(508,119)+
    path("M547 192h103",dash)+arrow(638,192)+
    group(652,50,rect(0,0,189,284,13)+rect(57,-10,75,22,5,paper)+
      label(94,45,"ITINERARY",'text-anchor="middle"')+path("M33 80v146",dash)+
      [0,1,2].map(i=>circle(33,86+i*65,7,mesh)+rect(54,68+i*65,113,37,4,i===1?hatch:paper,fine)+rows(66,87+i*65,[70-i*8])).join("")+
      path("M23 254h143",fine))+
    plus(602,92)+plus(602,296)],
  ["meu-condominio", "Meu Condomínio", "Condo finances and access",
    group(68,50,`<path d="M0 88L104 29 208 88V260H0Z" fill="${paper}"/>`+path("M0 88h208M104 29V4m0 0h48",fine)+
      [0,1,2].map(i=>[0,1].map(j=>rect(29+j*91,112+i*39,56,23,2,mesh,fine)).join("")).join("")+
      rect(78,220,52,40,2,hatch)+path("M-21 260h250",fine))+
    path("M276 177h71",dash)+arrow(334,177)+
    group(349,38,file(0,0,330,304,label(24,50,"FINANCIAL LEDGER")+
      path("M24 74h282M24 112h282M24 155h282M24 198h282M24 241h282M105 74v167M222 74v167",fine)+
      rect(24,198,282,43,0,hatch,'stroke="none"')+
      [0,1,2,3].map(i=>rows(38,93+i*43,[43])+rows(120,93+i*43,[70-i*7])+rows(237,93+i*43,[46])).join("")+
      rows(235,270,[48])))+
    path("M679 177h78",dash)+
    group(774,176,circle(0,0,58,paper)+circle(0,0,45,mesh,fine)+rect(-23,-5,46,32,4,paper)+path("M-15-5v-12a15 15 0 0 1 30 0v12")+circle(0,9,4,line,'stroke="none"'))+plus(758,75)],
  ["kestrel", "Kestrel", "Email and calendar agent",
    group(66,98,rect(0,0,196,133,8,paper)+path("M0 7l98 68 98-68M0 126l68-54m128 54-68-54")+rect(51,-43,94,57,3,paper)+rows(66,-26,[63,44],16)+label(98,163,"EMAIL",'text-anchor="middle"'))+
    path("M262 165h64l40 29",dash)+
    group(451,193,orbit(0,0,84)+circle(0,0,46,paper)+path("M-25 9l25-39 25 39-25-8Z",'stroke-width="3"')+circle(0,0,102,'none',dash)+label(0,128,"AGENT",'text-anchor="middle"'))+
    path("M535 193l44-28h63",dash)+arrow(632,165)+
    group(642,59,rect(0,0,198,214,10,paper)+rect(0,0,198,40,9,hatch)+path("M0 40h198M45-12v25m108-25v25",'stroke-width="3"')+
      [0,1,2,3].map(i=>[0,1,2,3,4].map(j=>rect(17+j*34,57+i*34,25,24,2,i===2&&j===2?mesh:paper,fine)).join("")).join("")+
      check(98,139)+label(99,245,"CALENDAR",'text-anchor="middle"'))+
    path("M451 91V43m-46 4h92",dash)+rect(396,8,110,36,4,paper)+label(451,32,"ASK FIRST",'text-anchor="middle"')+plus(309,268)+plus(590,76)],
  ["devlinger", "Dev Linger", "Find running dev services",
    browserFrame(82,61,500,280,
      path("M82 95h500",fine)+rect(105,118,454,45,4,mesh)+
      [0,1,2].map(i=>circle(128,140+i*66,7,i===0?line:paper)+label(151,146+i*66,["DEV SERVER","DOCKER","LOCAL WORKER"][i])+rows(392,140+i*66,[111-i*15])).join("")+
      path("M105 180h454M105 246h454",fine))+
    path("M582 201h86",dash)+arrow(651,201)+
    group(742,201,circle(0,0,81,paper)+circle(0,0,66,mesh,fine)+circle(0,0,35,paper)+
      path("M-60 0h120M0-60v120",fine)+path("M-24 0h13l8-19 10 38 9-19h9",'stroke-width="3"')+
      [0,1,2,3,4,5,6,7].map(i=>`<g transform="rotate(${i*45})">${tick(0,-73)}</g>`).join("")+
      label(0,115,"PROCESS",'text-anchor="middle"'))+plus(642,95)+plus(642,302)],
  ["skills", "Engineering Skills", "Website review skills",
    group(71,102,browserFrame(0,0,270,182,path("M28 78l22 17-22 17m40 0h53",'stroke-width="3"')+rows(28,141,[186]))+label(135,214,"AGENT",'text-anchor="middle"'))+
    path("M341 193h96m0 0c58 0 35-122 95-122h62m-157 122h157m-157 0c58 0 35 122 95 122h62",dash)+dot(437,193,5)+
    [0,1,2].map(i=>group(594,27+i*122,
      circle(43,43,43,paper)+circle(43,43,33,mesh,fine)+
      (i===0?circle(39,39,13,paper)+path("M49 49l12 12",'stroke-width="3"'):i===1?rect(27,24,32,38,3,paper)+rows(33,34,[19,19,13],9):circle(43,34,7,paper)+path("M25 58q0-18 18-18t18 18Z"))+
      label(106,48,["SEO","CONTENT","USABILITY"][i])+check(236,43)+path("M95 66h156",fine))).join("")+plus(389,83)+plus(497,318)],
  ["create-mvp", "Create MVP", "Scaffold a SaaS app",
    browserFrame(62,96,324,197,label(84,160,"$ create-mvp",'style="font-size:22px"')+rows(84,196,[242,191,126],22)+rect(84,258,9,15,0,line,'stroke="none"'))+
    path("M386 195h105",dash)+arrow(476,195)+
    group(516,28,
      `<path d="M0 12H95L112 0H307V74H0Z" fill="${paper}"/>`+label(22,48,"PROJECT")+
      path("M28 74v249m0-196h40m-40 92h40m-40 92h40",dash)+
      ["APP","DATABASE","AUTH"].map((s,i)=>group(69,94+i*92,
        `<path d="M0 0H60L76 15H230V67H0Z" fill="${i===1?hatch:paper}"/>`+label(18,43,s)+
        (i===0?path("M184 28l-10 9 10 9m13-18 10 9-10 9"):i===1?`<ellipse cx="191" cy="31" rx="14" ry="6" fill="${paper}"/><path d="M177 31v17q14 12 28 0V31M177 39q14 12 28 0" fill="none"/>`:rect(178,36,27,20,3,paper)+path("M184 36v-8a8 8 0 0 1 16 0v8")))).join(""))+
    plus(445,107)+plus(445,289)],
  ["typed-svg-sprite", "Typed SVG Sprite", "Typed icons for React",
    [0,1,2].map(i=>group(67+i*20,67+i*68,file(0,0,146,111,
      rect(15,18,59,59,3,mesh,fine)+(i===0?circle(44,48,14,paper):i===1?path("M28 60l16-26 16 26Z"):path("M44 32v32m-16-16h32"))+label(86,57,"SVG")))).join("")+
    path("M253 190h103",dash)+arrow(340,190)+
    group(365,99,rect(0,0,204,183,9,paper)+rect(18,18,168,147,4,mesh)+path("M102 18v147M18 91h168",fine)+
      circle(60,54,20,paper)+path("M123 70l20-34 20 34ZM60 108v36m-18-18h36")+check(143,126)+label(102,217,"SPRITE",'text-anchor="middle"'))+
    path("M569 190h105",dash)+arrow(658,190)+
    group(681,74,file(0,0,153,234,label(20,50,"TSX")+rows(20,79,[104,85,99],23)+rect(20,151,113,53,4,hatch)+label(76,183,"Icon",'text-anchor="middle"'))+circle(127,208,32,paper)+check(126,209))+
    plus(316,93)+plus(614,286)],
];

const escapeMarkup = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

async function text(value, fontfile, family, size, top, right) {
  const { data, info } = await sharp({ text: {
    text: `<span foreground="${ink}">${escapeMarkup(value)}</span>`,
    font: `${family} ${size}`,
    fontfile,
    rgba: true,
  }}).png().toBuffer({ resolveWithObject: true });
  return { input: data, left: right ? right - info.width : Math.round((width-info.width)/2), top };
}

for (const [slug, title, subtitle, art] of covers) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <pattern id="grid" width="72" height="72" patternUnits="userSpaceOnUse">
        <path d="M72 0H0V72" fill="none" stroke="${grid}" stroke-width="1.5"/>
      </pattern>
      <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <rect width="7" height="7" fill="${paper}"/><path d="M0 0V7" stroke="${line}" stroke-width="1.15" opacity=".36"/>
      </pattern>
      <pattern id="mesh" width="8" height="8" patternUnits="userSpaceOnUse">
        <rect width="8" height="8" fill="${paper}"/><path d="M8 0H0V8" fill="none" stroke="${line}" stroke-width=".85" opacity=".3"/>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="${paper}"/>
    <rect width="100%" height="100%" fill="url(#grid)"/>
    <g transform="translate(225 292) scale(1.1)" stroke="${line}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      ${art}
    </g>
  </svg>`;
  const layers = await Promise.all([
    text(subtitle, font, fontFamily, 55, 105),
    text(title, font, fontFamily, 80, 174),
    text("andremarinho.me", mono, monoFamily, 24, 750, 1384),
  ]);
  const dir = join(output, slug);
  await mkdir(dir, { recursive: true });
  await sharp(Buffer.from(svg)).composite(layers).webp({ quality: 93 }).toFile(join(dir, "cover.webp"));
}