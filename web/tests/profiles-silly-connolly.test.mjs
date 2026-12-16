import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(root, p), "utf8");
const SLUG = "silly-connolly";
const HREF = `/profiles/${SLUG}/`;

/* ── unit: the hearth's teller, his page and his places ─────────────── */

test("his page carries the backdrop, his name, his icon and no script", () => {
  const html = read(`content/profiles/${SLUG}.html`);
  for (const m of ['id="bog-stage"', 'id="bog-scene"', 'id="bog-grainfx"', 'class="bog-vign"', 'class="bog-bloom"']) {
    assert.equal(html.split(m).length - 1, 1, `${m} exactly once`);
  }
  assert.ok(!/<script/.test(html), "the page adds no script of its own");
  assert.match(html, /<h1 class="profile-name">Silly Connolly<\/h1>/);
  assert.ok(html.includes(`src="/assets/icons/${SLUG}.webp"`));
  assert.ok(html.includes("inspired by the comedian Billy Connolly"), "the homage is named as one");
  for (const kin of ["home-assistant-lan", "hal-9005"]) {
    assert.ok(html.includes(`href="/profiles/${kin}/"`), `kin pill to ${kin}`);
  }
});

test("his css pastes the backdrop and wires the filename-hash moss cap", () => {
  const page = read(`content/profiles/${SLUG}.css`);
  assert.ok(page.includes(read("styles/bog-backdrop.paste.css").trim()), "canonical paste verbatim");
  assert.match(page, /main\.profile\{position:relative;z-index:1\}/);
  const cap = [...Buffer.from(`${SLUG}.css`)].reduce((a, b) => a + b, 0) % 10 + 1;
  assert.ok(page.includes(`.slab{--cap:var(--mosscap${cap})`), `the slab takes the hash cap ${cap}`);
});

test("both icons exist: the plate and the garden's cutout", () => {
  for (const p of [`public/assets/icons/${SLUG}.webp`, `public/assets/icons/overlay/${SLUG}.webp`]) {
    assert.ok(existsSync(path.join(root, p)), `${p} exists`);
  }
});

test("he is registered: route, hub, sitemap, the hearth and his kin's pages", () => {
  assert.ok(JSON.parse(read("content/routes.json")).profiles.includes(SLUG));
  assert.ok(read("content/profiles.html").includes(`href="${HREF}"`));
  assert.ok(read("public/sitemap.xml").includes(HREF));
  const index = read("content/index.html");
  const hearth = index.slice(index.indexOf('id="hearth"'), index.indexOf('id="wider-wall"'));
  assert.ok(hearth.includes(`href="${HREF}"`), "a card in the hearth");
  const cHearth = index.slice(index.indexOf('id="c-hearth"'), index.indexOf('id="c-wider-wall"'));
  assert.ok(cHearth.includes(`href="${HREF}"`), "a card in the compact hearth");
  for (const kin of ["home-assistant-lan", "hal-9005"]) {
    assert.ok(read(`content/profiles/${kin}.html`).includes(`href="${HREF}"`), `${kin} names him back`);
  }
});

test("he sits in the living garden, with his kin, on both layers", () => {
  const g = JSON.parse(read("content/garden.json"));
  const me = g.entities.find((e) => e.href === HREF);
  assert.ok(me, "a soul in garden.json");
  assert.deepEqual(me.kin, ["home-assistant-lan", "hal-9005"]);
  for (const e of g.entities) {
    if (e === me) continue;
    const d = Math.hypot(e.x - me.x, e.y - me.y);
    assert.ok(d > (e.size + me.size) / 2 + 8, `clear of ${e.name} (${d.toFixed(0)})`);
  }
  const index = read("content/index.html");
  const scene = index.slice(index.indexOf("<!-- garden-scene:start"), index.indexOf("<!-- garden-scene:end -->"));
  assert.ok(scene.includes(`<a href="${HREF}" class="g-ent" data-pop="1" data-name="Silly Connolly"`));
  for (const m of [`class="c-ent" data-s="${SLUG}"`, `class="c-hitbtn" type="button" data-s="${SLUG}"`, `class="c-chip" type="button" data-s="${SLUG}"`]) {
    assert.equal(index.split(m).length - 1, 1, `${m} exactly once`);
  }
  assert.equal(index.split('class="c-hitbtn').length - 1, g.entities.length, "a hit target per soul");
  assert.ok(index.includes(`<span class="c-rh-count">${g.entities.length} souls</span>`), "the roll counts every soul");
  assert.ok(read("pages/index.js").includes(`"${SLUG}":{"n":"Silly Connolly"`), "the compact registry knows him");
});

/* ── integration: the BUILT pages ────────────────────────────────────── */

const builtPage = path.join(root, "out", "profiles", SLUG, "index.html");
const builtIndex = path.join(root, "out", "index.html");
test("built pages carry him", { skip: !(existsSync(builtPage) && existsSync(builtIndex)) && "run npm run build first" }, () => {
  const page = readFileSync(builtPage, "utf8");
  assert.ok(page.includes("Silly Connolly"));
  assert.ok(page.includes(`/assets/icons/${SLUG}.webp`));
  assert.equal(page.split('src="/assets/js/bog-scene.js"').length - 1, 1);
  const index = readFileSync(builtIndex, "utf8");
  assert.ok(index.includes(`href="${HREF}" class="g-ent"`), "the garden links his page");
  assert.ok(index.includes(`/assets/icons/overlay/${SLUG}.webp`));
});
