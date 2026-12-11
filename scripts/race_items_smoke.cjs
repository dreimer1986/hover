const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try {
    for(const retro of [false,true]){
      const page = await browser.newPage({locale:'en-US'});
      await page.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
      await page.goto(process.env.HOVER_URL || 'http://127.0.0.1:8776/play/modified/');
      await page.click('#solo-options summary');
      await page.uncheck('#solo-bots');
      await page.locator('#solo-retro').setChecked(retro);
      await page.click('#enhanced-race');
      assert.equal(await page.locator('.race-items').isChecked(),false);await page.check('.race-items');await page.click('#race-launch');
      await page.waitForSelector('#race-item-hud');
      await page.waitForFunction(()=>HoverRace.driving);
      await page.evaluate(()=>{
        const g=Hover.router.currentView.game,c=g.craft,hud=document.querySelector('#race-item-hud');
        const tick=n=>{for(let i=0;i<n;i++)g.updatePhysics(1/60);};
        if(hud.parentElement.id!=='race-hud')throw Error('Item slot outside race timing box');
        const [home,second]=HoverRace.pickupPositions().map(p=>new THREE.Vector3(p.X,p.Y,p.Z));
        const start=c.position.clone();
        function collect(pos){c.position.copy(pos);c.velocity.set(0,0,0);tick(1);}
        collect(home);
        const first=hud.innerText;
        collect(second);
        if(hud.innerText!==first)throw Error('Full slot did not retain the item');
        c.position.copy(start);c.fire();tick(60);
        const played=[];
        for(const [key,sound] of Object.entries(Hover.audio.sounds)){
          const play=sound.play.bind(sound);
          sound.play=(...args)=>{played.push(key);return play(...args);};
        }
        // Measure the actual spawned pickup and fired projectile at a fixed distance.
        // On this renderer a scaled parent around a Sprite can collapse to one pixel.
        const renderer=g.renderer;
        const capture=document.createElement('canvas');capture.width=256;capture.height=192;
        const ctx=capture.getContext('2d',{willReadFrequently:true});
        const camera=new THREE.PerspectiveCamera(60,4/3,1,10000);
        function visiblePixels(kind,size){
          const object=g.scene.children.find(m=>m.userData.kind===kind&&m.scale.x===size);
          if(!object)throw Error('Missing '+kind+' at size '+size);
          const scene=new THREE.Scene(),copy=object.clone();
          copy.position.set(0,0,-700);
          function sample(visible){
            if(visible)scene.add(copy);
            renderer.clear();renderer.render(scene,camera);
            ctx.clearRect(0,0,256,192);ctx.drawImage(renderer.domElement,0,0,256,192);
            return ctx.getImageData(0,0,256,192).data;
          }
          const background=sample(false),pixels=sample(true);
          let count=0;
          for(let i=0;i<pixels.length;i+=4){
            if([0,1,2].some(channel=>Math.abs(pixels[i+channel]-background[i+channel])>18))count++;
          }
          return count;
        }
        const random=Math.random;
        try{
          for(const [index,kind] of ['pulse','plasma','boost','slow','wall','shield','spring'].entries()){
            Math.random=()=>(index+.4)/7;
            c.position.copy(start);tick(182);
            const stock={boost:['FastSignalPod','POD02'],slow:['SlowSignalPod','POD03'],wall:['WallPod','POD07'],shield:['ShieldPod','POD04'],spring:['SpringPod','POD01']}[kind];
            if(stock){
              const visible=Hover.retro?Hover.sprites.groups[stock[1]].locations.some(p=>p.distanceTo(home)<1):
                g.scene.children.some(m=>m.geometry===Hover.Editor.schemeLoader.models[stock[0]].geometry&&m.position.x===home.x&&m.position.z===home.z);
              if(!visible)throw Error('Missing stock pickup '+kind);
            }
            const weapon=kind==='pulse'||kind==='plasma';
            if(Hover.retro&&weapon&&visiblePixels(kind,90)<150)throw Error('Pickup too small: '+kind);
            played.length=0;collect(home);
            if(kind==='pulse'||kind==='plasma'){
              const cue='OBT_'+kind.toUpperCase(),sound=Hover.audio.getSound(cue);
              const style=Hover.retro?'retro':'modern';
              if(!played.includes(cue)||!sound.buffer||!sound.file.endsWith(style+'-'+kind+'.wav'))throw Error('Missing pickup audio '+cue);
              if(played.includes('ARC_'+kind.toUpperCase()))throw Error('Shot sound during pickup');
              played.length=0;
            }
            const expected={pulse:'Pulse',plasma:'Plasma',boost:'Boost',slow:'Slow pulse',wall:'Wall',shield:'Shield',spring:'Spring'}[kind];
            if(!hud.innerText.includes(expected))throw Error('Slot did not show '+kind);
            c.position.copy(start);c.fire();tick(2);
            if(Hover.retro&&weapon&&visiblePixels(kind,40)<30)throw Error('Projectile too small: '+kind);
            const sound={pulse:'ARC_PULSE',plasma:'ARC_PLASMA',boost:'SPEED_EN',wall:'SHIELD',shield:'INVIN_ST',spring:'JUMP_ST'}[kind];
            if(sound&&!played.includes(sound))throw Error('Missing '+sound);
            if(!hud.innerText.includes('Collect an item'))throw Error('Failed to consume '+kind);
            if(kind==='boost'&&c.maxSpeedModifier<=1)throw Error('Missing boost');
            if(kind==='shield'&&!c.isProtected())throw Error('Missing shield');
            if(kind==='spring'&&c.velocity.y<=0)throw Error('Missing jump');
            if(kind==='wall'){
              const wall=g.scene.children.find(m=>m.userData.kind==='wall'&&m.material?.map===Hover.Editor.schemeLoader.getTexture('FORCE_FIELD'));
              if(!wall)throw Error('Missing wall');
              Math.random=()=>(index+1.4)/7;
              tick(295);if(!g.scene.children.includes(wall))throw Error('Wall expired early');
              tick(5);if(g.scene.children.includes(wall))throw Error('Wall outlived five seconds');
            }
          }
        }finally{Math.random=random;}
      });
      await page.close();console.log(retro?'Retro':'Modern','PASS default clean race, single slot, seven respawn types, five-second wall, boost, jump and shield');
    }
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
