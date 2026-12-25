/* /projects/josephine-hand-feet/ — the page's behaviour: the stage tabs and the
   galleries and the interactive meshes, as the Josephine Angel stone has them. The page body arrives as an HTML
   fragment, so its inline scripts cannot run; this file carries them. */
(() => {
  const root = document.querySelector("main.ja");
  if (!root || root.dataset.wired) return;
  root.dataset.wired = "1";

  // the pipeline bar sticks just under whichever site bar is sticky at this width
  const stick = () => {
    let h = 0;
    for (const b of document.querySelectorAll(".c-bar,.topbar")) {
      const cs = getComputedStyle(b);
      if (cs.position === "sticky" && cs.display !== "none") h = Math.max(h, b.getBoundingClientRect().height);
    }
    root.style.setProperty("--ja-stick", h + "px");
  };
  stick(); addEventListener("resize", stick);

  // the interactive meshes: model-viewer, loaded once as a module
  if (!customElements.get("model-viewer") && !document.querySelector("script[data-model-viewer]")) {
    const s = document.createElement("script");
    s.type = "module";
    s.src = "https://unpkg.com/@google/model-viewer@3.5.0/dist/model-viewer.min.js";
    s.dataset.modelViewer = "1";
    document.head.appendChild(s);
  }

  // each viewer keeps the orbit the viewer left it at, per tab session
  for (const v of root.querySelectorAll("model-viewer[id]")) {
    const k = "hf-" + v.id;
    try { const o = sessionStorage.getItem(k); if (o) v.setAttribute("camera-orbit", o); } catch (e) {}
    v.addEventListener("camera-change", (e) => {
      if (e.detail.source !== "user-interaction") return;
      try { sessionStorage.setItem(k, v.getCameraOrbit().toString()); } catch (x) {}
    });
  }

  // every gallery (the header stone's renders, each stage's pictures and before and after pairs): the row pages a screenful
  // at a time, and a picture opens full size with the same previous and next
  document.querySelectorAll(".ja .gal").forEach((sec) => {
    const track = sec.querySelector(".gal-track"), gal = sec.closest(".ja");
    const figs = [...track.children], links = figs.map((f) => f.querySelector(".gal-open"));
    const prev = sec.querySelector(".gal-prev"), next = sec.querySelector(".gal-next"), page = sec.querySelector(".gal-page");
    const step = () => (figs[1] && figs[1].offsetLeft - figs[0].offsetLeft) || figs[0].offsetWidth || track.clientWidth || 1;
    const per = () => Math.max(1, Math.round(track.clientWidth / step()));
    const max = () => track.scrollWidth - track.clientWidth;
    const paint = () => {
      if (!track.clientWidth) return;      // not laid out yet: the counter waits
      const first = aim === null ? Math.round(track.scrollLeft / step()) : aim, end = first >= figs.length - per();
      const n = Math.ceil(figs.length / per());
      page.textContent = (end ? n : Math.floor(first / per()) + 1) + " / " + n;
      prev.disabled = first <= 0; next.disabled = end;
    };
    // a turn aims from where the last turn was heading, so quick presses each move a page
    let aim = null, settle = 0;
    const turn = (d) => {
      const last = Math.max(0, figs.length - per()), from = aim === null ? Math.round(track.scrollLeft / step()) : aim;
      aim = Math.max(0, Math.min(last, from + d * per()));
      track.scrollTo({ left: aim * step() });
      paint();
      clearTimeout(settle); settle = setTimeout(() => { aim = null; }, 700);
    };
    prev.addEventListener("click", () => turn(-1)); next.addEventListener("click", () => turn(1));
    // the row is measured again whenever its size settles: the first measure can come before the layout does
    track.addEventListener("scroll", paint, { passive: true }); addEventListener("resize", paint); addEventListener("load", paint);
    if (window.ResizeObserver) new ResizeObserver(paint).observe(track);
    paint();

    const box = document.createElement("dialog");
    box.className = "gal-box"; box.setAttribute("aria-label", "Picture, full size");
    box.innerHTML = '<button type="button" class="gal-close" aria-label="Close">Close ✕</button><div class="gal-stage"></div>' +
      '<div class="gal-bar"><button type="button" class="gal-bprev" aria-label="Previous picture">‹ Prev</button>' +
      '<p class="gal-cap" aria-live="polite"></p><button type="button" class="gal-bnext" aria-label="Next picture">Next ›</button></div>';
    gal.appendChild(box);
    const stage = box.querySelector(".gal-stage"), cap = box.querySelector(".gal-cap");
    const bprev = box.querySelector(".gal-bprev"), bnext = box.querySelector(".gal-bnext");
    let at = 0;
    const show = (i) => {
      at = Math.max(0, Math.min(figs.length - 1, i));
      const a = links[at], thumb = a.querySelector("img");
      const m = document.createElement("img"); m.alt = thumb.alt; m.src = a.href;
      stage.replaceChildren(m);
      cap.innerHTML = figs[at].querySelector("figcaption").innerHTML + '<span class="gal-count">' + (at + 1) + " / " + figs.length + "</span>";
      bprev.disabled = at === 0; bnext.disabled = at === figs.length - 1;
    };
    links.forEach((a, i) => a.addEventListener("click", (ev) => {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || !box.showModal) return;
      ev.preventDefault(); show(i); box.showModal();
    }));
    bprev.addEventListener("click", () => show(at - 1)); bnext.addEventListener("click", () => show(at + 1));
    box.querySelector(".gal-close").addEventListener("click", () => box.close());
    stage.addEventListener("click", (ev) => { if (ev.target === stage) box.close(); });
    box.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowLeft") { ev.preventDefault(); show(at - 1); }
      if (ev.key === "ArrowRight") { ev.preventDefault(); show(at + 1); }
    });
    let x0 = null;
    stage.addEventListener("touchstart", (ev) => { x0 = ev.touches.length === 1 ? ev.touches[0].clientX : null; }, { passive: true });
    stage.addEventListener("touchend", (ev) => {
      if (x0 === null) return;
      const dx = ev.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1));
    }, { passive: true });
    box.addEventListener("close", () => {
      stage.replaceChildren();
      const sb = track.style.scrollBehavior; track.style.scrollBehavior = "auto";
      track.scrollLeft = Math.floor(at / per()) * per() * step(); track.style.scrollBehavior = sb;
      setTimeout(() => links[at].focus({ preventScroll: true }), 0);
    });
  });

  // stage tabs: every load opens on the first stage
  const tabs = [...root.querySelectorAll("[role=tab]")], live = tabs.filter((t) => t.getAttribute("aria-disabled") !== "true");
  // rows of images: as many to a row as fit, shared out so every row is as full as the last
  const spread = () => {
    for (const g of root.querySelectorAll(".grid")) {
      const n = g.children.length, w = g.clientWidth; if (!n || !w) continue;
      const small = g.classList.contains("small"), wide = g.classList.contains("wide");
      const min = wide ? 320 : small ? 130 : 210, least = wide ? 2 : small ? 5 : 3;
      const gap = parseFloat(getComputedStyle(g).columnGap) || 14, most = Math.max(1, Math.floor((w + gap) / (min + gap)));
      let cols;
      if (n <= most) cols = Math.max(n, Math.min(least, most));
      else {
        // of the widths that fit, the one whose last row comes out fullest
        const fill = (c) => (n % c === 0 ? 1 : (n % c) / c);
        cols = [most, most - 1, Math.ceil(n / Math.ceil(n / most))].filter((c) => c >= 1).sort((p, q) => fill(q) - fill(p) || q - p)[0];
      }
      g.style.setProperty("--cols", cols);
      // one shape for every image in the set, so each row is level: the middle of their own shapes
      const rs = [...g.querySelectorAll(":scope > figure img")].filter((im) => im.naturalWidth).map((im) => im.naturalWidth / im.naturalHeight).sort((p, q) => p - q);
      if (rs.length) g.style.setProperty("--ar", rs[Math.floor((rs.length - 1) / 2)].toFixed(4));
    }
  };
  for (const im of root.querySelectorAll(".grid > figure img")) im.addEventListener("load", spread);
  addEventListener("resize", spread); addEventListener("load", spread);
  const bar = root.querySelector(".ja-top");
  let mark = () => {};
  const again = new Map();
  // the stages keep to one line. Where some are out of view at an end, that end shows an ellipsis, which pages the row along
  const EDGE = 66;
  const oneLine = (strip) => {
    const wrap = document.createElement("div"); wrap.className = "pipe-wrap";
    strip.before(wrap); wrap.appendChild(strip);
    const more = (cls, label, dir) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "pipe-more " + cls; b.tabIndex = -1;
      b.setAttribute("aria-label", label); b.textContent = "…";
      b.addEventListener("click", () => strip.scrollBy({ left: dir * Math.max(120, strip.clientWidth - 2 * EDGE), behavior: "smooth" }));
      wrap.appendChild(b);
    };
    more("pipe-prev", "Earlier stages", -1); more("pipe-next", "Later stages", 1);
    const ends = () => {
      wrap.classList.toggle("has-prev", strip.scrollLeft > 2);
      wrap.classList.toggle("has-next", strip.scrollLeft < strip.scrollWidth - strip.clientWidth - 2);
    };
    strip.addEventListener("scroll", ends, { passive: true }); addEventListener("resize", ends); addEventListener("load", ends);
    ends();
  };
  // bring a stage into view inside its own strip only, clear of the ellipses: the page itself must not move on load
  const reveal = (t) => {
    const strip = t && t.closest(".pipeline"); if (!strip) return;
    const a = t.getBoundingClientRect(), b = strip.getBoundingClientRect();
    if (a.left < b.left + EDGE) strip.scrollLeft -= b.left + EDGE - a.left; else if (a.right > b.right - EDGE) strip.scrollLeft += a.right - (b.right - EDGE);
  };
  oneLine(root.querySelector(".ja-top .pipeline"));
  const select = (t, user) => {
    for (const x of tabs) {
      const on = x === t;
      x.setAttribute("aria-selected", on ? "true" : "false"); x.tabIndex = on ? 0 : -1;
      const p = document.getElementById("panel-" + x.dataset.stage); if (p) p.hidden = !on;
    }
    // bring the tab into view inside its own strip only: the page itself must not move on load
    reveal(t);
    spread(); mark(); reveal(again.get(t));
    if (user) {
      const top = root.getBoundingClientRect().top + scrollY - (parseFloat(root.style.getPropertyValue("--ja-stick")) || 0);
      if (scrollY > top) scrollTo(0, top);
    }
  };
  const first = live[0];
  if (first) select(first, false);
  for (const t of tabs) t.addEventListener("click", () => { if (live.includes(t)) select(t, true); });
  // the stages again under the panels, so the next stage is one press away from the bottom too
  const foot = document.createElement("div"); foot.className = "ja-bot";
  foot.innerHTML = '<nav class="pipeline" aria-label="Stages, repeated"><div class="tabs"></div></nav>';
  const strip2 = foot.querySelector(".tabs");
  live.forEach((t, i) => {
    if (i) strip2.appendChild(root.querySelector(".ja-top .arrow").cloneNode(true));
    const b = document.createElement("button"); b.type = "button"; b.className = t.classList.contains("todo") ? "tab todo" : "tab done"; b.textContent = t.firstChild.textContent.trim();
    b.addEventListener("click", () => { select(t, true); t.focus({ preventScroll: true }); });
    strip2.appendChild(b); again.set(t, b);
  });
  const main = root.querySelector(".ja-main"); if (main) main.after(foot);
  oneLine(foot.querySelector(".pipeline")); reveal(again.get(root.querySelector('[role=tab][aria-selected="true"]')));
  mark = () => { for (const [t, b] of again) { const on = t.getAttribute("aria-selected") === "true"; b.classList.toggle("is-on", on); if (on) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); } };
  mark();
  root.querySelector("[role=tablist]").addEventListener("keydown", (ev) => {
    const i = live.indexOf(document.activeElement); if (i < 0) return;
    const n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: live.length - 1 }[ev.key];
    if (n === undefined) return;
    ev.preventDefault(); const t = live[(n + live.length) % live.length]; select(t, true); t.focus();
  });
})();
