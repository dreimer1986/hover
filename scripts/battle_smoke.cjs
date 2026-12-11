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
      await page.click('#solo-options summary');
      await page.locator('#solo-retro').setChecked(retro);
      await page.evaluate(()=>{
        const original=Hover.views.GameView.prototype.onSoundAndGameReady;
        Hover.views.GameView.prototype.onSoundAndGameReady=function(){
          const random=Math.random;
          Math.random=()=>.49; // deterministic slow pods outside the two weapon spawns
          try{return original.call(this);}finally{Math.random=random;}
        };
      });
      await page.click('#enhanced-battle');
      await page.getByRole('button',{name:'Neon Battle Arena',exact:true}).click();
      await page.waitForSelector('#battle-hud');
      const result=await page.evaluate(retro=>{
        const g=Hover.router.currentView.game,w=g.world,drone=w.drones[0],player=g.craft,rival=drone.craft;
        const tick=n=>{for(let i=0;i<n;i++)g.updatePhysics(1/60);};
        const hud=document.querySelector('#battle-hud');
        tick(1);
        // Both opening weapons are available. Later spawns can draw any item.
        const plasma=g.scene.children.find(m=>m.userData.kind==='plasma'&&m.position.z===16384&&[14168,19624].includes(m.position.x));
        if(!plasma||plasma.children.length!==(retro?1:3))throw Error('Missing plasma globe');
        const pod=w.map.ArcadePods[0],start=rival.position.clone(),drive=drone.update;
        drone.update=()=>{};
        const slow=Hover.audio.getSound('SPEED_RE'),play=slow.play;
        let heard=0;slow.play=function(){heard++;return play.call(this);};
        rival.position.set(pod.X,pod.Y,pod.Z);tick(2);
        if(heard!==1||player.maxSpeedModifier>=1)throw Error('Missing slowdown or CTF cue on target');
        rival.position.copy(start);tick(190);
        slow.play=play;drone.update=drive;
        if(!retro){
          drone.update=dt=>rival.update(dt,0,0);
          player.position.copy(plasma.position);player.position.y=96;tick(1);
          if(hud.querySelector('.weapon-name img')?.alt!=='Plasma'||hud.querySelector('.weapon-name small')?.textContent!=='×8')throw Error('Missing plasma pickup');
          rival.position.set(15600,96,16384);player.position.set(14500,96,16384);player.angle=-Math.PI/2;
          const pulse=g.scene.children.find(m=>m.userData.kind==='pulse');
          const random=Math.random;
          try{Math.random=()=>.80;tick(610);}finally{Math.random=random;}
          rival.position.set(pod.X,pod.Y,pod.Z);tick(2);
          rival.position.set(15600,96,16384);
          if(!rival.isProtected())throw Error('Missing shield pickup');
          function shot(frames,expected){
            player.fire();tick(frames);
            if(rival.health!==expected)throw Error('Expected '+expected+' HP, saw '+rival.health);
          }
          shot(50,100); // shield absorbs one shot
          shot(50,60);  // the next shot deals full damage
          shot(50,60);  // recovery absorbs a rapid follow-up
          tick(240);
          if(rival.health!==60||rival.isProtected())throw Error('Passive healing or extended protection');
          shot(90,20);
          player.position.copy(pulse.position);player.position.y=96;tick(1);
          player.position.set(14500,96,16384);shot(60,0);
        }else{
          rival.position.copy(plasma.position);rival.position.y=96;tick(1);
          rival.position.set(12711,480,9611);rival.velocity.set(0,0,0);
          player.position.set(16896,1632,16896);
          let tookHit=false;
          for(let second=0;second<120;second++){
            tick(60);
            if(player.health>0&&player.health<100&&player.isProtected())tookHit=true;
            if(player.health<=0)break;
          }
          if(rival.position.y<1580||!tookHit)throw Error('Rival failed to recover on stairs and engage upstairs: '+rival.position.toArray());
        }
        return {health:[player.health,rival.health],flags:w.flags.length,result:hud.innerText};
      },retro);
      assert.equal(result.flags,0);assert.match(result.result,retro?/Duel lost/:/Duel won/);
      await page.locator('#battle-hud > button').click();
      await page.waitForSelector('#enhanced-battle');
      await page.waitForSelector('#battle-hud',{state:'hidden'});assert.deepEqual(errors,[]);
      console.log('PASS',retro?'Retro stair recovery, player hit protection and bot victory':'Modern single-hit shield, persistent damage, hit protection and mixed-weapon victory');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
