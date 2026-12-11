const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    for(const retro of [false,true]){
      const page=await browser.newPage({locale:'en-US'}),errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      await page.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
      // Inspect the host simulation and supply the otherwise random weapon pickups.
      await page.route(/\/arcade\.js(\?|$)/,async route=>{
        const response=await route.fetch();
        await route.fulfill({response,body:(await response.text()).replace('active={receive,use,driveBot};','window.testPilots=state.pilots;active={receive,use,driveBot};')});
      });
      await page.goto(process.env.HOVER_URL);
      await page.click('#solo-options summary');
      await page.check('#solo-bots');
      await page.locator('#solo-retro').setChecked(retro);await page.click('#enhanced-race');await page.check('.race-items');await page.check('.race-damage');await page.click('#race-launch');
      await page.waitForFunction(()=>HoverRace.driving&&window.testPilots);
      const result=await page.evaluate(()=>{
        const g=Hover.router.currentView.game,c=g.craft,r=g.world.drones[0].craft;
        const tick=n=>{for(let i=0;i<n;i++)g.updatePhysics(1/60);};
        g.world.drones.forEach(d=>d.update=()=>{});
        c.update=()=>{};g.world.simulateCollisions=()=>null;
        const lane=g.chargeLane.lane;
        function place(along,side){
          c.position.set(lane.x+along*lane.dx+side*lane.dz,lane.height+96,lane.z+along*lane.dz-side*lane.dx);
          c.velocity.set(0,0,0);
        }
        function shoot(kind){
          place(0,-lane.halfWidth-300);r.position.copy(c.position);r.position.x-=230*lane.dx;r.position.z-=230*lane.dz;
          r.angle=Math.atan2(-lane.dx,-lane.dz);
          Object.assign(testPilots.bot0,{kind,ammo:1});
          HoverArcade.input('bot0','fire');tick(70);
        }
        shoot('plasma');
        if(testPilots.bot0.damage!==40||Math.abs(c.maxSpeedModifier-.96)>.002)throw Error('Missing plasma hit or speed penalty: '+[testPilots.bot0.damage,c.maxSpeedModifier]);
        const length=2*lane.halfLength,dt=length/1920/60;
        place(-lane.halfLength-20,0);g.updatePhysics(dt);
        place(-lane.halfLength,0);g.updatePhysics(dt);testPilots.player.health=10;
        for(let i=1;i<=60;i++){place(-lane.halfLength+length*i/60,0);g.updatePhysics(dt);}
        const healed=testPilots.player.health-10;
        place(lane.halfLength+50,0);tick(1);const after=testPilots.player.health;tick(60);
        if(testPilots.player.health!==after)throw Error('Healing away from strip');
        testPilots.player.health=20;shoot('pulse');tick(2);
        if(!g.wreckCameraPosition||g.spectatorCraft)throw Error('Missing wreck view immediately after elimination');
        g.draw(0);if(g.chaseMesh.visible)throw Error('Intact ship visible at wreck');
        tick(240);if(g.spectatorCraft||HoverRace.simulating||!document.querySelector('#race-hud .hover-ceremony'))throw Error('Solo race did not end at elimination');
        return {healed,dead:testPilots.player.health,out:c.raceOut,report:document.querySelector('#race-hud').innerText,
          explosion:Hover.audio.getSound('ARC_EXPLOSION').buffer.duration};
      });
      assert(Math.abs(result.healed-75)<1,result.healed);assert.equal(result.dead,0);assert(result.out);
      assert.match(result.report,/DNF/);assert(result.explosion>.5);assert.deepEqual(errors,[]);
      console.log('PASS',retro?'Retro':'Modern','damage, speed penalty, repair',result.healed.toFixed(2),'HP, elimination and DNF');await page.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
