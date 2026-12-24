import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const slugs = (dir) => readdirSync(path.join(root, "content", dir)).filter((f) => f.endsWith(".html")).map((f) => f.replace(/\.html$/, ""));
const built = (p) => readFileSync(path.join(root, "out", p, "index.html"), "utf8").match(/<title[^>]*>([^<]*)</)[1].replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&");
const words = (t) => t.trim().split(/\s+/).length;

test("every stone has a proper title of five words at most", () => {
  const titles = JSON.parse(readFileSync(path.join(root, "content/data/project-titles.json"), "utf8"));
  const all = slugs("projects");
  assert.deepEqual(Object.keys(titles).sort(), [...all].sort(), "one title for each stone, and no others");
  for (const s of all) {
    const t = titles[s];
    assert.ok(words(t) <= 5, `${s}: "${t}" is over five words`);
    assert.ok(!/[-_]/.test(t.replace(/Re-Goatmower|Power-Up/, "")), `${s}: "${t}" reads as a repo name`);
    assert.equal(built(`projects/${s}`), `${t} — the stones`, `${s}: the built page's title`);
  }
});

test("every law is titled by its heading, in five words at most", () => {
  for (const s of slugs("laws")) {
    const t = built(`laws/${s}`), name = t.replace(/ — a law of the garden$/, "");
    assert.notEqual(name, t, `${s}: the title ends with the garden's mark`);
    assert.notEqual(name, s, `${s}: the title is not the file's name`);
    assert.ok(!/^Law \d/.test(name) && words(name) <= 5, `${s}: "${name}"`);
  }
});
