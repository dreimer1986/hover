const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader']});
  try {
    for (const mode of ['modern', 'retro']) {
      const page = await browser.newPage({locale:'en-US'});
      await page.addInitScript(() => sessionStorage.setItem('hover-input-ready','1'));
      await page.goto(process.env.HOVER_URL);
      await page.waitForSelector('#modern-play');
      if (mode === 'retro') await page.click('#modern-retro');
      await page.keyboard.type('ibmab');
      assert.equal(await page.locator('#credits-visit').count(), 0);
      await page.keyboard.down('Control');
      for (const key of 'ibmab') await page.keyboard.press(key);
      await page.keyboard.up('Control');
      const gallery = page.frameLocator('#credits-visit iframe');
      await gallery.getByText('Arrow keys to drive', {exact:false}).waitFor();
      assert.equal(await gallery.locator('body').evaluate(el => el.classList.contains('modern')), mode === 'modern');
      const portraits=await gallery.locator('body').evaluate(async()=>{
        const {portraits}=await (await fetch('room.json')).json();
        return [new Set(portraits.map(p=>p.texture)).size,new Set(portraits.map(p=>p.segment.join(','))).size];
      });
      assert.deepEqual(portraits,[19,19]);
      const canvas = gallery.locator('canvas').first();
      const before = await canvas.evaluate(el => el.toDataURL());
      await page.keyboard.down('ArrowLeft');
      await page.waitForTimeout(300);
      await page.keyboard.up('ArrowLeft');
      assert.notEqual(await canvas.evaluate(el => el.toDataURL()), before);
      await page.keyboard.press('Escape');
      await page.locator('#credits-visit').waitFor({state:'detached'});
      assert.equal(await page.evaluate(() => Hover.router.currentView.id), 'homeView');
      await page.close();
      console.log('PASS credits visit in ' + mode);
    }
  } finally { await browser.close(); }
})().catch(err => {console.error(err); process.exitCode = 1;});
