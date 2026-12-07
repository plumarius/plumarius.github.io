// Draws the PNG images that need a browser to make:
//
//   bun scripts/images.mjs
//
// og.png                 1200 x 630, the preview when the link is shared
// apple-touch-icon.png   180 x 180, the icon on an iPhone or iPad home screen
// favicon.ico            32 x 32, for browsers that cannot show favicon.svg
//
// It reads feather.svg, favicon.svg, the gold gradient in index.html and the
// fonts, so run it after `bun scripts/feather.mjs`. Bun installs Playwright on
// the first run; the browser comes from `bunx playwright@1.52.0 install chromium`.
import { chromium } from "playwright@1.52.0";
import { readFileSync, writeFileSync } from "node:fs";

const bg = "#f3f1ec", fg = "#1d2230", muted = "#5f6677", accent = "#a94b23";

// The feather, in the same gold as the page.
const gold = readFileSync("index.html", "utf8").match(/<linearGradient id="gold"[\s\S]*?<\/linearGradient>/)[0];
const feather = readFileSync("feather.svg", "utf8")
  .replace('stroke="#24304a"', 'stroke="url(#gold)"')
  .replace(/(<svg[^>]*>)/, `$1<defs>${gold}</defs>`);

// The fonts go in as data URLs: a page made from a string cannot load files.
const font = (f) => `url(data:font/woff2;base64,${readFileSync(`fonts/${f}`).toString("base64")})`;
const page = (body, w, h) => `<!doctype html><html><head><style>
  @font-face { font-family: "Instrument Serif"; src: ${font("instrument-serif-latin.woff2")}; }
  @font-face { font-family: "Sometype Mono"; src: ${font("sometype-mono-latin.woff2")}; }
  html, body { margin: 0; width: ${w}px; height: ${h}px; background: ${bg}; overflow: hidden; }
</style></head><body>${body}</body></html>`;

const browser = await chromium.launch();
const shot = async (html, w, h, path) => {
  const tab = await browser.newPage({ viewport: { width: w, height: h } });
  await tab.setContent(html);
  await tab.evaluate(() => document.fonts.ready);
  const png = await tab.screenshot({ path, type: "png" });
  await tab.close();
  return png;
};

await shot(page(`
  <div style="display:flex;align-items:center;height:100%;gap:56px;padding:0 90px;box-sizing:border-box">
    <div style="width:330px;height:528px;flex:none">${feather.replace("<svg ", '<svg width="330" height="528" ')}</div>
    <div>
      <div style="font:400 150px/1 'Instrument Serif';color:${fg}">plumarius</div>
      <div style="font:400 26px/1.4 'Sometype Mono';color:${muted};margin-top:22px">
        plu&middot;ma&middot;ri&middot;us <span style="color:${accent}">/</span> latin
        <span style="color:${accent}">/</span> the feather worker</div>
      <div style="font:400 30px/1.45 system-ui, sans-serif;color:${fg};margin-top:34px;max-width:620px">
        Small tools, made with patience.</div>
    </div>
  </div>`, 1200, 630), 1200, 630, "og.png");

// The home screen icon has no transparency: iOS would fill it with black.
// iOS also rounds its corners, so the feather gets a margin there.
const icon = readFileSync("favicon.svg", "utf8");
const square = (n, margin = 0) => page(`<div style="width:${n}px;height:${n}px;padding:${margin}px;box-sizing:border-box">` +
  icon.replace("<svg ", `<svg width="${n - 2 * margin}" height="${n - 2 * margin}" `) + "</div>", n, n);
await shot(square(180, 18), 180, 180, "apple-touch-icon.png");

// favicon.ico: one 32 x 32 PNG inside an ICO header.
const png = await shot(square(32), 32, 32, undefined);
const header = Buffer.alloc(22);
header.writeUInt16LE(0, 0);           // reserved
header.writeUInt16LE(1, 2);           // type: icon
header.writeUInt16LE(1, 4);           // one image
header.writeUInt8(32, 6);             // width
header.writeUInt8(32, 7);             // height
header.writeUInt16LE(1, 10);          // color planes
header.writeUInt16LE(32, 12);         // bits per pixel
header.writeUInt32LE(png.length, 14); // size of the PNG
header.writeUInt32LE(22, 18);         // where the PNG starts
writeFileSync("favicon.ico", Buffer.concat([header, png]));

await browser.close();
console.log("wrote og.png, apple-touch-icon.png, favicon.ico");
