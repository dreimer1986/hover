const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({locale:'en-US'});
    await page.addInitScript(() => sessionStorage.setItem('hover-input-ready','1'));
    await page.goto(process.env.HOVER_URL);
    await page.click('#modern-retro');
    await page.click('#hover-menu-toggle');
    await page.click('#modern-settings');
    await page.check('#retro-multiwindow');
    await page.click('#hover-settings [data-command=resume]');
    await page.evaluate(() => {window.originalOpen=window.open;window.open=()=>null;});
    await page.click('#modern-play');
    assert.match(await page.locator('.retro-alert').innerText(),/Allow pop-ups/);
    await page.click('.retro-alert button');
    await page.evaluate(() => {window.open=window.originalOpen;});
    for(const mode of ['battle','race','flags']){
      if(mode==='battle')await page.click('#enhanced-battle');
      if(mode==='race'){
        await page.click('#enhanced-race');
        await page.selectOption('#race-laps','5');
      }
      const [game]=await Promise.all([page.waitForEvent('popup'),page.click({
        battle:'#battle-picker button:has(img)',race:'#race-launch',flags:'#modern-play'
      }[mode])]);
      game.on('pageerror',err=>console.error(err.message));
      await game.waitForFunction(()=>window.Hover?.router?.currentView?.playing);
      assert.equal(await page.locator('#hover-window-desktop').isVisible(),true);
      assert.equal(await page.evaluate(()=>HoverAudio.score.playing),false);
      if(mode==='race')assert.equal(await game.evaluate(()=>Hover.router.currentView.options.raceLaps),5);
      const opts=game.locator('.retro-game-menu details').filter({has:game.getByText('Options',{exact:true})});
      await opts.locator('summary').click();
      const [settings]=await Promise.all([game.waitForEvent('popup'),opts.getByText('Settings …').click()]);
      await settings.locator('input').first().fill('0.5');
      assert.equal(await game.evaluate(()=>HoverPreferences.values.music),0.5);
      assert.equal(await game.evaluate(()=>HoverEnhanced.isPaused(Hover.router.currentView.game)),false);
      await settings.close();
      await game.setViewportSize({width:1150,height:840});
      if(mode==='flags'){
        const respawn=await game.evaluate(()=>{
          const w=Hover.router.currentView.game.world,pod=w.pods[0],at=pod.location.clone();
          pod.remove();w.pods.splice(w.pods.indexOf(pod),1);
          const count=()=>w.pods.filter(p=>p.location.distanceTo(at)<1).length;
          for(let i=0;i<29;i++)w.update(.1);
          const before=count();w.update(.11);return [before,count()];
        });
        assert.deepEqual(respawn,[0,1]);
      }
      if(mode==='race'){
        await game.getByText('Game',{exact:true}).click();
        await game.locator('.retro-game-menu').getByText('Main menu').click();
      }else await game.close();
      await page.waitForSelector('#hover-window-desktop',{state:'hidden'});
      await page.waitForFunction(()=>HoverAudio.score.playing);
    }
    console.log('PASS blocked popup, all three detached modes, settings, menu return and CTF item respawn');
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exit(1);});
