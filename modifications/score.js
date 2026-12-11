/* One music stream per device. Effects and engines stay in their own mixer buses. */
function hoverScore(player, connect) {
  const songs = {
    44: 'original', 46: 'sewer', 47: 'castle', 48: 'neon',
    49: 'switchback', 50: 'skyline', 60: 'tidal',
    51: 'arena', 52: 'original', 53: 'sewer', 54: 'castle', 55: 'neon',
    59: 'gardens', 61: 'freight', 62: 'original', 63: 'sewer', 64: 'castle', 65: 'neon',
    56: 'neon', 57: 'switchback', 58: 'arena'
  };
  const stream = new Audio();
  stream.loop = true;
  stream.preload = 'none';
  let connected = false, currentView, selection = '', enabled = false, blocked = false;
  function play() {
    if (!connected || !selection || !enabled || blocked || document.hidden) return;
    stream.play().catch(() => { /* A trusted gesture retries playback on mobile. */ });
  }
  function update(view) {
    if (!connected) return;
    const game = view?.game, maze = game?.world?.map?.MazeId ?? view?.options?.mazeId;
    const track = window.HoverWindows?.desktopActive ? '' : game ? (songs[maze] || 'original') : view ? (window.HoverEnhanced?.menuIsRetro?.() ? 'menu-retro' : 'menu') : '';
    const finale = !!game?.finalLapMusic;
    const next = track && track + (finale ? '-final' : '');
    const allowed = !!player.enabled && Hover.settings.getSoundEnabled();
    if (view === currentView && next === selection && allowed === enabled) return;
    const changed = selection !== next;
    const finalOffset = selection === 'original' && next === 'original-final' ? stream.currentTime / 1.18 : 0;
    currentView = view; selection = next; enabled = allowed; blocked = false;
    if (changed) {
      stream.pause();
      stream.onloadedmetadata = finalOffset ? () => {
        if (Number.isFinite(stream.duration) && stream.duration > 0) stream.currentTime = finalOffset % stream.duration;
      } : null;
      if (next) stream.src = next === 'original' ? '../../assets/sounds/Modern/MUSIC.4108bf25.m4a' : 'score/' + next + '.m4a';
    }
    if (enabled && next) play(); else stream.pause();
  }
  return {
    get file() { return stream.currentSrc; },
    get playing() { return !stream.paused && !stream.ended; },
    update,
    unlock() {
      if (window.HoverSeat?.index === 1) return;
      if (!connected) { connect(stream); connected = true; }
      update(Hover.router?.currentView);
      if (stream.paused) play();
    },
    play() { update(Hover.router?.currentView); blocked = false; play(); },
    stop() {
      // The old GameView can finish tearing down after the menu has taken over.
      const view = Hover.router?.currentView;
      if (view?.id === 'homeView' && player.enabled && Hover.settings.getSoundEnabled()) {
        update(view);
        return;
      }
      blocked = true; stream.pause();
    },
    visibility() { if (document.hidden) stream.pause(); else play(); }
  };
}
