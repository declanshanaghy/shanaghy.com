import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(root, p), "utf8");
const SLUG = "josephine-hand-feet";
const DONE = ["scan", "survey", "hand", "feet", "clean", "print-prep", "stand"];
const NOT_YET = ["printing", "mounting"];
const panelOf = (html, s) => {
  const from = html.indexOf(`id="panel-${s}"`), next = html.indexOf('<div class="panel"', from);
  return html.slice(from, next < 0 ? html.indexOf("</main>") : next);
};

/* ── unit: the stone's body, css and behaviour ──────────────────────── */

test("the body carries the bog backdrop and no script of its own", () => {
  const html = read(`content/projects/${SLUG}.html`);
  for (const m of ['id="bog-stage"', 'id="bog-scene"', 'id="bog-grainfx"', 'class="bog-vign"', 'class="bog-bloom"']) {
    assert.equal(html.split(m).length - 1, 1, `${m} exactly once`);
  }
  assert.ok(!/<script/.test(html), "inline scripts cannot run in a fragment; the page script carries them");
  assert.ok(!/data:[a-z]+\/[a-z+-]+;base64/.test(html), "no embedded blobs: every asset is a file");
});

test("every stage tab has its panel and every picture it names exists and is light", () => {
  const html = read(`content/projects/${SLUG}.html`);
  const stages = [...html.matchAll(/role="tab"[^>]*data-stage="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(stages, [...DONE, ...NOT_YET]);
  for (const s of stages) assert.equal(html.split(`id="panel-${s}"`).length - 1, 1, `panel-${s}`);
  const refs = new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]));
  assert.ok(refs.size >= 90, `the walk-through's pictures are all referenced (${refs.size})`);
  let bytes = 0;
  for (const r of refs) {
    assert.match(r, new RegExp(`^/assets/projects/${SLUG}/[a-z0-9-]+\\.(jpg|glb)$`), `${r} is one of the stone's own pictures or models`);
    assert.ok(existsSync(path.join(root, "public", r)), `${r} exists`);
    const size = statSync(path.join(root, "public", r)).size;
    if (r.endsWith(".glb")) { assert.ok(size < 3 * 1024 * 1024, `${r} is under 3 MB`); continue; }
    assert.ok(size < 150 * 1024, `${r} is under 150 KB`);
    bytes += size;
  }
  assert.ok(bytes < 6 * 1024 * 1024, `the whole page's pictures stay under 6 MB (${bytes})`);
  for (const im of html.matchAll(/<img [^>]*>/g)) assert.match(im[0], /alt="[^"]+" width="\d+" height="\d+" loading="lazy"/, "every picture has its alt text and its size");
});

