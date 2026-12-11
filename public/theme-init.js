// Runs before first paint so the page never flashes the wrong theme.
// The look follows the daylight where you are (day from 7am to 7pm) until you pick one yourself.
(function () {
  var d = document.documentElement;
  try {
    var t = localStorage.getItem("pup:theme");
    if (t !== "night" && t !== "day") {
      var h = new Date().getHours();
      t = h >= 7 && h < 19 ? "day" : "night";
    }
    d.setAttribute("data-theme", t);
    if (localStorage.getItem("pup:wiggles") === "off") d.setAttribute("data-motion", "off");
  } catch (e) {
    d.setAttribute("data-theme", "day");
  }
})();
