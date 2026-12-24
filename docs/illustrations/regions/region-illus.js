/* GGDS region drawings: draw each one on when its <details> row opens; restart on every reopen.
   Closed rows hold their drawing hidden (illus--pending) so it never flashes finished first.
   Does nothing with reduced motion: the drawings stay finished. */
(function () {
  var m = window.matchMedia;
  if (m && m("(prefers-reduced-motion: reduce)").matches) return;
  function park(s) { s.classList.remove("illus--play"); s.classList.add("illus--pending"); }
  function play(s) { park(s); void s.getBoundingClientRect(); s.classList.replace("illus--pending", "illus--play"); }
  window.ggdsRegionPlay = play;
  document.querySelectorAll("details svg.illus-region").forEach(function (s) { if (!s.closest("details").open) park(s); });
  document.addEventListener("toggle", function (e) {
    var d = e.target;
    if (!d.querySelectorAll) return;
    d.querySelectorAll("svg.illus-region").forEach(function (s) { d.open ? play(s) : park(s); });
  }, true);
})();
