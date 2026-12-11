// Runs before first paint so the page never flashes the wrong theme.
// Day is the default for everyone; night is opt in and remembered.
(function () {
  var d = document.documentElement;
  try {
    d.setAttribute("data-theme", localStorage.getItem("pup:theme") === "night" ? "night" : "day");
    if (localStorage.getItem("pup:wiggles") === "off") d.setAttribute("data-motion", "off");
  } catch (e) {
    d.setAttribute("data-theme", "day");
  }
})();
