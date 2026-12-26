/* GGDS illustration: plays each drawing's draw-on once, as it comes into view. Does nothing without IntersectionObserver or with reduced motion. */
(function () {
  var m = window.matchMedia;
  if (!("IntersectionObserver" in window) || (m && m("(prefers-reduced-motion: reduce)").matches)) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.replace("illus--pending", "illus--play");
      io.unobserve(e.target);
    });
  }, { threshold: 0.35 });
  document.querySelectorAll("svg.illus:not([data-illus-static])").forEach(function (s) {
    s.classList.add("illus--pending");
    io.observe(s);
  });
})();
