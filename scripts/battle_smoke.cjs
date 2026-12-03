const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    for(const retro of [false,true]){
      const page=await browser.newPage({locale:'en-US'}),errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      await page.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
      await page.goto(process.env.HOVER_URL||'http://127.0.0.1:8787/play/modified/');
      assert(await page.locator('#battle-hud').isHidden());
      await page.click('#enhanced-battle');
      await page.locator('[data-section=battle] input').setChecked(retro);
      await page.click('[data-section=battle] button');
      await page.waitForSelector('#battle-hud');
      const result=await page.evaluate(retro=>{
        const g=Hover.router.currentView.game,w=g.world,drone=w.drones[0],player=g.craft,rival=drone.craft;
        const tick=n=>{for(let i=0;i<n;i++)g.updatePhysics(1/60);};
        const hud=document.querySelector('#battle-hud');
        if(!retro){
          drone.update=()=>{};
          function collect(x,z){const pod=w.pods.find(p=>p.location.x===x&&p.location.z===z);player.position.copy(pod.location);tick(1);}
          collect(14168,16384);
          if(!hud.innerText.includes('Pulse × 14'))throw Error('Missing pulse pickup');
          collect(10240,10240);
          if(!player.isProtected())throw Error('Shield pickup');
          collect(23552,23552);player.jump();
          if(player.velocity.y<=0)throw Error('Spring pickup');
          player.velocity.set(0,0,0);collect(19624,16384);
          if(!hud.innerText.includes('Plasma × 8'))throw Error('Missing plasma pickup');
          rival.position.set(15600,96,16384);player.position.set(14500,96,16384);player.angle=-Math.PI/2;
          rival.applyProtection(1);player.fire();tick(60);
          if(rival.health!==100)throw Error('Shield failed to block shot');
          rival.applyProtection(0); // The stationary test target does not run its protection timer.
          rival.position.y=496;player.fire();tick(60);
          if(rival.health!==100)throw Error('Shot hit above projectile height');
          rival.position.y=96;
          drone.update=dt=>rival.update(dt,0,0);
          player.fire();tick(60);
          if(rival.health!==64||!rival.isProtected())throw Error('Missing protection after plasma hit');
          tick(180);player.fire();tick(60);
          if(rival.health!==64)throw Error('Damage leaked through hit protection');
          tick(30);player.fire();tick(60);
          if(rival.health!==28)throw Error('Blocked shot extended protection or craft regenerated');
          tick(300);player.fire();tick(60);
        }else{
          const pod=w.pods.find(p=>p.location.x===19624);
          rival.position.copy(pod.location);w.checkForPodHits(rival);
          rival.position.set(12711,480,9611);rival.velocity.set(0,0,0);
          player.position.set(16896,1632,16896);
          let tookHit=false;
          for(let second=0;second<90;second++){
            tick(60);
            if(player.health>0&&player.health<100&&player.isProtected())tookHit=true;
            if(player.health<=0)break;
          }
          if(rival.position.y<1580||!tookHit)throw Error('Rival failed to recover on stairs and engage upstairs: '+rival.position.toArray());
        }
        return {health:[player.health,rival.health],flags:w.flags.length,result:hud.innerText};
      },retro);
      assert.equal(result.flags,0);assert.match(result.result,retro?/Duel lost/:/Duel won/);
      await page.locator('#battle-hud button').click();
      await page.waitForSelector('#enhanced-battle');
      await page.waitForSelector('#battle-hud',{state:'hidden'});assert.deepEqual(errors,[]);
      console.log('PASS',retro?'Retro stair recovery, player hit protection and bot victory':'Modern player victory, both weapons, shield and spring');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
