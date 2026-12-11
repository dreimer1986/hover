/* Time-trial recordings are independent of scores. Imports never write a record. */
(function () {
  'use strict';
  const t = (de, en) => (hoverLocale.lang === 'de' ? de : en);
  const section = document.createElement('section');
  section.innerHTML = `<label>${t('Geisterfahrt', 'Ghost run')} <select></select></label>
    <button data-do="watch">${t('Ansehen', 'Watch')}</button>
    <button data-do="export">Export</button><button data-do="delete">${t('Löschen', 'Delete')}</button><label>Import <input type="file" accept=".json"></label>
    <p role="status"></p><canvas width="640" height="360" hidden style="max-width:100%;height:auto"></canvas>`;
  HoverEnhanced.registerSection('ghosts', t('Geisterfahrten', 'Ghost runs'), section);
  const select = section.querySelector('select'),
    status = section.querySelector('p'),
    canvas = section.querySelector('canvas');
  const db = new Promise((resolve, reject) => {
    const req = indexedDB.open('hover-race-ghosts', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('runs', { keyPath: 'key' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  async function access(mode, action) {
    const store = await db;
    return new Promise((resolve, reject) => {
      const tx = store.transaction('runs', mode),
        req = action(tx.objectStore('runs'));
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = tx.onerror = () => reject(tx.error);
    });
  }
  async function refresh(key) {
    const keys = await access('readonly', (s) => s.getAllKeys());
    select.replaceChildren(...keys.map((k) => new Option(k.split(' · ').slice(0, 2).join(' · '), k)));
    const chosen = key || localStorage.getItem('hover-selected-ghost');
    if (keys.includes(chosen)) select.value = chosen;
    if (key) localStorage.setItem('hover-selected-ghost', key);
  }
  select.onchange = () => localStorage.setItem('hover-selected-ghost', select.value);
  function validate(r) {
    if (
      r?.format !== 'hover-ghost' ||
      r.version !== 1 ||
      typeof r.category !== 'string' ||
      r.category.length > 300 ||
      typeof r.track !== 'string' ||
      r.track.length > 80 ||
      !Number.isFinite(r.time) ||
      r.time <= 0 ||
      r.time > 7200 ||
      !Array.isArray(r.samples) ||
      r.samples.length < 2 ||
      r.samples.length > 75000
    )
      throw Error(t('Ungültige Geisterfahrt', 'Invalid ghost run'));
    let prev = -1;
    for (const row of r.samples) {
      if (
        !Array.isArray(row) ||
        row.length !== 5 ||
        !row.every(Number.isFinite) ||
        row[0] <= prev ||
        row[0] < 0 ||
        row.slice(1).some((n) => Math.abs(n) > 1000000)
      )
        throw Error(t('Ungültige Fahrdaten', 'Invalid samples'));
      prev = row[0];
    }
    if (Math.abs(prev - r.time) > 0.25 || r.samples[0][0] > 0.25)
      throw Error(t('Unvollständige Fahrt', 'Incomplete run'));
    return {
      format: r.format,
      version: 1,
      category: r.category,
      track: r.track,
      time: r.time,
      samples: r.samples,
    };
  }
  async function save(r, imported) {
    const data = validate(r),
      key = (imported ? '↥ ' : '') + r.track + ' · ' + r.time.toFixed(2) + ' s · ' + r.category;
    await access('readwrite', (s) => s.put({ key, data }));
    await refresh(imported ? key : null);
  }
  const selected = async () => (await access('readonly', (s) => s.get(select.value)))?.data;
  section.querySelector('[data-do=delete]').onclick = async () => {
    if (!select.value) return;
    await access('readwrite', (s) => s.delete(select.value));
    canvas.hidden = true;
    await refresh();
  };
  section.querySelector('input').onchange = async (e) => {
    try {
      const file = e.target.files[0];
      if (!file) return;
      if (file.size > 7000000) throw Error('7 MB max');
      await save(JSON.parse(await file.text()), true);
      status.textContent = t('Importiert', 'Imported');
    } catch (error) {
      status.textContent = error.message;
    } finally {
      e.target.value = '';
    }
  };
  section.querySelector('[data-do=export]').onclick = async () => {
    const r = await selected();
    if (!r) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(r)], { type: 'application/json' })),
      a = document.createElement('a');
    a.href = url;
    a.download = 'Hover-' + r.track.replace(/[^\w-]/g, '-') + '.ghost.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  let replay = 0;
  section.querySelector('[data-do=watch]').onclick = async () => {
    const r = await selected();
    if (!r) return;
    cancelAnimationFrame(replay);
    const rows = r.samples,
      bounds = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [, x, , z] of rows) {
      bounds[0] = Math.min(bounds[0], x);
      bounds[1] = Math.max(bounds[1], x);
      bounds[2] = Math.min(bounds[2], z);
      bounds[3] = Math.max(bounds[3], z);
    }
    const scale = Math.min(
      592 / Math.max(1, bounds[1] - bounds[0]),
      304 / Math.max(1, bounds[3] - bounds[2]),
    );
    const x = (n) => 320 + (n - (bounds[0] + bounds[1]) / 2) * scale,
      z = (n) => 180 + (n - (bounds[2] + bounds[3]) / 2) * scale;
    const path = new Path2D();
    rows.forEach((v, i) => path[i ? 'lineTo' : 'moveTo'](x(v[1]), z(v[3])));
    const ctx = canvas.getContext('2d');
    canvas.hidden = false;
    let i = 0;
    const start = performance.now();
    function draw(now) {
      if (!canvas.getClientRects().length) return;
      const seconds = Math.min(r.time, (now - start) / 1000);
      while (i + 1 < rows.length && rows[i + 1][0] <= seconds) i++;
      ctx.fillStyle = '#132232';
      ctx.fillRect(0, 0, 640, 360);
      ctx.strokeStyle = '#75b5bd';
      ctx.lineWidth = 4;
      ctx.stroke(path);
      ctx.save();
      ctx.translate(x(rows[i][1]), z(rows[i][3]));
      ctx.rotate(-rows[i][4]);
      ctx.fillStyle = '#ffd16a';
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(6, 7);
      ctx.lineTo(-6, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#fff';
      ctx.font = '16px sans-serif';
      ctx.fillText(seconds.toFixed(2) + ' s / ' + r.time.toFixed(2) + ' s', 12, 22);
      if (seconds < r.time) replay = requestAnimationFrame(draw);
    }
    replay = requestAnimationFrame(draw);
  };
  window.HoverGhosts = {
    list: () => access('readonly', store => store.getAll()),
    session(game, category, track) {
      let rows = [],
        previous = null,
        index = 0,
        closed = false;
      const material = new THREE.MeshBasicMaterial({
        color: 0x7fefff,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      });
      const geometry =
        game.chaseMesh?.geometry || Hover.Editor.schemeLoader.models[game.craftProfile.modelName]?.geometry;
      const ghost = geometry ? new THREE.Mesh(geometry, material) : null;
      if (ghost) {
        ghost.visible = false;
        game.scene.add(ghost);
      }
      (async () => {
        const keys = await access('readonly', (s) => s.getAllKeys());
        const matches = keys.filter((k) => k.endsWith(' · ' + category));
        const chosen = localStorage.getItem('hover-selected-ghost');
        const key = matches.includes(chosen)
          ? chosen
          : matches.sort((a, b) => parseFloat(a.split(' · ')[1]) - parseFloat(b.split(' · ')[1]))[0];
        if (key && !closed) previous = (await access('readonly', (s) => s.get(key)))?.data;
      })().catch(() => {});
      return {
        sample(time, finish = false) {
          if (!rows || time > 7200) {
            rows = null;
            return;
          }
          if (!rows.length || time - rows.at(-1)[0] >= 0.1 || (finish && time > rows.at(-1)[0])) {
            const c = game.craft;
            rows.push(
              [time, c.position.x, c.position.y, c.position.z, c.angle].map(
                (v) => Math.round(v * 1000) / 1000,
              ),
            );
          }
          if (ghost && previous) {
            const frames = previous.samples;
            while (index + 1 < frames.length && frames[index + 1][0] <= time) index++;
            const a = frames[index],
              b = frames[index + 1] || a,
              f = Math.max(0, Math.min(1, (time - a[0]) / (b[0] - a[0] || 1)));
            ghost.visible = time <= previous.time;
            ghost.position.set(
              a[1] + (b[1] - a[1]) * f,
              a[2] - 60 + (b[2] - a[2]) * f,
              a[3] + (b[3] - a[3]) * f,
            );
            ghost.rotation.y = a[4] + Math.atan2(Math.sin(b[4] - a[4]), Math.cos(b[4] - a[4])) * f;
          }
        },
        finish(time) {
          if (rows?.length > 1)
            save({ format: 'hover-ghost', version: 1, category, track, time, samples: rows }, false).catch(
              (e) => (status.textContent = e.message),
            );
          rows = null;
        },
        close() {
          closed = true;
          if (ghost) game.scene.remove(ghost);
          material.dispose();
        },
      };
    },
  };
  refresh().catch((e) => (status.textContent = e.message));
})();
