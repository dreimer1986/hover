const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({locale:'de-DE',viewport:{width:1280,height:850}});
    await page.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
    await page.route(/\/arcade\.js(\?|$)/,async route=>{
      const response=await route.fetch();
      const hook='active={receive,use,driveBot};';
      await route.fulfill({response,body:(await response.text()).replace(hook,hook+
        "window.collectTestItem=kind=>{state.kinds[0]=kind;pickup(own,0);};")});
    });
    await page.goto(process.env.HOVER_URL);
    let background;
    for(const retro of [false,true]){
      if(retro)await page.click('#modern-retro');
      for(const mode of ['ctf','race','battle']){
        await page.evaluate(async({mode,retro})=>{
          HoverEnhanced.setWideDefault(false);
          if(mode==='ctf')await HoverEnhanced.start(retro);
          if(mode==='battle')await HoverMaps.startBattle(retro,61);
          if(mode==='race'){
            HoverEnhanced.startRace();
            document.querySelector('.race-items').checked=true;
            document.querySelector('.race-damage').checked=true;
            document.querySelector('#race-launch').click();
          }
        },{mode,retro});
        await page.waitForFunction(()=>Hover.router.currentView.playing);
        if(mode==='race')await page.waitForFunction(()=>HoverRace.driving);
        if(mode==='battle')await page.evaluate(()=>{
          for(const kind of ['pulse','spring','wall','spring'])collectTestItem(kind);
        });
        for(const wide of [false,true]){
          await page.evaluate(w=>HoverEnhanced.setWideDefault(w),wide);
          if(mode==='ctf'){
            assert.equal(await page.locator('#hud[data-flag-title],#battle-hud:visible,#race-hud:visible').count(),0);
            continue;
          }
          const side=!wide;
          const health=side?'#hud .arcade-energy-slot.own progress':'#'+mode+'-hud progress';
          await page.locator(health).first().waitFor();
          if(!wide && retro){
            for(const side of ['own','rival']){
              const slot=page.locator('#dash_top .arcade-energy-slot.'+side);
              const bar=await slot.locator('progress:visible').first().boundingBox(),field=await slot.boundingBox();
              assert(bar && bar.width>=field.width*.89 && bar.height>=15);
            }
          }else if(!wide){
            const dial=await page.locator('#dash-momentum').boundingBox();
            const bar=await page.locator(health).first().boundingBox();
            assert(bar.y>dial.y+dial.height*.74 && bar.y+bar.height<dial.y+dial.height);
          }else if(retro){
            assert(await page.locator('#'+mode+'-hud .arcade-energy.rival progress:visible').count()>0);
            assert.equal(await page.locator('.arcade-energy-slot progress:visible').count(),0);
          }
          const box=page.locator('#'+mode+'-hud');
          await box.waitFor();
          const surface=mode==='battle'?box.locator('.weapon-name'):box;
          const bg=await surface.evaluate(el=>getComputedStyle(el).backgroundColor);
          assert.equal(bg,background??=bg);
          assert.match(bg,/0\.48\)/);
          if(mode==='battle'){
            const icon=box.locator('.weapon-name img');
            await icon.evaluate(im=>im.decode());
            assert.equal(await icon.getAttribute('alt'),'Impuls');
            assert.equal(await box.locator('.weapon-name small').innerText(),'×14');
            assert.equal(await box.evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
            assert.doesNotMatch(await box.innerText(),/Feder|Wand/);
            assert.deepEqual(await page.evaluate(()=>{const c=Hover.router.currentView.game.craft;return [c.getSpringCount(),c.getWallCount()];}),[2,1]);
          }else assert.equal(await page.locator('#race-item-hud').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
          if(retro&&!wide)assert.equal(await page.locator('#dash_top').evaluate(el=>getComputedStyle(el).maskImage),'none');
          if(process.env.HOVER_SCREENSHOTS)await page.screenshot({path:process.env.HOVER_SCREENSHOTS+'/'+mode+'-'+retro+'-'+wide+'.png'});
        }
        if(mode==='battle'){
          const counts=await page.evaluate(()=>{
            const g=Hover.router.currentView.game,c=g.craft;
            c.placeWall();
            for(let i=0;i<30;i++)g.updatePhysics(1/60);
            c.velocity.y=0;c.jump();
            return [c.getSpringCount(),c.getWallCount()];
          });
          assert.deepEqual(counts,[1,0]);
        }
        await page.click('#hover-menu-toggle');await page.click('#hover-menu-items [data-game-home]');
        await page.waitForSelector('#enhanced-battle');
        await page.waitForFunction(retro=>HoverAudio.score.playing&&HoverAudio.score.file.endsWith(retro?'menu-retro.m4a':'/menu.m4a'),retro);
        await page.evaluate(()=>Hover.audio.stopAll()); // Late teardown from the previous GameView.
        await page.waitForTimeout(1400);
        assert(await page.evaluate(()=>HoverAudio.score.playing));
      }
    }
    console.log('PASS all cockpit variants, stacked utilities, shared opacity and menu music after teardown');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
