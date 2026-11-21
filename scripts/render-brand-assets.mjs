#!/usr/bin/env node
/**
 * Rasterizes the brand sources in assets/brand/*.svg into the PNGs that
 * app.json points at (app icon, Android adaptive layers, native splash,
 * favicon).
 *
 *   node scripts/render-brand-assets.mjs
 *
 * No dependencies: the mark is two rounded bars, so the sources only use
 * <rect> (x, y, width, height, optional rx, solid fill). This reads that
 * subset, draws it with 8×8 supersampling and writes the PNG with node's
 * own zlib. Anything else in a source (a path, a gradient, a transform) is
 * an error, so a richer drawing never renders silently wrong; at that point
 * switch to a real rasterizer such as sharp.
 *
 * An output marked `opaque` is written as RGB with no alpha channel at all
 * (the App Store rejects icons with transparency).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "assets/brand");
const OUT = join(ROOT, "assets");

const JOBS = [
  { source: "icon.svg", output: "icon.png", size: 1024, opaque: true },
  { source: "adaptive-foreground.svg", output: "adaptive-icon.png", size: 1024 },
  { source: "adaptive-monochrome.svg", output: "adaptive-icon-monochrome.png", size: 1024 },
  { source: "splash.svg", output: "splash-icon.png", size: 1024 },
  { source: "favicon.svg", output: "favicon.png", size: 48, opaque: true },
];

const SAMPLES = 8;

function attrs(tag) {
  const out = {};
  for (const [, key, value] of tag.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)) out[key] = value;
  return out;
}

function hex(value) {
  const m = /^#([0-9a-fA-F]{6})$/.exec(value ?? "");
  if (!m) throw new Error(`Only #RRGGBB fills are supported, got "${value}"`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function parse(svgText, file) {
  const body = svgText.replace(/<\?xml[^>]*\?>/g, "").replace(/<!--[\s\S]*?-->/g, "");
  const svg = /<svg\b([^>]*)>/.exec(body);
  if (!svg) throw new Error(`${file}: no <svg> element`);
  const { width, height, viewBox } = attrs(svg[1]);
  const [vx, vy, vw, vh] = (viewBox ?? `0 0 ${width} ${height}`).split(/\s+/).map(Number);
  const rects = [];
  for (const [, tag, rest] of body.matchAll(/<([a-zA-Z]+)\b([^>]*)\/?>/g)) {
    if (tag === "svg") continue;
    if (tag !== "rect") throw new Error(`${file}: <${tag}> is not supported, only <rect>`);
    const a = attrs(rest);
    const unknown = Object.keys(a).filter((k) => !["x", "y", "width", "height", "rx", "fill"].includes(k));
    if (unknown.length) throw new Error(`${file}: unsupported rect attributes ${unknown.join(", ")}`);
    const w = Number(a.width);
    const h = Number(a.height);
    rects.push({
      x: Number(a.x ?? 0),
      y: Number(a.y ?? 0),
      w,
      h,
      r: Math.min(Number(a.rx ?? 0), w / 2, h / 2),
      color: hex(a.fill),
    });
  }
  return { vx, vy, vw, vh, rects };
}

function inside(rect, px, py) {
  const { x, y, w, h, r } = rect;
  if (px < x || px > x + w || py < y || py > y + h) return false;
  if (r <= 0) return true;
  const cx = Math.min(Math.max(px, x + r), x + w - r);
  const cy = Math.min(Math.max(py, y + r), y + h - r);
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= r * r;
}

/** Straight (non-premultiplied) RGBA, painter's order, source-over. */
function render({ vx, vy, vw, vh, rects }, size) {
  const px = new Float64Array(size * size * 4);
  const sx = vw / size;
  const sy = vh / size;
  const n = SAMPLES * SAMPLES;
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sj = 0; sj < SAMPLES; sj++) {
        for (let si = 0; si < SAMPLES; si++) {
          const x = vx + (i + (si + 0.5) / SAMPLES) * sx;
          const y = vy + (j + (sj + 0.5) / SAMPLES) * sy;
          // Rects in these sources never overlap except over a full-bleed
          // background, so the topmost hit decides the sample.
          for (let k = rects.length - 1; k >= 0; k--) {
            if (inside(rects[k], x, y)) {
              const [cr, cg, cb] = rects[k].color;
              r += cr;
              g += cg;
              b += cb;
              a += 1;
              break;
            }
          }
        }
      }
      const o = (j * size + i) * 4;
      if (a > 0) {
        px[o] = r / a;
        px[o + 1] = g / a;
        px[o + 2] = b / a;
      }
      px[o + 3] = (a / n) * 255;
    }
  }
  return px;
}

function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])) >>> 0, 0);
  return Buffer.concat([head, data, crc]);
}

function png(pixels, size, opaque) {
  const channels = opaque ? 3 : 4;
  const raw = Buffer.alloc(size * (size * channels + 1));
  for (let j = 0; j < size; j++) {
    const row = j * (size * channels + 1);
    raw[row] = 0; // filter: none
    for (let i = 0; i < size; i++) {
      const o = (j * size + i) * 4;
      if (opaque && pixels[o + 3] < 254.5) {
        throw new Error(`pixel ${i},${j} is not opaque; an opaque output needs a full-bleed background rect`);
      }
      for (let c = 0; c < channels; c++) {
        raw[row + 1 + i * channels + c] = Math.round(pixels[o + c]);
      }
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = opaque ? 2 : 6; // RGB or RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

for (const job of JOBS) {
  const drawing = parse(readFileSync(join(SRC, job.source), "utf8"), job.source);
  const file = png(render(drawing, job.size), job.size, !!job.opaque);
  writeFileSync(join(OUT, job.output), file);
  console.log(`${job.output}  ${job.size}×${job.size}  ${job.opaque ? "RGB, no alpha" : "RGBA"}  ${file.length} bytes`);
}
