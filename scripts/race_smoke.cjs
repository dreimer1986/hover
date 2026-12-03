const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    for(const course of [49,50])for(const retro of [false,true]){
      const page=await browser.newPage();
      await page.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
      await page.goto(process.env.HOVER_URL||'http://127.0.0.1:8781/play/modified/');
      if(course===50){
        await page.waitForFunction(()=>window.HoverCrafts?.list().some(e=>e.builtin));
        await page.selectOption('#modern-craft',await page.evaluate(()=>'custom_'+HoverCrafts.list().find(e=>e.builtin).hash));
      }
      await page.click('#enhanced-race');
      await page.selectOption('.race-track',String(course));
      await page.locator('.race-retro').setChecked(retro);
      await page.click('[data-section=race] button');
      await page.waitForSelector('#race-hud',{timeout:35000});
      const result=await page.evaluate(()=>{
        const game=Hover.router.currentView.game,hud=document.querySelector('#race-hud');
        const drone=game.world.drones[0].craft;
        if(drone.turnDrag!==game.craft.turnDrag||drone.drag!==game.craft.drag)throw Error('Solo rival handling mismatch');
        if(Hover.router.currentView.options.mazeId===50&&!game.scene.children.some(m=>m.geometry?.faces?.length===68&&m.material?.side===THREE.DoubleSide)){
          throw Error('Missing viaduct riser faces');
        }
        const pilot={craft:game.craft};
        HoverRace.driver(pilot,'hard');
        game.craftControllers[0].update=dt=>{pilot.update(dt);return true;};
        let peak=0;
        for(let i=0;i<35000;i++){
          game.updatePhysics(1/60);
          peak=Math.max(peak,game.world.getGroundHeightBelowPoint(game.craft.position));
          if(!hud.querySelector('button').hidden)return {time:i/60,peak,hud:hud.innerText};
        }
        throw Error('Unfinished '+hud.innerText+' '+JSON.stringify(game.craft.position));
      });
      console.log(course,retro,result);
      assert.match(result.hud,/1\/|2\/|3\//);
      if(course===50)assert(result.peak>=480);
      await page.close();
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
