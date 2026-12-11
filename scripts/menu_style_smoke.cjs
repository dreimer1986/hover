const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({locale: 'en-US'});
    await page.addInitScript(() => sessionStorage.setItem('hover-input-ready', '1'));
    await page.goto(process.env.HOVER_URL);
    await page.click('#modern-retro');
    await page.reload();
    for (const retro of [true, false]) {
      if (!retro) await page.click('#modern-retro');
      assert.equal(await page.locator('#solo-retro').isChecked(), retro);
      assert.equal(await page.inputValue('#map-mode'), retro ? 'Retro' : 'Modern');
      assert.equal(await page.inputValue('#practice-mode'), retro ? 'retro' : 'modern');
      await page.click('#enhanced-race');
      assert.equal(await page.locator('#race-retro').isChecked(), retro);
      await page.locator('#race-picker').getByRole('button').last().click();
      await page.click('#enhanced-battle');
      const toggle = page.locator('#battle-retro');
      assert.equal(await toggle.isChecked(), retro);
      for (const style of [retro, !retro]) {
        await toggle.setChecked(style);
        const files = await page.locator('#battle-picker img').evaluateAll(async images => {
          await Promise.all(images.map(image => image.decode()));
          return images.map(image => image.src.split('/').pop());
        });
        assert.deepEqual(files, [51,52,53,54,55,59,61].map(id =>
          id + (style ? '-retro.webp' : '-modern.webp')));
      }
      await page.waitForFunction(track => HoverAudio.score.playing && HoverAudio.score.file.endsWith('/' + track + '.m4a'),
        retro ? 'menu-retro' : 'menu');
      await page.locator('#battle-picker').getByRole('button', {name:'Castle', exact:true}).click();
      await page.waitForFunction(() => Hover.router.currentView.playing);
      assert.deepEqual(await page.evaluate(() => [Hover.router.currentView.game.world.map.MazeId, !!Hover.retro]), [54,!retro]);
      await page.click('#hover-menu-toggle');
      await page.click('#hover-menu-items [data-game-home]');
      await page.waitForSelector('#enhanced-battle');
    }
    await page.click('#modern-retro');
    await page.click('#enhanced-multiplayer');
    await page.click('#mp-create');
    await page.waitForFunction(() => window.HoverMultiplayer.room?.retro);
    await page.click('#mp-discipline [value=battle]');
    const guest = await browser.newPage({locale:'en-US'});
    await guest.addInitScript(() => sessionStorage.setItem('hover-input-ready', '1'));
    await guest.goto(process.env.HOVER_URL);
    await guest.click('#enhanced-multiplayer');
    await guest.fill('#mp-code', await page.evaluate(() => HoverMultiplayer.room.code));
    await guest.click('#mp-join');
    for (const style of ['retro','modern']) {
      await page.selectOption('#mp-mode', style);
      for (const pilot of [guest,page]) {
        await pilot.waitForFunction(style => {
          const preview = document.querySelector('.mp-arena-preview');
          return !preview.hidden && preview.naturalWidth && preview.src.endsWith('/51-' + style + '.webp');
        }, style);
      }
    }
    await guest.close();
    console.log('PASS menu defaults, reload, music, 14 Battle previews and independent round graphics');
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode=1;});
