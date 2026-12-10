(function () {
  'use strict';
  const t = (de, en) => (hoverLocale.lang === 'de' ? de : en);
  if (!window.HoverSeat) {
    const link = document.createElement('a');
    link.textContent = t('Splitscreen · zwei lokale Piloten', 'Split screen · two local pilots');
    const url = new URL('split.html', location.href);
    url.search = location.search;
    link.href = url;
    document.querySelector('#mp-connect').prepend(link);
    return;
  }
  const seat = HoverSeat;
  document.getElementById('mp-name').value = seat.name;
  document.getElementById('mp-size').value = '8';
  HoverEnhanced.revealSection('multiplayer');
  // Route the assigned keyboard even after a tap in the other playing pane.
  function route(e) {
    if (e.isTrusted && Hover.router.currentView?.playing && seat.input !== 'keyboard') {
      const i = parent.splitAssignments.findIndex((p) => p.input === 'keyboard'),
        w = i >= 0 && parent.frames[i];
      if (!w?.Hover?.router.currentView?.playing || e.target.matches('input,textarea')) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      w.document.body.dispatchEvent(
        new w.KeyboardEvent(e.type, {
          code: e.code,
          key: e.key,
          repeat: e.repeat,
          bubbles: true,
          cancelable: true,
        }),
      );
    }
  }
  window.addEventListener('keydown', route, true);
  window.addEventListener('keyup', route, true);
})();
