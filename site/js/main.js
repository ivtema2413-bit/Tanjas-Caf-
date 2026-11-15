// Speisekarte: Tabs, Direktlinks (#karte-pizza usw.) und Foto-Vergrößerung
document.addEventListener('DOMContentLoaded', function () {
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.menu-tab'));
  var panels = document.querySelectorAll('.menu-panel');

  function activate(index, scrollTab) {
    tabs.forEach(function (t, j) {
      t.classList.toggle('active', j === index);
      t.setAttribute('aria-selected', j === index ? 'true' : 'false');
    });
    panels.forEach(function (p, j) {
      p.classList.toggle('active', j === index);
    });
    if (scrollTab && tabs[index].scrollIntoView) {
      tabs[index].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    }
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () {
      activate(i, true);
      if (history.replaceState) history.replaceState(null, '', '#karte-' + tab.dataset.tab);
    });
  });

  function fromHash() {
    var m = location.hash.match(/^#karte-(.+)$/);
    if (!m) return;
    var i = tabs.findIndex(function (t) { return t.dataset.tab === m[1]; });
    if (i >= 0) {
      activate(i, true);
      document.getElementById('speisekarte').scrollIntoView();
    }
  }
  fromHash();
  window.addEventListener('hashchange', fromHash);

  // Lightbox
  var box = document.createElement('div');
  box.className = 'lightbox';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.innerHTML = '<img alt=""/><div class="lightbox-caption"></div>';
  document.body.appendChild(box);
  var boxImg = box.querySelector('img');
  var boxCap = box.querySelector('.lightbox-caption');
  var lastFocus = null;

  function close() {
    box.hidden = true;
    if (lastFocus) lastFocus.focus();
  }
  document.addEventListener('click', function (ev) {
    var btn = ev.target.closest('.menu-item-img, .menu-banner');
    if (!btn) return;
    var img = btn.querySelector('img');
    lastFocus = btn;
    boxImg.src = btn.dataset.full;
    boxImg.alt = img.alt;
    boxCap.textContent = img.alt;
    box.hidden = false;
  });
  box.addEventListener('click', close);
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && !box.hidden) close();
  });
});