test("the css pastes the canonical backdrop and lifts the page above the stage", () => {
  const page = read(`content/projects/${SLUG}.css`);
  assert.ok(page.includes(read("styles/bog-backdrop.paste.css").trim()), "canonical paste verbatim");
  assert.match(page, /main\.page\{position:relative;z-index:1\}/);
  assert.match(page, /\.ja \.grid>figure:nth-child\(10n\+1\)/, "figures cycle the moss caps");
  assert.ok(!/song|pk-plates/.test(page), "nothing of the angel's song or plates is carried over");
  assert.match(page, /\.ja model-viewer\{/, "the interactive meshes are framed as the angel's are");
});

test("the page script wires tabs, galleries and the sticky offset", () => {
  const js = read(`public/assets/js/projects/${SLUG}.js`);
  assert.match(js, /--ja-stick/, "sticky offset under the site bar");
  assert.match(js, /role=tablist/, "keyboard tab navigation");
  assert.match(js, /ja-bot[\s\S]*Stages, repeated/, "the stages are repeated under the panels");
  assert.match(js, /querySelectorAll\("\.ja \.gal"\)/, "every gallery is wired");
  assert.match(js, /showModal/, "a picture opens in a dialog");
  assert.match(js, /gal-bprev[\s\S]*gal-bnext/, "previous and next when open");
  assert.match(js, /ArrowLeft[\s\S]*ArrowRight/, "arrow keys when open");
  assert.match(js, /classList\.contains\("todo"\)/, "a stage not reached yet keeps its dashed tab in the repeated row");
  assert.ok(!/youtube/.test(js), "no player");
  assert.match(js, /model-viewer@3\.5\.0/, "pinned model-viewer");
});

test("the renders sit on the header stone under the name and open full size", () => {
  const html = read(`content/projects/${SLUG}.html`);
  const head = html.slice(html.indexOf('<header class="page-head">'), html.indexOf("</header>"));
  assert.match(head, /<h1>Josephine's Hand and Feet<\/h1>[\s\S]*class="ph-grove"[\s\S]*class="gal-track"/, "on the stone under the title and subtitle");
  assert.equal(head.split('class="gal-track"').length - 1, 1, "one gallery on the header stone");
  const links = [...head.matchAll(/class="gal-open" href="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  assert.equal(links.length, 10, "two renders of the plated stand, four of the clean meshes and four of the print builds");
  assert.match(links[0], /plated-front\.jpg$/, "the finished look leads");
  assert.match(head, /class="gal-prev"[\s\S]*class="gal-next"/, "previous and next under the row");
});

test("more than four pictures are always a gallery, and before and after come in whole pairs", () => {
  const html = read(`content/projects/${SLUG}.html`), css = read(`content/projects/${SLUG}.css`);
  for (const g of html.matchAll(/<div class="grid[^"]*">([\s\S]*?)<\/div>/g)) assert.ok(g[1].split("<figure").length - 1 <= 4, "a plain grid holds four pictures at most");
  const sets = [...html.matchAll(/class="gal gal-whole hf-pairs"[\s\S]*?<div class="gal-nav">/g)].map((m) => m[0]);
  assert.equal(sets.length, 6, "two sets of pairs for the hand, four for the feet");
  let pairs = 0;
  for (const s of sets) {
    const kicks = [...s.matchAll(/<span class="gal-kick">([^<]+)<\/span>/g)].map((m) => m[1]);
    const files = [...s.matchAll(/href="[^"]*\/([a-z0-9-]+)-(before|after)\.jpg"/g)];
    assert.equal(kicks.length % 2, 0, "an even row");
    kicks.forEach((k, i) => assert.equal(k, i % 2 ? "After" : "Before", "before, then after"));
    files.forEach((f, i) => { assert.equal(f[2], i % 2 ? "after" : "before"); if (i % 2) assert.equal(f[1], files[i - 1][1], "the same view, before and after"); });
    pairs += kicks.length / 2;
  }
  assert.equal(pairs, 35, "fifteen pairs for the hand and twenty for the feet");
  assert.match(css, /\.ja \.gal\.hf-pairs \.gal-track\{--n:4\}/, "two pairs to a page");
  assert.match(css, /@media \(max-width:900px\)\{[^}]*\.ja \.gal\.hf-pairs \.gal-track\{--n:2\}/, "one pair to a page on a narrow screen");
  for (const tb of html.matchAll(/<table/g)) assert.equal(html.slice(0, tb.index).split("<details").length, html.slice(0, tb.index).split("</details>").length + 1, "every table sits in a fold");
});

test("the clean stage shows each whole view as scanned beside the same view repaired", () => {
  const html = read(`content/projects/${SLUG}.html`);
  const set = panelOf(html, "clean").match(/class="gal gal-whole hf-pairs hf-scan"[\s\S]*?<div class="gal-nav">/);
  assert.ok(set, "the scan pairs are in the clean stage");
  const kicks = [...set[0].matchAll(/<span class="gal-kick">([^<]+)<\/span>/g)].map((m) => m[1]);
  const files = [...set[0].matchAll(/href="[^"]*\/(whole-[a-z-]+)-(scan|fixed)\.jpg"/g)];
  assert.equal(kicks.length, 16, "four views of the hand and four of the feet");
  assert.equal(files.length, 16);
  kicks.forEach((k, i) => assert.equal(k, i % 2 ? "Repaired" : "Scan"));
  files.forEach((f, i) => {
    assert.equal(f[2], i % 2 ? "fixed" : "scan");
    if (i % 2) assert.equal(f[1], files[i - 1][1], "the same view, scanned and repaired");
    assert.ok(existsSync(path.join(root, "public/assets/projects", SLUG, `${f[1]}-${f[2]}.jpg`)), `${f[0]} exists`);
  });
  const scan = panelOf(html, "scan");
  for (const n of ["The raw scans", "1,045,135", "3,555,556", "2.5 GB", "2.9 GB"]) assert.ok(scan.includes(n), `scan: ${n}`);
});

test("the done stages carry the repairs' own numbers", () => {
  const html = read(`content/projects/${SLUG}.html`);
  const has = (s, list) => { const p = panelOf(html, s); for (const n of list) assert.ok(p.includes(n), `${s}: ${n}`); };
  has("scan", ["Creality Pika", "CrealityScan", "45.5 × 60.6 × 49.1 mm", "86.0 × 59.4 × 89.7 mm", "1,433,046", "4,027,968", "checksum manifest"]);
  has("survey", ["Decided one at a time", "Fourteen entries on the hand, sixteen on the feet", "survey-hand-palm.jpg", "survey-feet-tops.jpg"]);
  has("hand", ["0.66, 0.78 and 0.71 mm", "1.7 to 1.9 mm", "4.3 mm³", "No nail was invented", "Left as cast"]);
  has("feet", ["Thirty-six removed", "0.9 to 4.8 mm", "34.5 mm", "invented surface", "Nine are the scan's, bit for bit", "added, not scanned"]);
  has("clean", ["Authenticity before cleanliness", "646,549", "711,102", "3,610,548", "1,422,200", "3,934,524", "a second, independent way"]);
  has("print-prep", ["Elegoo Mars 5 Ultra", "3 mm wall", "3.10 mm", "0.12 mm", "66 tips", "274 tips", "0.6 mm thick", "never a solid plate", "11 of 11", "12 of 12"]);
  const viewers = [...html.matchAll(/<model-viewer id="([^"]+)" src="\/assets\/projects\/josephine-hand-feet\/([a-z-]+\.glb)"[^>]*camera-controls[^>]*alt="[^"]+">/g)].map((m) => `${m[1]}:${m[2]}`);
  assert.deepEqual(viewers, ["mv-hand:hand.glb", "mv-feet:feet.glb", "mv-stand:stand-plated.glb"], "three meshes to turn: the hand, the feet and the plated stand");
  assert.ok(panelOf(html, "clean").includes('id="mv-hand"') && panelOf(html, "stand").includes('id="mv-stand"'), "each in its own stage");
  has("stand", ["plated in gold and the stand in nickel", "Renders, not prints", "plated-front.jpg", "plated-back.jpg"]);
  has("stand", ["147.7 × 121.2 × 46.5 mm", "65.8 mm", "2.05 mm", "about 21°", "0.3 mm larger", "Bambu Lab X1C", "2 mm wall", "seven", "314 tips", "One check still fails", "10 of 11"]);
  assert.ok(!/\bbox\b|\bcase\b/i.test(html.replace(/<[^>]+>/g, "")), "the stand is the whole display: no box and no case");
  assert.equal(panelOf(html, "survey").split("survey-").length - 1 >= 9, true, "nine marked-up views");
  assert.equal(panelOf(html, "survey").split('class="hf-tag').length - 1, 6, "the survey's six colours are named");
});

test("the stages not reached yet say so and show nothing invented", () => {
  const html = read(`content/projects/${SLUG}.html`), css = read(`content/projects/${SLUG}.css`);
  for (const s of NOT_YET) {
    const tab = html.match(new RegExp(`<button[^>]*id="tab-${s}"[^>]*>[\\s\\S]*?</button>`))[0];
    assert.match(tab, /class="tab todo"/, `${s}: a dashed tab`);
    assert.match(tab, /aria-disabled="false"[\s\S]*not yet/, `${s}: it opens, and says not yet`);
    const p = panelOf(html, s);
    assert.equal(p.split('class="empty hf-not-yet"').length - 1, 1, `${s}: one plain card`);
    assert.match(p, /<b>Not yet\.<\/b>/, `${s}: marked not yet`);
    assert.ok(!/<img|<table|<figure/.test(p), `${s}: no picture or table`);
    assert.ok(!/\d/.test(p.slice(p.indexOf("<p ")).replace(/<[^>]+>/g, "")), `${s}: no number`);
  }
  for (const s of DONE) assert.match(html, new RegExp(`class="tab done" id="tab-${s}"`), `${s} is done`);
  assert.match(css, /\.ja \.tab\.todo\{cursor:pointer\}/, "a tab not reached yet can still be opened");
});

test("a public page: nothing of the private workspace, no address, no photo of a person", () => {
  const all = read(`content/projects/${SLUG}.html`) + read(`public/assets/js/projects/${SLUG}.js`) + read("content/projects.html");
  for (const bad of [/3d-solid-designs/, /Kearney/i, /Josephine(Hand|Feet)-0\d/, /\.stl\b/i, /\.py\b/, /\.sha256/, /build\/(renders|fixes)/, /scans-(push|pull|verify)/, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i]) {
    assert.ok(!bad.test(all), `${bad} is not on the page`);
  }
  const html = read(`content/projects/${SLUG}.html`);
  assert.ok(!/photo/i.test(html), "renders of the meshes only");
  assert.ok(!/href="https?:/.test(html), "no link leaves the garden");
});

test("the stone is registered: route, grove card, banner stone and sitemap", () => {
  assert.ok(JSON.parse(read("content/routes.json")).projects.includes(SLUG));
  const projects = read("content/projects.html");
  assert.equal(projects.split(`href="/projects/${SLUG}/"`).length - 1, 4, "linked from its banner stone and from its seat in the craft grove");
  const wall = projects.slice(projects.indexOf('<section class="showcase"'), projects.indexOf("</section>", projects.indexOf('<section class="showcase"')));
  const stones = [...wall.matchAll(/class="stone showcase-plaque" data-repo="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(stones.length, 4, "the front wall keeps four");
  assert.equal(stones[0], SLUG, "the newest leads");
  assert.match(wall, /<span class="pla-count">4 · newest<\/span>/, "and its count still reads four");
  for (const f of wall.matchAll(/<img [^>]*src="(\/assets\/[^"]+)"/g)) assert.ok(existsSync(path.join(root, "public", f[1])), `${f[1]} exists`);
  const grove = projects.slice(projects.indexOf('id="grove-print"'), projects.indexOf('id="grove-hardware"'));
  assert.equal(grove.split('<article class="stone').length - 1, 5, "five stones in the craft grove");
  assert.match(grove, /<span class="pl-count">5 stones<\/span>/);
  assert.match(projects, /Craft<\/span><span class="rt-count">×5/);
  assert.match(read(`content/projects/${SLUG}.html`), /class="rtab here" href="\/#grove-print"[\s\S]*?Craft<\/span><span class="rt-count">×5/, "the stone's own runestrip marks the craft grove");
  assert.ok(read("public/sitemap.xml").includes(`/projects/${SLUG}/`));
});

/* ── integration: the BUILT page ─────────────────────────────────────── */

const builtPath = path.join(root, "out", "projects", SLUG, "index.html");
test("built page mounts the backdrop and its own script once", { skip: !existsSync(builtPath) && "run npm run build first" }, () => {
  const html = readFileSync(builtPath, "utf8");
  assert.equal(html.split('src="/assets/js/bog-scene.js"').length - 1, 1);
  assert.equal(html.split(`src="/assets/js/projects/${SLUG}.js"`).length - 1, 1);
  assert.ok(html.includes("Hand and Feet"));
  assert.ok(html.includes("Authenticity before cleanliness"));
  assert.ok(html.includes("Not yet."));
});
