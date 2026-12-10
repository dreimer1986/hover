const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  });
  try {
    const p = await b.newPage();
    await p.addInitScript(() => sessionStorage.setItem('hover-input-ready', '1'));
    await p.goto(process.env.HOVER_URL);
    await p.click('#enhanced-battle');
    await p.selectOption('#battle-bots', '2');
    await p.getByRole('button', { name: 'Neon Battle Arena', exact: true }).click();
    await p.waitForSelector('#battle-hud');
    const stats = await p.evaluate(() => {
      const g = Hover.router.currentView.game,
        w = g.world,
        p = g.craft,
        r = w.drones[0].craft,
        third = w.drones[1].craft;
      for (const d of w.drones) d.update = () => {};
      const tick = (n) => {
        for (let i = 0; i < n; i++) g.updatePhysics(1 / 60);
      };
      tick(1);
      const plasma = g.scene.children.find(
        (m) =>
          m.userData.kind === 'plasma' && m.position.z === 16384 && [14168, 19624].includes(m.position.x),
      );
      p.position.copy(plasma.position);
      p.position.y = 96;
      tick(1);
      third.position.set(18200, 96, 16384);
      r.position.set(15600, 96, 16384);
      p.position.set(14500, 96, 16384);
      p.angle = -Math.PI / 2;
      for (let j = 0; j < 3; j++) {
        p.fire();
        tick(100);
      }
      if (r.health !== 0) throw Error('Target alive ' + r.health);
      r.position.set(17950, 96, 16384);
      tick(120);
      const once = third.health;
      tick(90);
      return [once, third.health, r.health, p.health];
    });
    assert.deepEqual(stats, [66, 66, 0, 100]);
    console.log('PASS single-use 34 HP drone, same pilot remains eliminated');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
