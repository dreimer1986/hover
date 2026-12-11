const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
    await page.goto(process.env.HOVER_URL);
    await page.waitForSelector('#enhanced-race');
    for(const [id,retro] of [[49,true],[49,false],[50,false]]){
      await page.evaluate(async ([id,retro])=>{
        Hover.retro=retro;
        await new Promise(resolve=>Hover.audio.loadSounds(resolve));
        Hover.router.setCurrentView(new Hover.views.GameView({mazeId:id,retro,raceBot:true,
          retailHandling:true,raceLaps:3,craftProfile:Hover.Profiles.Easy}));
      },[id,retro]);
      await page.waitForFunction(()=>Hover.router.currentView?.playing);
      const state=await page.evaluate(()=>{
        const game=Hover.router.currentView.game,world=game.world;
        const bot=world.drones[0],craft=game.craft;
        // Put a rival below an actual road tile, as seen from the spectator camera.
        bot.craft.position.y=-640;
        bot.update(1/60);
        const floor=world.getGroundHeightBelowPoint(bot.craft.position);
        const positions=[];
        const first=game.drawPart1;
        game.drawPart1=function(dt){positions.push(game.camera.position.z);return first.call(this,dt);};
        craft.retailTime=0;craft.angle=0;craft.velocity.set(0,0,-800);
        HoverRetailDriving.update(craft,.05,0,1);
        const end=craft.position.clone();
        for(let i=0;i<5;i++){
          HoverRetailDriving.update(craft,.008,0,1);
          game.draw(.008);
          if(!craft.position.equals(end))throw Error('Draw changed simulation position');
        }
        game.drawPart1=first;
        return {floor,botY:bot.craft.position.y,positions,buffers:world.statics1.filter(s=>s.buffer).map(s=>s.gl.isBuffer(s.buffer)),
          background:game.bg.material.map.image.src,retro:document.body.classList.contains('view-retro')};
      });
      assert.equal(state.retro,retro);assert.equal(state.background.includes('/Retro/'),retro);
      assert(state.floor>=0&&state.botY>state.floor);
      assert(state.buffers.length&&state.buffers.every(Boolean));
      assert(state.positions.every((z,i)=>!i||z<state.positions[i-1]));
      console.log(id,retro?'Retro':'Modern','road buffers',state.buffers.length,'bot height',state.botY,'camera',state.positions);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
