const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  fs = require('node:fs/promises');
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  });
  try {
    const p = await b.newPage({ locale: 'en-US' });
    await p.addInitScript(() => sessionStorage.setItem('hover-input-ready', '1'));
    await p.goto(process.env.HOVER_URL);
    await p.click('#enhanced-unlock');
    await p.click('#solo-options summary');
    await p.uncheck('#solo-bots');
    await p.click('#enhanced-race');await p.selectOption('.race-track', '62');
    await p.click('#race-launch');
    await p.waitForFunction(() => HoverRace.driving);
    await p.evaluate(() => {
      const g = Hover.router.currentView.game,
        pilot = { craft: g.craft };
      HoverRace.driver(pilot, 'hard');
      g.craftControllers[0].update = (dt) => {
        pilot.update(dt);
        return true;
      };
      for (let i = 0; i < 35000 && !g.craft.raceFinished; i++) g.updatePhysics(1 / 60);
      if (!g.craft.raceFinished) throw Error('Pilot did not finish');
    });
    await p.locator('#race-hud > button').click();
    await p.evaluate(() => HoverEnhanced.openSection('ghosts'));
    const panel = p.locator('[data-section=ghosts]');
    await p.waitForFunction(() => document.querySelector('[data-section=ghosts] select').options.length > 0);
    const dl = p.waitForEvent('download');
    await panel.locator('[data-do=export]').click();
    const file = await (await dl).path();
    const data = JSON.parse(await fs.readFile(file));
    assert(data.samples.length > 300);
    await panel
      .locator('input')
      .setInputFiles({
        name: 'run.ghost.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(data)),
      });
    await p.waitForFunction(
      () => document.querySelector('[data-section=ghosts] select').options.length === 2,
    );
    await panel.locator('[data-do=watch]').click();
    await panel.locator('canvas').waitFor({ state: 'visible' });
    await p.reload();
    await p.waitForFunction(
      () => document.querySelector('[data-section=ghosts] select').options.length === 2,
    );
    console.log(
      'PASS actual time trial, recorded samples',
      data.samples.length,
      'export, import, replay, reload',
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
