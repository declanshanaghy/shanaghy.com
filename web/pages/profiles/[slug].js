import fs from "fs";
import path from "path";
import { readContent, readContentCss } from "../../lib/read";
import { ContentPage } from "../../lib/ContentPage";

const SLUGS = fs.readdirSync(path.join(process.cwd(), "content", "profiles")).filter((f) => f.endsWith(".html")).map((f) => f.replace(/\.html$/, ""));

export default function Profile({ slug, name, html, css, script }) {
  return (
    <ContentPage
      title={`${name} — a persona of the forge`}
      description={`A persona of the garden — ${name}.`}
      here="/profiles/"
      html={html}
      css={css}
      script={script}
    />
  );
}

export function getStaticPaths() {
  return { paths: SLUGS.map((slug) => ({ params: { slug } })), fallback: false };
}

// a profile that renders from data names it in an empty JSON script tag,
// <script type="application/json" data-src="data/x.json"></script>, and the
// build fills it from web/content/ so the page script reads it without a fetch
function inlineData(html) {
  return html.replace(/<script type="application\/json"([^>]*?) data-src="([^"]+)"([^>]*)><\/script>/g, (_, a, src, b) => {
    const json = JSON.stringify(JSON.parse(readContent(src))).replace(/</g, "\\u003c");
    return `<script type="application/json"${a}${b}>${json}</script>`;
  });
}

export function getStaticProps({ params }) {
  const html = inlineData(readContent(`profiles/${params.slug}.html`));
  const name = (html.match(/<h1 class="profile-name">([\s\S]*?)<\/h1>/) || [null, params.slug])[1]
    .replace(/<[^>]+>/g, "")
    .trim();
  // a profile that needs behaviour of its own ships it as /assets/js/profiles/<slug>.js
  const js = `/assets/js/profiles/${params.slug}.js`;
  const script = fs.existsSync(path.join(process.cwd(), "public", js)) ? js : null;
  return { props: { slug: params.slug, name, html, css: readContentCss(`profiles/${params.slug}.css`), script } };
}
