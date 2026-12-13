// Reproducible icon generator. Run: node src/pwa/make-icons.mjs
// Draws an original geometric "F" mark (plum, cream, gold) as SVG and rasterizes
// it with the installed Playwright Chromium. Not part of the deploy build.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const out = join(dirname(fileURLToPath(import.meta.url)), "../../public/icons");
const PLUM = "#5b2a6e", CREAM = "#faf7f2", GOLD = "#c98a12";

// Mark is drawn in a 512 box; `scale` shrinks it toward the center (maskable safe zone).
function svg(size, { rounded, scale }) {
  const r = rounded ? 112 : 0;
  const t = (1 - scale) * 256;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
<rect width="512" height="512" rx="${r}" fill="${PLUM}"/>
<g transform="translate(${t} ${t}) scale(${scale})">
<rect x="156" y="120" width="64" height="272" rx="32" fill="${CREAM}"/>
<rect x="156" y="120" width="204" height="64" rx="32" fill="${CREAM}"/>
<rect x="156" y="216" width="150" height="56" rx="28" fill="${CREAM}"/>
<circle cx="338" cy="362" r="34" fill="${GOLD}"/>
</g></svg>`;
}

const jobs = [
  ["icon-192.png", 192, { rounded: true, scale: 1 }],
  ["icon-512.png", 512, { rounded: true, scale: 1 }],
  ["icon-maskable-512.png", 512, { rounded: false, scale: 0.78 }], // content inside the 80% safe zone
  ["apple-touch-icon.png", 180, { rounded: false, scale: 0.9 }],   // iOS rounds the corners itself
];

await mkdir(out, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const [name, size, opts] of jobs) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<body style="margin:0;background:transparent">${svg(size, opts)}</body>`);
    await writeFile(join(out, name), await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } }));
    console.log("wrote", name);
  }
} finally { await browser.close(); }
