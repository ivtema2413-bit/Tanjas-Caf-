// Speisekarte: Umschalten zwischen den Kategorien (Tabs)
document.addEventListener('DOMContentLoaded', function () {
  var tabs = document.querySelectorAll('.menu-tab');
  var panels = document.querySelectorAll('.menu-panel');
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t, j) {
        t.classList.toggle('active', j === i);
        t.setAttribute('aria-selected', j === i ? 'true' : 'false');
      });
      panels.forEach(function (p, j) {
        p.classList.toggle('active', j === i);
      });
    });
  });
});
