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
      const race=group('#enhanced-race'),ctf=group('#modern-play'),battle=group('#enhanced-battle');
      await race.locator('input').check();
      await p.click('#enhanced-unlock');
      await ctf.locator('select').selectOption('46');
      await race.locator('select').selectOption('49');
      await battle.locator('select').selectOption('54');
      async function launch(button,maze){
        await p.click(button);
        if(button==='#enhanced-battle')await p.locator('#battle-picker button:focus').click();
        await p.waitForFunction(()=>Hover.router.currentView.playing);
        const opts=await p.evaluate(()=>{const v=Hover.router.currentView;return [v.game.world.map.MazeId,v.options.raceItems];});
        assert.equal(opts[0],maze);
        if(button==='#enhanced-race')assert.equal(opts[1],true);
        await p.evaluate(()=>HoverEnhanced.showHome());
        await race.locator('input').waitFor();
      }
      await launch('#modern-play',46);await launch('#enhanced-race',49);await launch('#enhanced-battle',54);
      await p.reload();await race.locator('select').waitFor();assert.equal(await race.locator('select').inputValue(),'49');
      await p.click('#enhanced-unlock');
      assert.equal(await race.locator('select').count(),0);
      await launch('#modern-play',44);
      assert.deepEqual(errors,[]);await p.close();console.log('PASS',mobile?'mobile DE':'desktop EN','items, independent map starts, reload and cheat lock');
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
