/* Specimen sheet only: the replay buttons restart a drawing's animation */
document.addEventListener("click", function (e) {
  var b = e.target.closest(".replay"); if (!b) return;
  var f = b.getAttribute("data-for");
  var list = f === "all" ? document.querySelectorAll(".stage svg.illus") : document.querySelectorAll("#i-" + f + " .stage svg.illus");
  list.forEach(function (s) { s.classList.remove("illus--play", "illus--pending"); void s.getBoundingClientRect(); s.classList.add("illus--play"); });
});
