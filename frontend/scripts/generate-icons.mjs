// Renders the app icons for the web manifest from one source SVG.
//
//   node scripts/generate-icons.mjs
//
// Run this again only when the logo or the brand colours change; the PNGs are committed, so a
// normal build and CI never need it. Android's installer wants real PNGs at 192 and 512, iOS
// wants an opaque apple-touch-icon, and a "maskable" copy has to keep the logo inside a circle
// because Android crops the icon to the launcher's own shape (circle, squircle, rounded square).

import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const HONEY = "#f59e0b"; // --primary
const HIVE = "#1f2937"; // --secondary

/** The hexagon + open book from src/app/icon.svg, drawn in a 32x32 box. */
const LOGO = `
  <path d="M16 1 29 8.5v15L16 31 3 23.5v-15Z" fill="${HONEY}"/>
  <path d="M16 11.5c-2.6-1.5-5.4-1.7-8-.8v10.8c2.6-.9 5.4-.7 8 .8 2.6-1.5 5.4-1.7 8-.8V10.7c-2.6-.9-5.4-.7-8 .8Zm0 0v10.8"
        fill="none" stroke="${HIVE}" stroke-width="1.8" stroke-linejoin="round"/>`;

/**
 * One icon as an SVG string.
 * @param background fills the whole square (iOS and maskable icons can't be transparent)
 * @param scale how much of the square the logo fills; maskable icons need to stay inside the
 *   safe circle, which is 80% of the width, so the logo is drawn smaller and centred
 */
function svg({ background = null, scale = 1 }) {
  const size = 32;
  const inset = (size * (1 - scale)) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  ${background ? `<rect width="${size}" height="${size}" fill="${background}"/>` : ""}
  <g transform="translate(${inset} ${inset}) scale(${scale})">${LOGO}</g>
</svg>`;
}

const icons = [
  // Normal icons: transparent, logo edge to edge
  { file: "icon-192.png", size: 192, options: {} },
  { file: "icon-512.png", size: 512, options: {} },
  // Maskable: solid background, logo at 60% so no launcher shape can clip it
  { file: "icon-maskable-512.png", size: 512, options: { background: HIVE, scale: 0.6 } },
  // iOS home screen: no transparency, and iOS rounds the corners itself
  { file: "apple-touch-icon.png", size: 180, options: { background: HIVE, scale: 0.8 } },
];

await mkdir("public", { recursive: true });
for (const { file, size, options } of icons) {
  await sharp(Buffer.from(svg(options)), { density: 512 })
    .resize(size, size)
    .png()
    .toFile(`public/${file}`);
  console.log(`public/${file}  ${size}x${size}`);
}
