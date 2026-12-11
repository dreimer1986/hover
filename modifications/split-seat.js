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
})();
