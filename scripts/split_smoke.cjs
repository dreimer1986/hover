const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  });
  const base = process.env.HOVER_URL,
    errors = [];
  try {
    async function device(prefix) {
      const page = await browser.newPage({ locale: 'en-US', viewport: { width: 1440, height: 900 } });
      await page.addInitScript(() => {
        window.testPad = {
          connected: true,
          mapping: 'standard',
          index: 0,
          id: 'Test pad',
          axes: [0, 0],
          buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
        };
        Object.defineProperty(navigator, 'getGamepads', { value: () => [window.testPad] });
      });
      page.on('pageerror', (err) => errors.push(err.message));
      if(prefix==='South'){
        await page.goto(base);
        await page.evaluate(()=>document.querySelector('#input-start button')?.click());
        await page.click('#hover-menu-toggle');await page.click('#modern-settings');
        await page.click('#hover-bindings summary');await page.getByRole('button',{name:'WASD',exact:true}).click();
      }
      await page.goto(new URL('split.html', base).href);
      if(prefix==='North'){
        const devices=page.locator('#seats select');
        await devices.nth(0).selectOption('0');assert.equal(await devices.nth(1).inputValue(),'keyboard');
        await devices.nth(1).selectOption('0');assert.equal(await devices.nth(0).inputValue(),'keyboard');
      }
      if(prefix==='South')await page.locator('#seats select').nth(1).selectOption('keyboard');
      const names = page.locator('fieldset input');
      await names.nth(0).fill(prefix + ' One');
      await names.nth(1).fill(prefix + ' Two');
      await page.click('#start');
      await page.waitForFunction(
        () => frames.length === 2 && frames[1].HoverEnhanced?.sectionOpen === 'multiplayer',
      );
      return [page, ...page.frames().slice(1)];
    }
    const [page, host, partner] = await device('North');
    await host.click('#mp-create');
    await partner.waitForFunction(() => HoverMultiplayer.room?.players.length === 2);
    assert.deepEqual(await partner.evaluate(() => HoverMultiplayer.room.players.map((p) => p.name)), [
      'North One',
      'North Two',
    ]);
    const code = await host.evaluate(() => HoverMultiplayer.room.code);
    await host.click('#mp-discipline [value=battle]');
    await host.evaluate(() => HoverMultiplayer.arcade('configureBots', 1, 1, 'normal'));
    await partner.waitForFunction(() => HoverMultiplayer.room?.players.length === 4);
    await partner.click('#mp-ready');
    await host.click('#mp-ready');
    await host.click('#mp-begin');
    for (const frame of [host, partner]) await frame.waitForFunction(() => HoverMultiplayer.game?.connected);
    assert.equal(await host.evaluate(() => HoverMultiplayer.room.players.filter((p) => p.bot).length), 2);
    await page.bringToFront();
    await host.evaluate(() => window.focus());
    await partner.waitForFunction(() => HoverEnhanced.inputMode() === 'controller');
    await page.evaluate(()=>{testPad.axes[1]=-.59;});
    await partner.waitForFunction(()=>{const thrust=HoverMultiplayer.game.craft.lastEngine;return thrust>.4&&thrust<.6;});
    await page.evaluate(()=>{testPad.axes[1]=0;});
    const before = await partner.evaluate(() => HoverMultiplayer.game.craft.position.toArray());
    await page.evaluate(() => {
      testPad.axes[1] = -1;
    });
    await partner.waitForFunction((pos) => {
      const p = HoverMultiplayer.game.craft.position;
      return Math.hypot(p.x - pos[0], p.z - pos[2]) > 30;
    }, before);
    await page.evaluate(() => {
      testPad.axes[1] = 0;
    });
    assert.equal(await host.evaluate(() => HoverEnhanced.inputMode()), 'off');
    const hostBefore = await host.evaluate(() => HoverMultiplayer.game.craft.position.toArray());
    await page.keyboard.down('ArrowUp');
    try {
      await host.waitForFunction((pos) => {
        const p = HoverMultiplayer.game.craft.position;
        return Math.hypot(p.x - pos[0], p.z - pos[2]) > 30;
      }, hostBefore);
    } finally {
      await page.keyboard.up('ArrowUp');
    }
    // End just this test round with a host snapshot accepted by the real server.
    await host.evaluate(async () => {
      // Drain the host's periodic snapshot before supplying the fixture.
      HoverMultiplayer.game.updatePhysics=()=>{};
      await new Promise(resolve=>setTimeout(resolve,300));
      const mp = HoverMultiplayer,
        pilots = Object.fromEntries(
          mp.room.players.map((p, i) => [
            p.id,
            {
              health: i ? 0 : 100,
              rank: i ? i + 1 : null,
              kind: null,
              utility: null,
              ammo: 0,
              shield: 0,
              jumps: 0,
              speed: 1,
              speedTime: 0,
              pickups: 0,
              hits: 0,
              blocks: 0,
            },
          ]),
        );
      await mp.arcade('arcadeFrame', { pilots, kinds: [], shots: [], walls: [] });
      await mp.arcade('battleWinner', mp.playerId);
    });
    await page.waitForSelector('dialog[open] .hover-ceremony');
    assert.equal(await page.locator('.hover-ceremony').count(), 1);
    await page.locator('dialog button').click();
    await host.evaluate(() => HoverMultiplayer.arcade('configureBots', 0, 0, 'normal'));
    const [shared, guest, guestPartner] = await device('South');
    await guest.fill('#mp-code', code);
    await guest.click('#mp-join');
    await guestPartner.waitForFunction(() => HoverMultiplayer.room?.players.length === 4);
    const solo = await browser.newPage();
    await solo.addInitScript(() => sessionStorage.setItem('hover-input-ready', '1'));
    await solo.goto(base);
    await solo.click('#enhanced-multiplayer');
    await solo.fill('#mp-name', 'Solo');
    await solo.fill('#mp-code', code);
    await solo.click('#mp-join');
    await host.waitForFunction(() => HoverMultiplayer.room.players.length === 5);
    assert.equal(new Set(await host.evaluate(() => HoverMultiplayer.room.players.map((p) => p.id))).size, 5);
    await host.click('#mp-discipline [value=race]');
    await host.selectOption('#mp-rotation', '62,63,64,65');
    for (const frame of [partner, guest, guestPartner, solo, host]) await frame.click('#mp-ready');
    await host.click('#mp-begin');
    for (const frame of [host, partner, guest, guestPartner, solo])
      await frame.waitForFunction(
        () => HoverMultiplayer.game?.connected && HoverMultiplayer.room.maze === 62,
      );
    await shared.bringToFront();await guest.evaluate(()=>window.focus());
    await guest.waitForFunction(()=>HoverRace.driving);
    const positions=await Promise.all([guest,guestPartner].map(f=>f.evaluate(()=>HoverMultiplayer.game.craft.position.toArray())));
    await shared.keyboard.down('KeyW');await shared.keyboard.down('ArrowUp');
    try{
      await Promise.all([guest,guestPartner].map((f,i)=>f.waitForFunction(pos=>{
        const p=HoverMultiplayer.game.craft.position;return Math.hypot(p.x-pos[0],p.z-pos[2])>30;
      },positions[i])));
    }finally{await shared.keyboard.up('KeyW');await shared.keyboard.up('ArrowUp');}
    assert.deepEqual(errors, []);
    console.log(
      'PASS private split battle with two bots, shared podium, five independent pilots on three devices in Original Cup',
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
