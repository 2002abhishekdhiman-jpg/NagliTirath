/**
 * Generates clearly-labelled placeholder SVGs for photo slots.
 *
 * These are TEMPORARY stand-ins: each file states that an authentic,
 * authorized Nangli Tirath photograph belongs there. Replace them through
 * Admin → Media (or drop real files into public/images/placeholders/).
 *
 * Run: node scripts/generate-placeholders.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT = path.join(process.cwd(), "public", "images", "placeholders");
mkdirSync(OUT, { recursive: true });

const files = [
  { name: "hero-temple.svg", w: 900, h: 1120, label: "Temple / Ashram", sub: "Hero photograph" },
  { name: "hero-secondary.svg", w: 640, h: 800, label: "Sacred detail", sub: "Supporting image" },
  { name: "intro-wide.svg", w: 1200, h: 760, label: "Nangli Tirath", sub: "Heritage photograph" },
  { name: "intro-small.svg", w: 640, h: 760, label: "Ashram", sub: "Supporting image" },
  { name: "wisdom-main.svg", w: 980, h: 1180, label: "Teachings", sub: "Editorial image" },
  { name: "wisdom-overlay.svg", w: 560, h: 700, label: "Publication", sub: "Book / scripture" },
  { name: "guru-portrait-1.svg", w: 720, h: 900, label: "Guru portrait", sub: "Authentic portrait pending" },
  { name: "guru-portrait-2.svg", w: 720, h: 900, label: "Guru portrait", sub: "Authentic portrait pending" },
  { name: "guru-portrait-3.svg", w: 720, h: 900, label: "Guru portrait", sub: "Authentic portrait pending" },
  { name: "ashram-1.svg", w: 900, h: 700, label: "Ashram", sub: "Location photograph" },
  { name: "ashram-2.svg", w: 900, h: 700, label: "Ashram", sub: "Location photograph" },
  { name: "timeline-1.svg", w: 640, h: 480, label: "Archive", sub: "Historical photograph" },
  { name: "event-cover.svg", w: 1000, h: 620, label: "Event", sub: "Event cover" },
  { name: "book-cover-1.svg", w: 600, h: 850, label: "Book cover", sub: "Publication cover" },
  { name: "book-cover-2.svg", w: 600, h: 850, label: "Book cover", sub: "Publication cover" },
  { name: "book-cover-3.svg", w: 600, h: 850, label: "Book cover", sub: "Publication cover" },
  { name: "book-cover-4.svg", w: 600, h: 850, label: "Book cover", sub: "Publication cover" },
  { name: "audio-thumb.svg", w: 800, h: 800, label: "Audio", sub: "Track artwork" },
  { name: "video-thumb.svg", w: 1280, h: 720, label: "Video", sub: "Thumbnail" },
  { name: "gallery-1.svg", w: 800, h: 1000, label: "Gallery", sub: "Photograph" },
  { name: "gallery-2.svg", w: 1000, h: 700, label: "Gallery", sub: "Photograph" },
  { name: "gallery-3.svg", w: 800, h: 800, label: "Gallery", sub: "Photograph" },
  { name: "gallery-4.svg", w: 700, h: 950, label: "Gallery", sub: "Photograph" },
  { name: "gallery-5.svg", w: 1100, h: 700, label: "Gallery", sub: "Photograph" },
  { name: "gallery-6.svg", w: 800, h: 1050, label: "Gallery", sub: "Photograph" },
  { name: "visit-1.svg", w: 1100, h: 740, label: "Nangli Tirath", sub: "Visitor photograph" },
];

function svg({ w, h, label, sub }) {
  const cx = w / 2;
  const cy = h / 2;
  const archW = Math.min(w * 0.52, 360);
  const archH = Math.min(h * 0.5, 420);
  const fontSizeLabel = Math.max(20, Math.min(w, h) * 0.045);
  const fontSizeSub = Math.max(14, Math.min(w, h) * 0.03);
  const fontSizeNote = Math.max(12, Math.min(w, h) * 0.026);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Placeholder image: ${label} — authentic Nangli Tirath photograph pending">
  <rect width="${w}" height="${h}" fill="#F1E9E0"/>
  <g fill="none" stroke="#B68A45" stroke-width="2" opacity="0.5">
    <path d="M ${cx - archW / 2} ${cy + archH / 2} L ${cx - archW / 2} ${cy - archH / 2 + archW / 2} A ${archW / 2} ${archW / 2} 0 0 1 ${cx + archW / 2} ${cy - archH / 2 + archW / 2} L ${cx + archW / 2} ${cy + archH / 2} Z"/>
    <path d="M ${cx - archW / 2 + 18} ${cy + archH / 2} L ${cx - archW / 2 + 18} ${cy - archH / 2 + archW / 2} A ${archW / 2 - 18} ${archW / 2 - 18} 0 0 1 ${cx + archW / 2 - 18} ${cy - archH / 2 + archW / 2} L ${cx + archW / 2 - 18} ${cy + archH / 2}" opacity="0.6"/>
  </g>
  <g fill="#38271F" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif">
    <text x="${cx}" y="${cy - 8}" font-size="${fontSizeLabel}" font-weight="600">${label}</text>
    <text x="${cx}" y="${cy + fontSizeLabel}" font-size="${fontSizeSub}" fill="#8B7A6D" font-family="Arial, Helvetica, sans-serif">${sub}</text>
  </g>
  <g text-anchor="middle" font-family="Arial, Helvetica, sans-serif">
    <rect x="${cx - Math.min(w * 0.42, 330)}" y="${h - 84}" width="${Math.min(w * 0.84, 660)}" height="44" rx="22" fill="#C95B2B" opacity="0.12"/>
    <text x="${cx}" y="${h - 56}" font-size="${fontSizeNote}" fill="#A83E20" font-weight="600" letter-spacing="1.5">PLACEHOLDER — AUTHENTIC PHOTOGRAPH PENDING</text>
  </g>
</svg>
`;
}

let count = 0;
for (const file of files) {
  writeFileSync(path.join(OUT, file.name), svg(file), "utf8");
  count += 1;
}
console.log(`generated ${count} placeholders in public/images/placeholders/`);
