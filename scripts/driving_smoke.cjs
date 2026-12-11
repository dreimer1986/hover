const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    async function menu(){
      const page=await browser.newPage({locale:'en-US'});
      await page.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
      await page.goto(process.env.HOVER_URL);
      await page.waitForSelector('#modern-play');
      return page;
    }
    const host=await menu();
    await host.click('#hover-menu-toggle');await host.click('#modern-settings');
    assert.equal(await host.inputValue('#solo-driving'),'web');
    await host.selectOption('#solo-driving','1995');
    await host.click('#hover-settings [data-command=resume]');await host.reload();
    await host.click('#modern-play');
    await host.waitForFunction(()=>Hover.router.currentView.playing);
    const stats=page=>page.evaluate(()=>{
      const view=Hover.router.currentView,c=view.game.craft;
      return [c.acceleration,c.turnSpeed,view.options.retailHandling];
    });
    const expected=[1,5*Math.PI/256,true];
    assert.deepEqual(await stats(host),expected);
    const trials=await host.evaluate(()=>{
      const view=Hover.router.currentView, live=view.game.craft;
      return [Hover.Profiles.Easy,Hover.Profiles.Normal,Hover.Profiles.Hard].map(profile=>{
        const retail=hoverDrivingProfile(profile,true);
        const craft=Object.assign(Object.create(Object.getPrototypeOf(live)),retail,{
          profile:retail,position:new THREE.Vector3(0,96,0),lastPosition:new THREE.Vector3(),
          velocity:new THREE.Vector3(0,0,20*retail.maxSpeed),angle:Math.PI,turnRate:0,
          maxSpeedModifier:1,world:{getGroundHeightBelowPoint:()=>0,checkCraftAgainstStaticGeometry:()=>[]},
          maintainAltitude(){},player:false
        });
        let ticks=0;
        while(craft.velocity.z&&ticks<2000){
          HoverRetailDriving.update(craft,.05,0,0);ticks++;
        }
        const travel=craft.position.z;
        HoverRetailDriving.update(craft,.05,-1,0);
        const turnUnits=Math.round(craft.turnRate/Math.PI*256*65536);
        craft.velocity.set(600,0,800);craft.angle=0;craft.turnRate=0;
        HoverRetailDriving.wall(craft,new THREE.Vector3(1,0,0));
        const sideKick=craft.angle>0&&craft.turnRate>0;
        if(profile===Hover.Profiles.Normal){
          craft.position.set(132382720/65536,96,0);craft.velocity.set(120,0,0);
          craft.angle=-Math.PI/2;craft.turnRate=0;
          for(let tick=0;tick<176;tick++)HoverRetailDriving.update(craft,.05,0,0);
          if(craft.velocity.x*65536/20!==65131)throw Error('final moving tick diverged');
          HoverRetailDriving.update(craft,.05,0,0);
          if(craft.velocity.x||craft.position.x*65536!==163789369)throw Error('coast trace diverged');
          // Windows trace: displacement on the impact tick and its stored yaw.
          const step=Math.PI/(256*65536);
          craft.angle=-Math.PI/2-7699969*step;craft.turnRate=0;
          craft.velocity.set(807509,0,4155496).multiplyScalar(20/65536);
          HoverRetailDriving.wall(craft,new THREE.Vector3(0,0,1));
          if(Math.round((-Math.PI/2-craft.angle)/step)!==7532217||
              Math.round(-craft.turnRate/step)!==-279597)throw Error('wall trace diverged');
        }
        craft.velocity.set(0,0,0);craft.position.y=96;craft.springCount=1;craft.onGround=true;
        craft.jump();
        let top=96;
        for(let i=0;i<60;i++){HoverRetailDriving.update(craft,.05,0,0);top=Math.max(top,craft.position.y);}
        if(top!==352||!craft.onGround||craft.position.y!==96)throw Error('retail jump '+top+' '+craft.position.y);
        return [ticks,Math.round(travel),turnUnits,sideKick];
      });
    });
    console.log("1995 coast ticks, distance and yaw",trials);
    assert.deepEqual(trials,[[106,904,262145,true],[398,6057,321132,true],[1700,57248,589830,true]]);
    assert.equal(await host.evaluate(()=>Hover.Profiles.Easy.acceleration),90112/65535);
    await host.goto(process.env.HOVER_URL);
    const guest=await menu();
    for(const p of [host,guest])await p.click('#enhanced-multiplayer');
    await host.click('#mp-create');await host.waitForFunction(()=>!!HoverMultiplayer.room?.code);
    await guest.fill('#mp-code',await host.evaluate(()=>HoverMultiplayer.room.code));await guest.click('#mp-join');
    await guest.waitForFunction(()=>HoverMultiplayer.room?.players.length===2);
    assert.equal(await host.inputValue('#mp-driving'),'web');
    assert(await guest.isDisabled('#mp-driving'));
    await host.selectOption('#mp-driving','1995');await guest.waitForFunction(()=>HoverMultiplayer.room?.retailHandling);
    for(const p of [host,guest])await p.click('#mp-ready');
    await host.click('#mp-begin');
    for(const p of [host,guest]){
      await p.waitForFunction(()=>HoverMultiplayer.game?.connected&&Hover.router.currentView.playing);
      assert.deepEqual(await stats(p),expected);
    }
    console.log('PASS saved solo handling and replicated host-selected 1995 physics on both pilots');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
