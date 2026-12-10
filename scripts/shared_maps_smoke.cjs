const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  const pages=[],errors=[];
  try{
    for(const name of ['Host','Guest']){
      const p=await browser.newPage({locale:'en-US'});pages.push(p);
      p.on('pageerror',e=>errors.push(e.message));
      await p.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
      await p.goto(process.env.HOVER_URL||'http://127.0.0.1:8796/play/modified/');
    }
    const [host,guest]=pages;
    const library=()=>host.evaluate(()=>HoverEnhanced.openSection('maps'));
    await library();await host.click('#map-depot');await host.waitForFunction(()=>HoverMaps.list().length);
    for(const id of [56,57,58]){
      await host.selectOption('#map-game',String(id));await host.click('#map-play');
      await host.waitForFunction(id=>Hover.router.currentView.playing&&Hover.router.currentView.game.world.map.MazeId===id,id);
      await host.evaluate(()=>HoverEnhanced.showHome());await library();
    }
    await host.selectOption('#map-game','57');await host.click('#map-share');await host.click('#mp-create');
    await host.waitForFunction(()=>HoverMultiplayer.room?.maze===57);
    const code=await host.evaluate(()=>HoverMultiplayer.room.code);
    async function join(){
      await guest.evaluate(()=>HoverEnhanced.openSection('multiplayer'));
      await guest.fill('#mp-code',code);await guest.click('#mp-join');
      await host.waitForFunction(()=>HoverMultiplayer.room?.players.length===2);
    }
    await join();
    const samples=[];
    for(const id of [57,58,56]){
      if(id!==57){
        await library();await host.selectOption('#map-game',String(id));await host.selectOption('#map-mode',id===58?'Retro':'Modern');
        await host.click('#map-share');
      }
      await guest.waitForFunction(id=>HoverMultiplayer.room?.maze===id,id);
      for(const p of pages)await p.click('#mp-ready');
      await host.click('#mp-begin');
      for(const p of pages)await p.waitForFunction(id=>Hover.router.currentView.playing&&HoverMultiplayer.game?.connected&&HoverMultiplayer.game.world.map.MazeId===id,id);
      const signature=await guest.evaluate(()=>{
        const world=HoverMultiplayer.game.world;
        const material=[...world.statics1,...world.statics2].find(m=>m.texture.name==='mat_brick');
        if(!material)throw Error('Missing custom wall texture');
        return material.texture.image.toDataURL();
      });
      samples.push(signature);
      assert.equal(await guest.evaluate(()=>HoverMaps.list().length),0);
      if(id!==56){
        await guest.evaluate(()=>HoverMultiplayer.leave());
        await host.waitForFunction(()=>HoverMultiplayer.room.phase==='waiting');
        await join();
      }
    }
    assert.equal(samples[0],samples[2]);assert.notEqual(samples[0],samples[1]);assert.deepEqual(errors,[]);
    console.log('PASS three local and three shared modes, guest transfer, Modern and Retro surface materials');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
