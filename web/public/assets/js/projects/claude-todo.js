/* /projects/claude-todo/ — the live pane mockup. The frame ships with only a
   data-src, so a small screen (which shows the stills instead) never loads or
   runs it; a wide one gets its src, still lazy, once the frame is shown. */
(() => {
  const frame = document.querySelector("iframe.demo-frame[data-src]");
  if (!frame) return;
  const wide = matchMedia("(min-width: 960px)");
  const load = () => {
    if (wide.matches && !frame.getAttribute("src")) frame.src = frame.dataset.src;
  };
  load();
  wide.addEventListener("change", load);
})();
