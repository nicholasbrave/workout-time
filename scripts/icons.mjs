// Renders the app icons in public/ from one SVG design. Run: npm run icons
import sharp from 'sharp';

const BG = '#0F1012';
const FG = '#D4FF4F';
// Dumbbell glyph on a 64-unit grid, scaled to `s` of the canvas (keeps maskable icons inside the safe zone).
const svg = (s, round) => {
  const k = s / 64;
  const o = (64 - s) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="${round ? 14 : 0}" fill="${BG}"/>
  <g transform="translate(${o} ${o}) scale(${k})" stroke="${FG}" stroke-width="5" stroke-linecap="round" fill="none">
    <path d="M18 20v24M46 20v24M11 27v10M53 27v10M18 32h28"/>
  </g></svg>`;
};

const out = [
  ['pwa-192.png', 192, 64, false],
  ['pwa-512.png', 512, 64, false],
  ['maskable-512.png', 512, 44, false],
  ['apple-touch-icon.png', 180, 56, false],
];
for (const [name, px, s, round] of out) {
  await sharp(Buffer.from(svg(s, round)), { density: 72 * (px / 64) })
    .resize(px, px)
    .png()
    .toFile(`public/${name}`);
  console.log('wrote public/' + name);
}
