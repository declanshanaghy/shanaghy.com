import fs from "fs";
import path from "path";
import { readContent, readContentCss } from "../../lib/read";
import { ContentPage } from "../../lib/ContentPage";

const SLUGS = fs.readdirSync(path.join(process.cwd(), "content", "projects")).filter((f) => f.endsWith(".html")).map((f) => f.replace(/\.html$/, ""));

// every stone has a proper title of five words at most, kept apart from its repo name
const TITLES = JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", "data", "project-titles.json"), "utf8"));

export default function Project({ title, html, css, script }) {
  return (
    <ContentPage
      title={`${title} — the stones`}
      description={`A stone of the garden — ${title}.`}
      here="/projects/"
      html={html}
      css={css}
      script={script}
    />
  );
}

export function getStaticPaths() {
  return { paths: SLUGS.map((slug) => ({ params: { slug } })), fallback: false };
}

export function getStaticProps({ params }) {
  // a stone that needs behaviour of its own ships it as /assets/js/projects/<slug>.js
  const js = `/assets/js/projects/${params.slug}.js`;
  const script = fs.existsSync(path.join(process.cwd(), "public", js)) ? js : null;
  const title = TITLES[params.slug];
  if (!title) throw new Error(`content/data/project-titles.json has no title for ${params.slug}`);
  return { props: { slug: params.slug, title, html: readContent(`projects/${params.slug}.html`), css: readContentCss(`projects/${params.slug}.css`), script } };
}
