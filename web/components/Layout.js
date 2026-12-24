import React, { useEffect } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import Header from "./Header";
import Footer from "./Footer";

// what a link to a page shows when it is shared: its title, its description and one picture of the garden
const SITE_URL = "https://www.shanaghy.com";
const SHARE_IMAGE = `${SITE_URL}/assets/icons/hero-garden.png`;

export default function Layout({ title, description, here, children, bare }) {
  const pageUrl = SITE_URL + (useRouter().asPath || "/").split(/[?#]/)[0];
  useEffect(() => {
    // scroll-reveal: .rise elements fade in as they enter the viewport
    const els = document.querySelectorAll(".rise");
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) {
      els.forEach((e) => e.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    els.forEach((e, i) => {
      e.style.transitionDelay = (i % 4) * 60 + "ms";
      io.observe(e);
    });
    return () => io.disconnect();
  }, []);

  // film click-to-play embeds
  useEffect(() => {
    const onClick = (e) => {
      const t = e.target.closest(".filmplay");
      if (!t) return;
      e.preventDefault();
      const v = t.getAttribute("data-v");
      t.innerHTML =
        '<iframe src="https://www.youtube-nocookie.com/embed/' + v +
        '?autoplay=1&rel=0" title="film" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
      t.style.cursor = "default";
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:image" content={SHARE_IMAGE} />
        <meta property="og:url" content={pageUrl} />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={SHARE_IMAGE} />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="alternate" type="application/atom+xml" title="The Ballads" href="/feed.xml" />
      </Head>
      {bare ? null : <Header here={here} />}
      {children}
      <Footer />
      {/* the shared bog scene, mounted once for every page (issue #141);
          the script self-guards, so pages without the #bog-stage divs
          no-op cheaply */}
      <script src="/assets/js/bog-scene.js"></script>
      <style jsx global>{`
        html { scroll-behavior: smooth; color-scheme: dark; }
        .rise { opacity: 0; transform: translateY(16px); }
        .rise.in { opacity: 1; transform: none; transition: opacity .7s ease, transform .7s cubic-bezier(.2,.7,.3,1); }
        @media (prefers-reduced-motion: reduce) { .rise { opacity: 1 !important; transform: none !important; } }
      `}</style>
    </>
  );
}