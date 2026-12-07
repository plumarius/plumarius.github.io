// Draws the plumarius feather as SVG paths and writes it into the site.
//
//   bun scripts/feather.mjs      (or: node scripts/feather.mjs)
//
// It replaces the paths between <!-- feather:start --> and <!-- feather:end -->
// in index.html, and writes feather.svg (for the avatar) and favicon.svg.
// The random numbers come from a fixed seed, so every run draws the same feather.
import { readFileSync, writeFileSync } from "node:fs";

function feather(o) {
  const { p0, p1, p2 } = o;
  const start = o.start ?? 0.12;
  const maxLen = o.maxLen ?? 150;
  const step = o.step ?? 0.0065;
  const w = o.width ?? 1;
  const at = (t) => [
    (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
    (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1],
  ];
  const tangent = (t) => {
    const dx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
    const dy = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
    const n = Math.hypot(dx, dy);
    return [dx / n, dy / n];
  };
  let seed = o.seed ?? 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const f = (n) => +n.toFixed(1);
  const paths = [];
  // t: where the path starts on the shaft (0 at the base, 1 at the tip).
  const add = (cls, d, width, opacity, t) => paths.push({ cls, d, width, opacity, t });

  // Barbs: long in the middle, short at the tip, pointing toward the tip.
  for (let t = start; t < 0.985; t += step) {
    for (const side of [1, -1]) {
      const [x, y] = at(t);
      const [tx, ty] = tangent(t);
      const nx = -ty * side, ny = tx * side;
      const u = Math.min(1, (t - start + 0.04) / (1.03 - start));
      let len = maxLen * Math.pow(Math.sin(Math.PI * u), 0.75);
      if (side === -1) len *= 0.8;
      len *= 0.88 + rand() * 0.18;
      if (rand() < 0.04) len *= 0.55; // a split in the vane
      const a = 0.95;
      const dx = nx * Math.cos(a) + tx * Math.sin(a);
      const dy = ny * Math.cos(a) + ty * Math.sin(a);
      const ex = x + dx * len, ey = y + dy * len;
      const cx = x + dx * len * 0.5 + tx * 10, cy = y + dy * len * 0.5 + ty * 10;
      const downy = t < start + 0.12;
      add("b", `M${f(x)} ${f(y)}Q${f(cx)} ${f(cy)} ${f(ex)} ${f(ey)}`, downy ? 0.8 * w : w, downy ? 0.35 : 0.8, t);
    }
  }
  // Soft down at the base.
  for (let i = 0; i < (o.down ?? 26); i++) {
    const t = 0.03 + rand() * 0.1;
    const [x, y] = at(t);
    const ang = -Math.PI / 2 + (rand() - 0.5) * 2.6;
    const len = 30 + rand() * 45;
    const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len * 0.6 - 10;
    add("d", `M${f(x)} ${f(y)}Q${f(x + (rand() - 0.5) * 40)} ${f(y - 25)} ${f(ex)} ${f(ey)}`, 0.7 * w, 0.3, t);
  }
  // The shaft goes last, so it sits on top.
  add("s", `M${p0[0]} ${p0[1]}Q${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`, o.shaftWidth ?? 3, 1);
  return paths;
}

// withT: also write data-t, which the page's breeze uses to keep each barb
// on the bending shaft. The standalone SVGs leave it out.
const toSvg = (paths, indent, withT = false) =>
  paths.map((p) => `${indent}<path class="${p.cls}" d="${p.d}" stroke-width="${p.width}"` +
    (p.opacity === 1 ? "" : ` stroke-opacity="${p.opacity}"`) +
    (withT && p.t !== undefined ? ` data-t="${p.t.toFixed(4)}"` : "") + "/>").join("\n");

const shape = { p0: [120, 620], p1: [150, 260], p2: [330, 30], seed: 7 };

// 1. The page.
const page = readFileSync("index.html", "utf8");
const marked = /<!-- feather:start -->[\s\S]*?<!-- feather:end -->/;
if (!marked.test(page)) throw new Error("index.html has no feather markers");
writeFileSync("index.html", page.replace(marked, () =>
  `<!-- feather:start -->\n${toSvg(feather(shape), "      ", true)}\n      <!-- feather:end -->`));

// 2. A standalone feather for the avatar and social images.
const standalone = (paths, viewBox, color) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" fill="none" stroke="${color}" stroke-linecap="round">\n` +
  toSvg(paths, "  ") + "\n</svg>\n";
writeFileSync("feather.svg", standalone(feather(shape), "0 0 400 640", "#24304a"));

// 3. A favicon: fewer, thicker barbs so it still reads at 16 pixels. The
// feather is turned to lie across the diagonal, so it fills the square.
const icon = feather({ ...shape, step: 0.035, width: 11, shaftWidth: 24, down: 0 });
writeFileSync("favicon.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 20 560 560" fill="none" stroke="#24304a" stroke-linecap="round">\n` +
  `  <style>@media (prefers-color-scheme: dark) { svg { stroke: #c9d3ea; } }</style>\n` +
  `  <g transform="rotate(22 225 325)">\n` + toSvg(icon, "    ") + "\n  </g>\n</svg>\n");

console.log("wrote index.html, feather.svg, favicon.svg");
