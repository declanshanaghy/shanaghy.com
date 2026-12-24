import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const built = (p) => readFileSync(path.join(root, "out", p, "index.html"), "utf8");
const meta = (html, key) => (html.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`)) || [])[1];

test("a shared link carries the page's own title, description and address", () => {
  for (const [p, url] of [["", "https://www.shanaghy.com/"], ["projects", "https://www.shanaghy.com/projects/"], ["projects/gwent", "https://www.shanaghy.com/projects/gwent/"]]) {
    const html = built(p);
    const title = html.match(/<title[^>]*>([^<]*)</)[1], desc = meta(html, "description");
    assert.ok(title && desc, `${p}: a title and a description`);
    assert.equal(meta(html, "og:title"), title);
    assert.equal(meta(html, "twitter:title"), title);
    assert.equal(meta(html, "og:description"), desc);
    assert.equal(meta(html, "og:url"), url);
    assert.equal(meta(html, "og:type"), "website");
    assert.equal(meta(html, "twitter:card"), "summary_large_image");
    const img = meta(html, "og:image");
    assert.equal(meta(html, "twitter:image"), img);
    assert.ok(img.startsWith("https://www.shanaghy.com/") && existsSync(path.join(root, "public", img.replace("https://www.shanaghy.com/", ""))), "the shared picture exists");
  }
});
