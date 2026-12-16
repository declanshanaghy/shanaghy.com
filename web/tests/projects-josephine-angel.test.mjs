import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(root, p), "utf8");
const SLUG = "josephine-angel";

/* ── unit: the stone's body, css and behaviour ──────────────────────── */

test("the body carries the bog backdrop and no script of its own", () => {
  const html = read(`content/projects/${SLUG}.html`);
  for (const m of ['id="bog-stage"', 'id="bog-scene"', 'id="bog-grainfx"', 'class="bog-vign"', 'class="bog-bloom"']) {
    assert.equal(html.split(m).length - 1, 1, `${m} exactly once`);
  }
  assert.ok(!/<script/.test(html), "inline scripts cannot run in a fragment; the page script carries them");
  assert.ok(!/data:[a-z]+\/[a-z+-]+;base64/.test(html), "no embedded blobs: every asset is a file");
});

test("every stage tab has its panel and every asset it names exists", () => {
  const html = read(`content/projects/${SLUG}.html`);
  const stages = [...html.matchAll(/role="tab"[^>]*data-stage="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(stages, ["preview-2d", "preview-mesh", "preview-inscriptions", "preview-hollow", "final", "packaging"]);
  for (const s of stages) assert.ok(html.includes(`id="panel-${s}"`), `panel-${s}`);
  const refs = new Set([...html.matchAll(/(?:src|environment-image)="(\/assets\/[^"]+)"/g)].map((m) => m[1]));
  assert.ok(refs.size >= 90, `the review's images and meshes are all referenced (${refs.size})`);
  for (const r of refs) assert.ok(existsSync(path.join(root, "public", r)), `${r} exists`);
});

test("the css pastes the canonical backdrop and lifts the page above the stage", () => {
  const page = read(`content/projects/${SLUG}.css`);
  assert.ok(page.includes(read("styles/bog-backdrop.paste.css").trim()), "canonical paste verbatim");
  assert.match(page, /main\.page\{position:relative;z-index:1\}/);
  assert.match(page, /\.ja figure:nth-child\(10n\+1\)|\.ja \.grid>figure:nth-child\(10n\+1\)/, "figures cycle the moss caps");
});

test("the page script wires tabs, viewers and the sticky offset", () => {
  const js = read(`public/assets/js/projects/${SLUG}.js`);
  assert.match(js, /model-viewer@3\.5\.0/, "pinned model-viewer");
  assert.match(js, /--ja-stick/, "sticky offset under the site bar");
  assert.match(js, /role=tablist/, "keyboard tab navigation");
  assert.match(js, /ja-bot[\s\S]*Pipeline stages, repeated/, "the pipeline is repeated under the panels");
});

test("the gallery of the angels and their boxes sits on the header stone under the video and opens full size", () => {
  const html = read(`content/projects/${SLUG}.html`), js = read(`public/assets/js/projects/${SLUG}.js`);
  const head = html.slice(html.indexOf('<header class="page-head">'), html.indexOf("</header>"));
  assert.equal(head.split('class="gal-track"').length - 1, 1, "one gallery on the header stone");
  assert.match(html.slice(html.indexOf('<header class="page-head">'), html.indexOf("</header>")), /class="song-video"[\s\S]*class="gal-track"/, "on the header stone, under the video row");
  const links = [...head.matchAll(/class="gal-open" href="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  assert.equal(links.length, 56, "thirty-two photos, seventeen design pictures, the four animations and the three clips");
  for (const l of links) assert.ok(existsSync(path.join(root, "public", l)), `${l} exists`);
  assert.match(html, /class="gal-prev"[\s\S]*class="gal-next"/, "previous and next under the row");
  assert.match(js, /showModal/, "a photo opens in a dialog");
  assert.match(js, /gal-bprev[\s\S]*gal-bnext/, "previous and next when open");
  assert.match(js, /ArrowLeft[\s\S]*ArrowRight/, "arrow keys when open");
});

test("more than four pictures are always a gallery, and the packaging panel has its four", () => {
  const html = read(`content/projects/${SLUG}.html`), js = read(`public/assets/js/projects/${SLUG}.js`);
  const panel = html.slice(html.indexOf('id="panel-packaging"'));
  for (const g of html.matchAll(/<div class="grid[^"]*">([\s\S]*?)<\/div>/g)) assert.ok(g[1].split("<figure").length - 1 <= 4, "a plain grid holds four pictures at most");
  assert.equal(panel.split('class="gal-track"').length - 1, 4, "the box's pictures, the other caps, the print plates and the first ideas");
  assert.equal(panel.split("<model-viewer").length - 1, 2, "the see-through and the solid box, side by side");
  assert.match(panel, /id="packaging-plating"[\s\S]*href="\/projects\/electroplater\/"[\s\S]*id="packaging-printing"/, "how the box is made for plating, with the way to the electroplater, and how it prints");
  assert.equal(panel.split("packaging-plate-x1c-").length - 1, 8, "four sliced plate previews for the X1C in how it prints");
  assert.equal(panel.split("packaging-plate-a1-mini-").length - 1, 10, "and five for the A1 mini");
  const plates = panel.slice(panel.indexOf('id="packaging-plates"'), panel.indexOf("</section>", panel.indexOf('id="packaging-plates"')));
  assert.equal(plates.split("<figure>").length - 1, 10, "the plates wall holds the angel and the nine plates");
  assert.match(plates, /X1C · plate 2<\/span>Copper top and weight basket[\s\S]*A1 mini · plate 3<\/span>Copper top[\s\S]*A1 mini · plate 5<\/span>Labels/, "captioned as the projects name their plates");
  assert.match(plates, /<details class="fold"><summary>Plates: time and filament, as sliced<\/summary>[\s\S]*5 h 11 m[\s\S]*1 h 21 m/, "each plate's time and filament fold away under the wall");
  assert.match(panel, /id="packaging-plates"[\s\S]*?gal-track[^>]*>\s*<figure><a class="gal-open" href="[^"]*packaging-angel-resin\.jpg"/, "the angel in her resin print orientation leads the plates");
  assert.equal(html.split("https://makerworld.com/en/models/3816438-josephine-angel-memorial-angel-lantern-box").length - 1, 2, "the print files on MakerWorld, linked from how it prints and from the trail");
  assert.match(js, /querySelectorAll\("\.ja \.gal"\)/, "every gallery is wired");
  const panels = html.slice(html.indexOf('id="panel-preview-2d"'), html.indexOf('id="panel-packaging"'));
  for (const tb of panels.matchAll(/<table/g)) assert.equal(panels.slice(0, tb.index).split("<details").length, panels.slice(0, tb.index).split("</details>").length + 1, "every spec table sits in a fold");
});

test("the packaging panel describes the box as it prints: one bottom, two tops, and ends on the build time", () => {
  const html = read(`content/projects/${SLUG}.html`), css = read(`content/projects/${SLUG}.css`);
  const panel = html.slice(html.indexOf('id="panel-packaging"'), html.indexOf("</main>"));
  assert.match(panel, /One bottom, two tops:[\s\S]*0\.075 mm a side smaller[\s\S]*0\.2 mm a side larger/, "the plastic top wedges on, the copper top has room for copper");
  assert.match(panel, /<code>v40<\/code>[\s\S]*<code>pv40<\/code>[\s\S]*<code>ev40<\/code>/, "the three parts' marks");
  assert.ok(!/0\.4 mm narrower than the top|a mark for the front|clip window/.test(panel), "nothing of a single-top box is left");
  assert.match(panel, /5% gyroid[\s\S]*100% rectilinear[\s\S]*slim tree[\s\S]*No prime tower/, "how the projects are sliced");
  const sections = [...panel.matchAll(/<section id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(sections.at(-1), "packaging-time", "the build time is the panel's last section");
  const time = panel.slice(panel.indexOf('id="packaging-time"'));
  assert.match(time, /<h2>Build time<\/h2>\s*<details class="fold"><summary>[^<]+<\/summary>\s*<table>/, "its table folds away, closed, like the other specs");
  assert.ok(!/<details[^>]*\sopen/.test(time), "closed until opened");
  for (const n of ["24.9 h", "35.5 h", "86.0 h", "72.3 h", "29.3 h", "6 h 21 m"]) assert.ok(time.includes(n), `${n} is in the build time table`);
  assert.match(time, /session logs[\s\S]*usage counters[\s\S]*Bench time[\s\S]*not counted/, "where the hours come from, and what they leave out");
  assert.match(css, /\.ja \.gal\.pk-plates \.gal-track\{[^}]*grid-template-columns:repeat\(5,/, "the plates wall is five tiles across, two down");
});

test("the angel's tabs carry the final build's numbers", () => {
  const html = read(`content/projects/${SLUG}.html`);
  const report = html.slice(html.indexOf('<section id="report">'), html.indexOf('id="panel-packaging"'));
  assert.match(report, /Triangles<\/th><td class="num">780,000/, "the final mesh's triangles");
  assert.equal(report.split("<details class=\"fold\">").length - 1, 4, "summary, checks, walls and outputs");
  const hollow = html.slice(html.indexOf('id="panel-preview-hollow"'), html.indexOf('id="panel-final"'));
  assert.match(hollow, /<th>Vents<\/th><td class="num">none/, "the final shell has no vents");
  assert.ok(!/hollow-vents-/.test(html), "and no pictures of any");
});

test("the song is its video, on the header stone under the title and subtitle, with the player's own controls", () => {
  const html = read(`content/projects/${SLUG}.html`), js = read(`public/assets/js/projects/${SLUG}.js`), css = read(`content/projects/${SLUG}.css`);
  assert.equal(html.split('class="song-video"').length - 1, 1, "one song");
  assert.ok(!/<audio/.test(html), "the video carries the sound; no audio file is served");
  assert.ok(!/song-play|song-seek|song-mute/.test(html + js), "no second set of controls");
  assert.match(js, /"Space"[\s\S]*pauseVideo[\s\S]*playVideo/, "the space bar pauses and resumes it");
  assert.match(html, /youtube-nocookie\.com\/embed\/[\w-]{11}\?enablejsapi=1/, "the video is embedded and scriptable");
  assert.ok(!/controls=0/.test(html), "the player keeps its controls");
  const head = html.slice(html.indexOf('<header class="page-head">'), html.indexOf("</header>"));
  assert.match(head, /<h1>Josephine Angel<\/h1>[\s\S]*class="ph-grove"[\s\S]*class="song-line"[\s\S]*class="song-video"/, "on the stone under the title and subtitle, the sung line under the subtitle");
  assert.match(head, /class="song-video"[\s\S]*<video class="song-flicker"[^>]*copper-unboxing\.mp4[^>]*autoplay muted playsinline[^>]*data-then="[^"]*printed-flicker\.mp4"/, "the unboxing plays silently, once, to the video's right");
  assert.match(js, /addEventListener\("ended"[\s\S]*dataset\.then[\s\S]*loop = true/, "then the lit angel flickers in its place until the page is reloaded");
  assert.ok(!/position:fixed/.test(css.slice(css.indexOf("/* the song"))), "in the page's flow, not pinned");
  assert.match(js, /unMute[\s\S]*playVideo/, "starts on load with sound where allowed");
  assert.match(html, /Tap to enable sound/, "and silent, saying so, where sound is held back");
});

test("the stone is registered: route, card and sitemap", () => {
  assert.ok(JSON.parse(read("content/routes.json")).projects.includes(SLUG));
  assert.ok(read("content/projects.html").includes(`href="/projects/${SLUG}/"`));
  assert.ok(read("public/sitemap.xml").includes(`/projects/${SLUG}/`));
});

/* ── integration: the BUILT page ─────────────────────────────────────── */

const builtPath = path.join(root, "out", "projects", SLUG, "index.html");
test("built page mounts the backdrop and its own script once", { skip: !existsSync(builtPath) && "run npm run build first" }, () => {
  const html = readFileSync(builtPath, "utf8");
  assert.equal(html.split('src="/assets/js/bog-scene.js"').length - 1, 1);
  assert.equal(html.split(`src="/assets/js/projects/${SLUG}.js"`).length - 1, 1);
  assert.ok(html.includes("Josephine Angel"));
  assert.ok(html.includes("Final Mesh Rendering"));
});
