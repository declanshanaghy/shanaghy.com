/* /projects/josephine-angel/ — the review page's behaviour: the stage tabs and the
   3D viewers. The page body arrives as an HTML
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
    const k = v.id;
    try { const o = sessionStorage.getItem(k); if (o) v.setAttribute("camera-orbit", o); } catch (e) {}
    v.addEventListener("camera-change", (e) => {
      if (e.detail.source !== "user-interaction") return;
      try { sessionStorage.setItem(k, v.getCameraOrbit().toString()); } catch (x) {}
    });
  }

  // the printed angel's photos: the row pages five at a time, and a photo
  // opens full size with the same previous and next
  const track = root.querySelector(".gal-track");
  if (track) {
    const figs = [...track.children], links = figs.map((f) => f.querySelector(".gal-open"));
    const prev = root.querySelector(".gal-prev"), next = root.querySelector(".gal-next"), page = root.querySelector(".gal-page");
    const step = () => (figs[1] ? figs[1].offsetLeft - figs[0].offsetLeft : track.clientWidth);
    const per = () => Math.max(1, Math.round(track.clientWidth / step()));
    const max = () => track.scrollWidth - track.clientWidth;
    const paint = () => {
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
    track.addEventListener("scroll", paint, { passive: true }); addEventListener("resize", paint); paint();

    const box = document.createElement("dialog");
    box.className = "gal-box"; box.setAttribute("aria-label", "Photo, full size");
    box.innerHTML = '<button type="button" class="gal-close" aria-label="Close">Close ✕</button><div class="gal-stage"></div>' +
      '<div class="gal-bar"><button type="button" class="gal-bprev" aria-label="Previous photo">‹ Prev</button>' +
      '<p class="gal-cap" aria-live="polite"></p><button type="button" class="gal-bnext" aria-label="Next photo">Next ›</button></div>';
    root.appendChild(box);
    const stage = box.querySelector(".gal-stage"), cap = box.querySelector(".gal-cap");
    const bprev = box.querySelector(".gal-bprev"), bnext = box.querySelector(".gal-bnext");
    let at = 0;
    const show = (i) => {
      at = Math.max(0, Math.min(figs.length - 1, i));
      const a = links[at], thumb = a.querySelector("img");
      let m;
      if (a.dataset.video) {
        m = document.createElement("video");
        m.controls = m.muted = m.loop = m.autoplay = m.playsInline = true; m.poster = a.dataset.poster || ""; m.src = a.href;
        m.setAttribute("aria-label", thumb.alt);
      } else { m = document.createElement("img"); m.alt = thumb.alt; m.src = a.href; }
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
  }

  // stage tabs: a picked stage is kept across reloads; picking the current
  // stage (or never picking one) opens on the current stage
  const KEY = "josephine-angel-preview-stage", cur = root.dataset.current;
  const tabs = [...root.querySelectorAll("[role=tab]")], live = tabs.filter((t) => t.getAttribute("aria-disabled") !== "true");
  const store = (v) => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) {} };
  const bar = root.querySelector(".ja-top");
  const select = (t, user) => {
    for (const x of tabs) {
      const on = x === t;
      x.setAttribute("aria-selected", on ? "true" : "false"); x.tabIndex = on ? 0 : -1;
      const p = document.getElementById("panel-" + x.dataset.stage); if (p) p.hidden = !on;
    }
    t.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (user) {
      store(t.dataset.stage === cur ? "" : t.dataset.stage);
      const top = root.getBoundingClientRect().top + scrollY - (parseFloat(root.style.getPropertyValue("--ja-stick")) || 0);
      if (scrollY > top) scrollTo(0, top);
    }
  };
  let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  const first = live.find((t) => t.dataset.stage === saved) || live.find((t) => t.dataset.stage === cur) || live[live.length - 1];
  if (first) select(first, false);
  for (const t of tabs) t.addEventListener("click", () => { if (live.includes(t)) select(t, true); });
  root.querySelector("[role=tablist]").addEventListener("keydown", (ev) => {
    const i = live.indexOf(document.activeElement); if (i < 0) return;
    const n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: live.length - 1 }[ev.key];
    if (n === undefined) return;
    ev.preventDefault(); const t = live[(n + live.length) % live.length]; select(t, true); t.focus();
  });
})();
