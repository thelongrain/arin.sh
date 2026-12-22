// The menu, on a phone.
(function () {
  var b = document.getElementById("more"), l = document.getElementById("links");
  function set(on) {
    b.setAttribute("aria-expanded", on);
    b.setAttribute("aria-label", on ? "Close the menu" : "Menu");
    l.classList.toggle("open", on);
  }
  b.addEventListener("click", function () { set(b.getAttribute("aria-expanded") !== "true"); });
  l.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && l.classList.contains("open")) { set(false); b.focus(); } });
  document.addEventListener("click", function (e) { if (!e.target.closest("nav")) set(false); });
})();
