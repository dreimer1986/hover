const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    for(const mobile of [false,true]){
      const p=await browser.newPage({locale:mobile?'de-DE':'en-US',viewport:mobile?{width:393,height:852}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile});
      const errors=[];p.on('pageerror',e=>errors.push(e.message));
      await p.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
      await p.goto(process.env.HOVER_URL||'http://127.0.0.1:8776/play/modified/');
      const group=button=>p.locator('.solo-mode').filter({has:p.locator(button)});
      const race=p.locator('#race-picker'),ctf=group('#modern-play');
      assert(await race.isHidden());
      await p.click('#enhanced-unlock');
      await ctf.locator('select').selectOption('46');

      assert.equal(await group('#enhanced-battle').locator('select').count(),0);
      await group('#enhanced-race').locator('select').selectOption('49');
      await p.click('#modern-retro');
      assert(await p.locator('html').evaluate(el=>el.classList.contains('retro-menu')));
      await p.click('#enhanced-battle');await p.locator('#battle-picker > button').click();
      await p.click('#hover-menu-toggle');await p.click('#modern-settings');
      await p.getByRole('button',{name:'OK',exact:true}).click();

      async function launch(button,maze){
        await p.click(button);
        if(button==='#enhanced-race'){assert.equal(await p.locator('.race-track').inputValue(),'49');await p.check('.race-items');await p.click('#race-launch');}
        if(button==='#enhanced-battle')await p.locator('#battle-picker div button').nth(3).click();
        await p.waitForFunction(()=>Hover.router.currentView.playing);
        const opts=await p.evaluate(()=>{const v=Hover.router.currentView;return [v.game.world.map.MazeId,v.options.raceItems];});
        assert.equal(opts[0],maze);
        if(button==='#enhanced-race')assert.equal(opts[1],true);
        await p.click('#hover-menu-toggle');await p.click('#hover-menu-items [data-game-home]');
        await p.locator('#enhanced-race').waitFor();
      }
      await launch('#modern-play',46);await launch('#enhanced-race',49);await launch('#enhanced-battle',54);
      await p.reload();await p.click('#enhanced-race');assert.equal(await p.locator('.race-track').inputValue(),'49');await race.getByRole('button').last().click();
      await p.click('#enhanced-unlock');
      await p.click('#enhanced-race');assert(await p.locator('.race-track').isHidden());await race.getByRole('button').last().click();
      await launch('#modern-play',44);
      assert.deepEqual(errors,[]);await p.close();console.log('PASS',mobile?'mobile DE':'desktop EN','items, independent map starts, reload and cheat lock');
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
