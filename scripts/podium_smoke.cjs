const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try {
    for (const retro of [false,true]) {
      const page = await browser.newPage({locale:'en-US',viewport:{width:1280,height:800}});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
      await page.goto(process.env.HOVER_URL||'http://127.0.0.1:8776/play/modified/');
      await page.click('#solo-options summary');
      await page.locator('#solo-retro').setChecked(retro);
      await page.uncheck('#solo-bots');
      await page.evaluate(()=>document.querySelector('#modern-wide').click());
      await page.click('#enhanced-race');await page.click('#race-launch');
      for(const id of [49,50,60]){
        await page.waitForFunction(id=>Hover.router.currentView.options.mazeId===id && Hover.router.currentView.playing,id);
        await page.evaluate(()=>{HoverRace.advance(100,31);Hover.router.currentView.game.updatePhysics(.016);});
      }
      const result=page.locator('#hud .hover-ceremony');
      await result.waitFor();
      assert.equal(await result.locator('.place-1 strong').innerText(),'You · 3');
      assert.deepEqual(await result.locator('tbody tr td:first-child').allTextContents(),['Switchback Circuit','Skyline Viaduct','Tidal Power Station']);
      assert.equal(await result.evaluate(e=>e.classList.contains('podium-retro')),retro);
      await page.waitForFunction(()=>document.querySelector('.hover-podium img')?.naturalWidth>0);
      if(retro)assert.equal(await result.locator('img').evaluate(e=>e.naturalWidth),64);
      await page.locator('#race-hud > button').click();
      await page.click('#enhanced-battle');
      assert.equal(await page.locator('#battle-picker img').count(),7);
      await page.locator('#battle-picker > button').click();
      if(!await page.locator('#solo-options').evaluate(e=>e.open))await page.click('#solo-options summary');
      await page.check('#solo-bots');await page.click('#enhanced-battle');
      await page.getByRole('button',{name:'Freight Yard',exact:true}).click();
      await page.waitForFunction(()=>Hover.router.currentView.playing);
      const geometry=await page.evaluate(()=>{
        const game=Hover.router.currentView.game,w=game.world,bot=w.drones[0].craft;
        return [w.map.MazeId,w.customNavigation.nodes.length,bot.customMeshInstalled,
          w.map.ArcadePods.every(p=>w.customNavigation.route(bot.position,new THREE.Vector3(p.X,p.Y,p.Z))?.length>0),
          !!w.customNavigation.route(bot.position,game.craft.position)];
      });
      assert.equal(geometry[0],61);assert(geometry[1]>0);assert.deepEqual(geometry.slice(2),[true,true,true]);
      assert.deepEqual(errors,[]);await page.close();
    }
    console.log('PASS solo series, classic podium, portraits, battle picker and Freight Yard navigation in both styles');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
