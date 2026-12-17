import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(root, p), "utf8");
const SLUG = "claude-todo";
const MOCKUP = "/assets/projects/claude-todo/mockup.html";

/* ── unit: the stone's body, css, behaviour and the mockup copy ─────── */

test("the body keeps the bog backdrop, the trail and the reels link, and runs no script", () => {
  const html = read(`content/projects/${SLUG}.html`);
  for (const m of ['id="bog-stage"', 'id="bog-scene"', 'id="bog-grainfx"', 'class="bog-vign"', 'class="bog-bloom"']) {
    assert.equal(html.split(m).length - 1, 1, `${m} exactly once`);
  }
  assert.ok(!/<script/.test(html), "a fragment's inline scripts cannot run; the page script carries them");
  assert.match(html, /href="\/videos\/#films-claude-todo">25 reels</, "plays alongside its reels");
  assert.match(html, /href="https:\/\/github\.com\/declanshanaghy\/claude-todo"/, "the trail to the repo");
});

test("the sections run in order and carry the plugin's facts", () => {
  const html = read(`content/projects/${SLUG}.html`);
  const heads = [...html.matchAll(/<h2>([^<]+)<\/h2>/g)].map((m) => m[1]);
  assert.deepEqual(heads, ["What It Is", "Install", "How a Todo Runs", "🔥 Fire", "The Pane", "What Each Chip Does", "The Statuses", "The Build Story", "The Trail"]);
  const cmds = [...(html.match(/<pre class="cmd"><code>([\s\S]*?)<\/code><\/pre>/)?.[1] || "").matchAll(/<span class="ln">(.*?)<\/span>/g)].map((m) => m[1].replace(/<wbr>/g, ""));
  assert.deepEqual(cmds, ["/plugin marketplace add declanshanaghy/claude-todo", "/plugin install todo@claude-todo"], "the two install lines, exact");
  assert.match(html, /one list per git repo/);
  assert.ok(!/per-session/.test(html), "a list belongs to a repo, not a session");
  assert.ok(!/\b(Auto mode|Refine|drafted prompt)/i.test(html), "no features the plugin doesn't have");
  for (const w of ["grill-me", "move on", "finished grilling", "cheapest model", "worktree", "never force-pushed"]) assert.ok(html.toLowerCase().includes(w.toLowerCase()), w);
  for (const s of ["●", "✎", "◇", "▶", "⏸", "■", "✗", "⊘", "✓"]) assert.ok(html.includes(`>${s}</span>`), `status mark ${s}`);
});

test("the live mockup: a titled, lazy frame that loads only on wide screens, with stills for small ones", () => {
  const html = read(`content/projects/${SLUG}.html`);
  const frame = html.match(/<iframe class="demo-frame"[^>]*>/)?.[0] || "";
  assert.match(frame, / title="[^"]+"/);
  assert.match(frame, / loading="lazy"/);
  assert.match(frame, new RegExp(` data-src="${MOCKUP}#m\\d-embed"`), "embed mode, via data-src only");
  assert.ok(!/ src=/.test(frame), "no src until the page script sees a wide screen");
  const stills = [...html.matchAll(/<img src="(\/assets\/projects\/claude-todo\/[^"]+)" alt="([^"]+)"/g)];
  assert.ok(stills.length >= 4, "stills of the pane");
  for (const [, src] of stills) assert.ok(existsSync(path.join(root, "public", src)), `${src} exists`);
  const css = read(`content/projects/${SLUG}.css`);
  assert.match(css, /@media \(max-width:959px\)\{\.demo\{display:none\}\.stills\{display:block\}\}/);
  const js = read(`public/assets/js/projects/${SLUG}.js`);
  assert.match(js, /matchMedia\("\(min-width: 960px\)"\)/, "the same breakpoint as the css");
});

test("the mockup copy embeds without taking the host page's focus or scroll, and carries no private names", () => {
  const m = read(`public${MOCKUP}`);
  assert.match(m, /const canFocus = \(\) => !EMBED \|\| document\.hasFocus\(\);/);
  assert.ok(!/scrollIntoView/.test(m), "scrolls only its own boxes");
  assert.ok(!/\.focus\(\)/.test(m), "every focus call passes preventScroll");
  assert.match(m, /\.embed \.hint,\.embed \.keys\{display:none\}/, "embed shows only the terminal");
  assert.ok(!/cork|shanaghy|\/Users\//i.test(m), "no private hosts, names or paths");
});

/* ── integration: the BUILT page ─────────────────────────────────────── */

function built() {
  const p = path.join(root, "out", "projects", SLUG, "index.html");
  return existsSync(p) ? readFileSync(p, "utf8") : null;
}

test("built claude-todo page carries the showcase and its script", { skip: !built() && "run npm run build first" }, () => {
  const html = built();
  assert.ok(html.includes(`src="/assets/js/projects/${SLUG}.js"`), "the page script is mounted");
  assert.ok(html.includes(`data-src="${MOCKUP}#m3-embed"`), "the frame survives the build");
  assert.ok(existsSync(path.join(root, "out", MOCKUP)), "the mockup is exported");
});
