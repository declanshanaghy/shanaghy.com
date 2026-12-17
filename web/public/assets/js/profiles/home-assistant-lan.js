/* /profiles/home-assistant-lan/ — the hearthkeeper's page. Everything here is
   drawn from the census the build inlines into #hearth-census
   (web/content/data/hearth-census.json): the tallies, the protocol bars, the
   mesh, the bestiary, the day in the house and the lore-books. */
(() => {
  const src = document.getElementById("hearth-census");
  if (!src) return;
  const C = JSON.parse(src.textContent);
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const ext = (href, text, cls = "") => (href ? `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>` : `<span class="${cls}">${esc(text)}</span>`);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // a link to one of the folded charges (#charge-bbq) unfolds it
  const unfold = () => {
    const el = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el && el.tagName === "DETAILS") { el.open = true; el.scrollIntoView(); }
  };
  addEventListener("hashchange", unfold);
  unfold();
  const plural = (k, n) => (n === 1 ? k : /[sx]$/.test(k) ? k + "es" : k + "s");

  // the house's own tongues, in one colour each
  const PROTO_COLOUR = {
    Zigbee: "#63e0a0", Tasmota: "#e0b063", "Wi-Fi/LAN": "#7fb3e0", WLED: "#c98be0", ESPHome: "#e07f7f",
    "Companion app": "#a9e6c3", "UniFi Protect": "#8fa3b8", "Z-Wave": "#e0d36b", Host: "#cfe4d6",
  };
  const colour = (p) => PROTO_COLOUR[p] || "#9aa189";
  // cameras, the doorbell and door and window sensors never say where they are
  const PLACELESS = new Set(["camera", "doorbell", "contact sensor"]);

  /* ── the tallies ─────────────────────────────────────────── */
  const tallies = $("hearth-tallies");
  if (tallies) {
    const n = C.counts;
    const t = [
      [n.devices, "devices"], [Object.keys(n.byProtocol).length, "tongues"], [Object.keys(n.byVendor).length, "vendors"],
      [n.integrations, "integrations"], [C.apps.length, "apps"], [C.frontend.length, "HACS cards and integrations"],
      [n.nodeRedFlows, "Node-RED flows"], [n.nodeRedNodes, "Node-RED nodes"], [C.timeline.length, "timed triggers"],
    ];
    tallies.innerHTML = t.map(([v, l]) => `<div class="tally"><b>${v}</b><span>${esc(l)}</span></div>`).join("");
  }

  /* ── the protocol bars ───────────────────────────────────── */
  const protoBox = $("hearth-protocols");
  if (protoBox) {
    const rows = Object.entries(C.counts.byProtocol);
    const max = Math.max(...rows.map((r) => r[1]));
    const W = 760, rowH = 30, top = 8, labelW = 130, barW = W - labelW - 60;
    const kinds = (p) => {
      const m = {};
      for (const d of C.devices) if (d.protocol === p) m[d.kind] = (m[d.kind] || 0) + d.count;
      return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, c]) => `${c} ${plural(k, c)}`).join(", ");
    };
    const bars = rows.map(([p, c], i) => {
      const y = top + i * rowH, w = Math.max(3, (c / max) * barW);
      return `<g class="pb" tabindex="0"><title>${esc(p)}: ${esc(kinds(p))}</title>` +
        `<text class="pb-l" x="${labelW - 10}" y="${y + 18}">${esc(p)}</text>` +
        `<rect class="pb-bar" x="${labelW}" y="${y + 5}" width="${w.toFixed(1)}" height="18" rx="4" style="fill:${colour(p)};--w:${w.toFixed(1)}px"/>` +
        `<text class="pb-n" x="${labelW + w + 8}" y="${y + 18}">${c}</text></g>`;
    }).join("");
    protoBox.innerHTML = `<svg class="dg" viewBox="0 0 ${W} ${top * 2 + rows.length * rowH}" role="img" aria-label="Devices by the way they reach Home Assistant">${bars}</svg>`;
  }

  /* ── the mesh, drawn to the census's counts ──────────────── */
  const meshBox = $("hearth-mesh");
  if (meshBox && C.zigbee) {
    const z = C.zigbee, W = 760, H = 300, cx = W / 2, cy = H / 2;
    let seed = 37;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const routers = Array.from({ length: z.routers }, (_, i) => {
      const a = (i / z.routers) * Math.PI * 2 - Math.PI / 2;
      return { x: cx + Math.cos(a) * 210, y: cy + Math.sin(a) * 95 };
    });
    const parents = [{ x: cx, y: cy }, ...routers];
    const ends = Array.from({ length: z.endDevices }, (_, i) => {
      const p = parents[i % parents.length], a = rnd() * Math.PI * 2, r = 34 + rnd() * 36;
      return { x: Math.min(W - 8, Math.max(8, p.x + Math.cos(a) * r * 1.5)), y: Math.min(H - 8, Math.max(8, p.y + Math.sin(a) * r)), p };
    });
    const links = [];
    routers.forEach((r) => links.push([parents[0], r, "lk-r"]));
    ends.forEach((e) => links.push([e.p, e, "lk-e"]));
    for (let i = 0; links.length < z.links; i++) links.push([routers[i % routers.length], routers[(i + 2) % routers.length], "lk-r"]);
    const svg = [`<svg class="dg mesh" viewBox="0 0 ${W} ${H}" role="img" aria-label="A Zigbee mesh of ${z.devices} devices: one coordinator, ${z.routers} routers, ${z.endDevices} end devices and ${z.links} links">`];
    links.forEach(([a, b, c], i) => svg.push(`<line class="${c}" style="--d:${(i % 12) * 0.25}s" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}"/>`));
    ends.forEach((e) => svg.push(`<circle class="m-end" cx="${e.x.toFixed(1)}" cy="${e.y.toFixed(1)}" r="3.4"/>`));
    routers.forEach((r) => svg.push(`<circle class="m-router" cx="${r.x.toFixed(1)}" cy="${r.y.toFixed(1)}" r="7"/>`));
    svg.push(`<circle class="m-coord" cx="${cx}" cy="${cy}" r="12"/><text class="m-label" x="${cx}" y="${cy + 30}">the coordinator</text>`);
    svg.push(`</svg>`);
    meshBox.innerHTML = svg.join("");
  }

  /* ── the bestiary ────────────────────────────────────────── */
  const list = $("bestiary-list");
  if (list) {
    const state = { protocol: null, vendor: null };
    const tally = (key) => {
      const m = {};
      for (const d of C.devices) m[d[key]] = (m[d[key]] || 0) + d.count;
      return Object.entries(m).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    };
    const chipRow = (el, key, label) => {
      const all = tally(key);
      el.innerHTML = `<span class="chips-l">${label}</span>` +
        `<button type="button" class="chip on" data-v="" aria-pressed="true">all</button>` +
        all.map(([v, n]) => `<button type="button" class="chip" data-v="${esc(v)}" aria-pressed="false"${key === "protocol" ? ` style="--c:${colour(v)}"` : ""}>${esc(v)} <i>${n}</i></button>`).join("");
      el.addEventListener("click", (e) => {
        const b = e.target.closest("button.chip");
        if (!b) return;
        state[key] = b.dataset.v || null;
        el.querySelectorAll("button.chip").forEach((x) => {
          const on = (x.dataset.v || null) === state[key];
          x.classList.toggle("on", on);
          x.setAttribute("aria-pressed", String(on));
        });
        render();
      });
    };
    chipRow($("bestiary-proto"), "protocol", "tongue");
    chipRow($("bestiary-vendor"), "vendor", "vendor");
    const kindOrder = Object.keys(C.counts.byKind);
    // one card per make and model: the census lists a model once per room and firmware
    const merge = (devs) => {
      const m = new Map();
      for (const d of devs) {
        const k = [d.kind, d.vendor, d.model, d.protocol, d.integrationName].join("|");
        const g = m.get(k) || { ...d, count: 0, firmwares: new Set(), rooms: new Set() };
        g.count += d.count;
        if (d.firmware) g.firmwares.add(d.firmware);
        if (d.room && !PLACELESS.has(d.kind)) g.rooms.add(d.room);
        m.set(k, g);
      }
      return [...m.values()].sort((a, b) => b.count - a.count || a.vendor.localeCompare(b.vendor));
    };
    const card = (d) => {
      const rows = [
        ["firmware", d.firmwares.size ? [...d.firmwares].map(esc).join(", ") : "—"],
        ["tongue", `<span class="pchip" style="--c:${colour(d.protocol)}">${esc(d.protocol)}</span>${d.radio ? ` · ${esc(d.radio)}` : ""}`],
        ["heard by", ext(d.links && d.links.integration, d.integrationName || d.integration)],
      ];
      if (d.rooms.size) rows.push(["lives in", [...d.rooms].map(esc).join(", ")]);
      return `<article class="beast" style="--c:${colour(d.protocol)}">` +
        `<header><span class="b-vendor">${esc(d.vendor)}</span>${d.count > 1 ? `<span class="b-n">×${d.count}</span>` : ""}</header>` +
        `<h4>${d.links && d.links.product ? ext(d.links.product, d.model) : esc(d.model)}</h4>` +
        (d.modelId && !String(d.model).includes(d.modelId) ? `<p class="b-id">${esc(d.modelId)}</p>` : "") +
        `<dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl></article>`;
    };
    const render = () => {
      const shown = C.devices.filter((d) => (!state.protocol || d.protocol === state.protocol) && (!state.vendor || d.vendor === state.vendor));
      const total = shown.reduce((s, d) => s + d.count, 0);
      $("bestiary-count").textContent = total === C.counts.devices ? `all ${total} devices` : `${total} of ${C.counts.devices} devices`;
      const groups = {};
      for (const d of shown) (groups[d.kind] = groups[d.kind] || []).push(d);
      const kinds = Object.keys(groups).sort((a, b) => kindOrder.indexOf(a) - kindOrder.indexOf(b));
      list.innerHTML = kinds.length
        ? kinds.map((k) => {
            const n = groups[k].reduce((s, d) => s + d.count, 0);
            return `<section class="kind"><h3>${esc(plural(k, n))} <i>${n}</i></h3><div class="beasts">${merge(groups[k]).map(card).join("")}</div></section>`;
          }).join("")
        : `<p class="dg-note">No creature of the house speaks that tongue for that vendor.</p>`;
    };
    render();
  }

  /* ── a day in the house ──────────────────────────────────── */
  const board = $("day-board");
  if (board) {
    const SUN = { sunset: 16 * 60 + 45, dusk: 17 * 60 + 15 };
    const hm = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
    const fmt = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.round(m) % 60).padStart(2, "0")}`;
    const at = (o) => (o.time ? hm(o.time) : SUN[o.event] + (o.offsetMinutes || 0));
    const HOLIDAY = { "XMas 1": "Christmas, the first stretch", "XMas 2": "Christmas, the second stretch", "XMas 3": "Christmas, the third stretch", "4th July": "the 4th of July", "15th October": "the 15th of October" };
    const T = C.timeline;
    const find = (pred) => T.find(pred);
    const today = new Date();
    const mmdd = `${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
    let day = DAYS[today.getDay()];

    const lanes = () => {
      const L = [];
      const win = T.filter((t) => t.type === "window");
      const hourName = { "22:00": "night", "05:00": "morning", "10:00": "day", "16:00": "evening" };
      L.push({ name: "the hour", segs: win.flatMap((w) => {
        const a = hm(w.from), b = hm(w.to), n = hourName[w.from] || "";
        return a < b ? [{ a, b, label: n, cls: "s-" + n }] : [{ a, b: 1440, label: n, cls: "s-" + n }, { a: 0, b, label: "", cls: "s-" + n }];
      }), passive: true });
      const timer = (what, name) => find((t) => t.type === "timer" && t.what === what && (!name || t.name === name));
      const lr = timer("the living room");
      if (lr) L.push({ name: "living room colour lights", segs: [{ a: at(lr.on), b: hm(lr.off.time), on: "the living room's colour lights come on, two hours before dusk", off: "the living room's colour lights go off" }] });
      const fe = timer("the front entry");
      if (fe) L.push({ name: "front entry lights", segs: [{ a: at(fe.on), b: hm(fe.off.time), on: "the front entry lights come on, warm white, half an hour before dusk", off: "the front entry lights go off" }] });
      const hol = T.find((t) => t.type === "timer" && t.what === "holiday lights" && t.dates.includes(mmdd));
      const nightly = timer("holiday lights", "every night");
      if (hol) {
        const nm = HOLIDAY[hol.name] || hol.name;
        L.push({ name: `holiday lights · ${nm}`, segs: [{ a: at(hol.on), b: hm(hol.off.time), cls: "s-holiday", on: `the holiday preset for ${nm} lights the front entry, ${-hol.on.offsetMinutes} minutes before sunset`, off: "the holiday lights go dark" }] });
      } else if (nightly) {
        L.push({ name: "holiday lights · an ordinary night", segs: [{ a: hm(nightly.on.time), b: hm(nightly.off.time), on: "the nightly holiday timer sees the front entry lights out", off: "" }] });
      }
      const gc = timer("the garage", "off every night");
      const ev = find((t) => t.type === "after" && t.name === "Evening?");
      if (gc) L.push({ name: "garage air compressor", segs: [{ a: hm(gc.on.time), b: hm(gc.off.time), on: "the garage air compressor is powered for the day", off: "the garage air compressor is switched off for the night" }, ...(ev ? [{ a: hm(ev.at), b: 1440, cls: "s-watch", on: "the garage workbench is watched: still drawing current? 'something left on?'", off: "" }] : [])] });
      const bed = find((t) => t.type === "after" && t.name === "past bedtime?");
      if (bed) L.push({ name: "past bedtime", segs: [{ a: hm(bed.at), b: 1440, cls: "s-watch", on: "past bedtime: a door left open now warns the phone, with a button to shut it", off: "" }] });
      const reps = T.filter((t) => t.type === "repeat");
      if (reps.length) L.push({ name: `printers · polled every ${reps[0].everySeconds / 60} min`, ticks: reps[0].everySeconds / 60, segs: [], what: reps.map((r) => r.what.replace(/^the /, "")).join(" and ") });
      const ov = timer("manual override reset");
      if (ov) L.push({ name: "manual overrides", segs: [{ a: at(ov.on), b: hm(ov.off.time), cls: "s-point", on: "every manual override is reset", off: "" }] });
      const cork = T.filter((t) => t.source === "cork" && (!t.day || t.day === day));
      L.push({ name: "cork · ha-update", segs: cork.map((t) => ({ a: hm(t.at), b: hm(t.at) + 30, cls: "s-point", on: `${t.what} runs on cork (${t.at} Pacific)`, off: "" })) });
      return L;
    };

    let L = [];
    const build = () => {
      L = lanes();
      const hours = Array.from({ length: 9 }, (_, i) => i * 3);
      board.innerHTML =
        `<div class="d-hours" aria-hidden="true"><span></span><div>${hours.map((h) => `<i style="left:${(h / 24) * 100}%">${String(h).padStart(2, "0")}</i>`).join("")}</div></div>` +
        L.map((l, i) => `<div class="lane" data-i="${i}"><span class="l-name">${esc(l.name)}</span><div class="l-track"${l.ticks ? ` style="--tick:${(l.ticks / 1440) * 100}%"` : ""}>` +
          (l.ticks ? `<div class="l-ticks"></div>` : "") +
          l.segs.map((s, j) => `<div class="seg ${s.cls || ""}" data-j="${j}" style="left:${(s.a / 1440) * 100}%;width:${Math.max(0.6, ((s.b - s.a) / 1440) * 100)}%">${s.label ? `<em>${esc(s.label)}</em>` : ""}</div>`).join("") +
          `</div></div>`).join("") +
        `<div class="d-cursor" id="day-cursor" aria-hidden="true"></div>`;
    };

    const log = $("day-log"), clock = $("day-clock"), cursor = () => $("day-cursor");
    let t = reduced ? hm("17:15") : 0, last = t, playing = !reduced, prev = null;
    const say = (m, text) => {
      if (!text) return;
      const li = document.createElement("li");
      li.innerHTML = `<span>${fmt(m)}</span>${esc(text)}`;
      log.prepend(li);
      while (log.children.length > 5) log.lastChild.remove();
    };
    const paint = () => {
      const c = cursor();
      if (c) c.style.left = `calc(var(--lname) + (100% - var(--lname)) * ${t / 1440})`;
      clock.textContent = fmt(t);
      board.querySelectorAll(".lane").forEach((el) => {
        const l = L[+el.dataset.i];
        let live = false;
        el.querySelectorAll(".seg").forEach((s) => {
          const g = l.segs[+s.dataset.j], on = t >= g.a && t < g.b;
          s.classList.toggle("live", on);
          live = live || on;
        });
        el.classList.toggle("live", live || !!l.ticks);
      });
    };
    const cross = (from, to) => {
      for (const l of L) for (const s of l.segs) {
        if (s.a > from && s.a <= to) say(s.a, s.on);
        if (s.b > from && s.b <= to && s.b < 1440) say(s.b, s.off);
      }
    };
    const SPEED = 1440 / 40; // a day in forty seconds
    const frame = (ts) => {
      if (prev == null) prev = ts;
      const dt = Math.min(0.1, (ts - prev) / 1000);
      prev = ts;
      if (playing) {
        last = t;
        t += dt * SPEED;
        if (t >= 1440) { cross(last, 1440); t -= 1440; last = 0; say(0, "midnight: a new day turns"); }
        cross(last, t);
        paint();
      }
      requestAnimationFrame(frame);
    };

    const pick = $("day-pick");
    const dayName = { sun: "a Sunday", sat: "a Saturday" };
    const opts = [[DAYS[today.getDay()], "today"], ["mon", "a weekday"], ["sat", "a Saturday"], ["sun", "a Sunday"]];
    pick.innerHTML = opts.map(([d, l], i) => `<button type="button" class="chip${i === 0 ? " on" : ""}" data-d="${d}" aria-pressed="${i === 0}">${l}</button>`).join("");
    pick.addEventListener("click", (e) => {
      const b = e.target.closest("button.chip");
      if (!b) return;
      day = b.dataset.d;
      pick.querySelectorAll("button.chip").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
      build();
      paint();
      say(t, `the wheel set to ${b.textContent === "today" ? "today" : dayName[day] || "a weekday"}`);
    });
    const play = $("day-play");
    const setPlay = (p) => { playing = p; play.textContent = p ? "pause" : "play"; play.setAttribute("aria-pressed", String(p)); prev = null; };
    play.addEventListener("click", () => setPlay(!playing));
    board.addEventListener("click", (e) => {
      const tr = e.target.closest(".l-track");
      if (!tr) return;
      const r = tr.getBoundingClientRect();
      t = Math.max(0, Math.min(1439, ((e.clientX - r.left) / r.width) * 1440));
      last = t;
      paint();
    });
    build();
    setPlay(playing);
    paint();
    if (reduced) say(t, "dusk, drawn for a December evening");
    requestAnimationFrame(frame);
  }

  /* ── the teller's corner ─────────────────────────────────── */
  const q = $("quip"), qs = $("quips");
  if (q && qs) {
    const quips = JSON.parse(qs.textContent);
    let i = 0;
    const show = (n) => {
      i = (n + quips.length) % quips.length;
      q.classList.remove("in");
      void q.offsetWidth;
      q.innerHTML = `<p>${esc(quips[i][0])}</p><cite>${esc(quips[i][1])}</cite>`;
      q.classList.add("in");
    };
    $("quip-next").addEventListener("click", () => show(i + 1));
    if (!reduced) setInterval(() => { if (!document.hidden && !q.matches(":hover")) show(i + 1); }, 9000);
  }

  /* ── the lore-books ──────────────────────────────────────── */
  const lore = $("lore-books");
  if (lore) {
    const ints = [...C.integrations].sort((a, b) => b.devices - a.devices || a.name.localeCompare(b.name));
    const item = (href, name, meta, custom) => `<li>${ext(href, name)}${custom ? ` <span class="custom">custom</span>` : ""}${meta ? ` <i>${esc(meta)}</i>` : ""}</li>`;
    const cats = { plugin: "cards", theme: "themes", integration: "integrations" };
    const front = {};
    for (const f of C.frontend) (front[f.category] = front[f.category] || []).push(f);
    lore.innerHTML =
      `<section><h3>integrations <i>${ints.length}</i></h3><ul>${ints.map((x) => item(x.url, x.name, x.devices ? `${x.devices} ${plural("device", x.devices)}` : "", x.custom)).join("")}</ul></section>` +
      `<section><h3>apps beside the hearth <i>${C.apps.length}</i></h3><ul>${C.apps.map((a) => item(a.url, a.name, a.version)).join("")}</ul>` +
      (C.esphome && C.esphome.length ? `<h3>ESPHome configs in git <i>${C.esphome.length}</i></h3><ul>${C.esphome.map((e) => `<li>${esc(e.device)} <i>${esc(e.board)} · ${esc(e.transport)} · ${esc(e.components.join(", "))}</i></li>`).join("")}</ul>` : "") +
      `</section>` +
      `<section><h3>from HACS <i>${C.frontend.length}</i></h3>${Object.entries(front).map(([k, v]) => `<h4>${esc(cats[k] || k)}</h4><ul>${v.map((f) => item(f.url, f.name)).join("")}</ul>`).join("")}</section>`;
  }
})();
