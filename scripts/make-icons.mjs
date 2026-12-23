// Draws the app icons from one SVG. Run it again after changing the drawing: node scripts/make-icons.mjs
import { writeFile } from "node:fs/promises";
import sharp from "sharp";

const PETAL = "M0 0C-15 -10 -21 -34 -8 -49C-4 -54 4 -54 8 -49C21 -34 15 -10 0 0Z";
const petals = (scale, fill, turn = 0) =>
  [0, 72, 144, 216, 288]
    .map((angle) => `<path d="${PETAL}" transform="rotate(${angle + turn}) scale(${scale})" fill="${fill}"/>`)
    .join("");
const veins = [0, 72, 144, 216, 288]
  .map(
    (angle) =>
      `<path d="M0 -14C-2 -22 -2 -31 0 -39" transform="rotate(${angle})" fill="none" stroke="#e9a3bc" stroke-width="1.7" stroke-linecap="round" stroke-opacity=".75"/>`,
  )
  .join("");

/** `size` is how much of the square the flower fills. Android may crop maskable icons to a circle. */
const icon = (size, corner = 0) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200" width="1024" height="1024">
  <defs>
    <linearGradient id="ground" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f7cfdb"/><stop offset=".55" stop-color="#eeadc3"/><stop offset="1" stop-color="#cfa9d8"/>
    </linearGradient>
    <linearGradient id="petal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#fdeaf0"/>
    </linearGradient>
    <filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#99466b" flood-opacity=".28"/></filter>
  </defs>
  <rect x="-100" y="-100" width="200" height="200" rx="${corner}" fill="url(#ground)"/>
  <g transform="translate(0 3) scale(${size})" filter="url(#soft)">
    ${petals(1, "url(#petal)")}
    ${veins}
    <circle r="11.5" fill="#fce8d9"/>
    <circle r="7" fill="#e9a57f"/>
  </g>
</svg>`;

const png = (svg, pixels) =>
  sharp(Buffer.from(svg), { density: 300 }).resize(pixels, pixels).png({ compressionLevel: 9 }).toBuffer();
const write = async (path, svg, pixels) =>
  writeFile(new URL(`../${path}`, import.meta.url), await png(svg, pixels));

await write("public/icons/icon-192.png", icon(1.34, 44), 192);
await write("public/icons/icon-512.png", icon(1.34, 44), 512);
await write("public/icons/maskable-512.png", icon(1.12), 512);
await write("src/app/apple-icon.png", icon(1.34), 180);
await write("src/app/icon.png", icon(1.5, 44), 96);
// A single-colour shape. Android tints it for the status bar.
const badge = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -60 120 120" width="1024" height="1024">${petals(1, "#fff")}</svg>`;
await write("public/icons/badge-96.png", badge, 96);
