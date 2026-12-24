import fs from "fs";
import path from "path";
import { readContent, readContentCss } from "../../lib/read";
import { ContentPage } from "../../lib/ContentPage";

const SLUGS = fs.readdirSync(path.join(process.cwd(), "content", "laws"))
  .filter((f) => f.endsWith(".html"))
  .map((f) => f.replace(/\.html$/, ""));

export default function Law({ title, html, css }) {
  return (
    <ContentPage
      title={`${title} — a law of the garden`}
      description={`A law of the Mossy Dekalogue — ${title}.`}
      here="/creed/"
      html={html}
      css={css}
    />
  );
}

export function getStaticPaths() {
  return { paths: SLUGS.map((slug) => ({ params: { slug } })), fallback: false };
}

export function getStaticProps({ params }) {
  const html = readContent(`laws/${params.slug}.html`);
  // a law is titled by its own heading, without its number
  const h1 = html.match(/<h1[^>]*>([^<]*)</);
  if (!h1) throw new Error(`laws/${params.slug}.html has no heading to title it by`);
  const title = h1[1].replace(/^Law \d+ · /, "").replace(/&amp;/g, "&").replace(/&#39;|&#x27;/g, "'").trim();
  return {
    props: {
      slug: params.slug,
      title,
      html,
      css: readContentCss(`laws/${params.slug}.css`),
    },
  };
}