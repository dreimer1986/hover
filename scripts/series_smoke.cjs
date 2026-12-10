const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const circuits=[require('../modifications/race-course.json'),require('../modifications/race-viaduct.json'),require('../modifications/race-tidal.json')];
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  const pages=[],errors=[];
  try{
    for(const name of ['First','Second']){
      const p=await browser.newPage({locale:'en-US'});pages.push(p);
      p.on('pageerror',err=>errors.push(err.message));
      await p.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
      await p.goto(process.env.HOVER_URL||'http://127.0.0.1:8776/play/modified/');
      await p.click('#enhanced-multiplayer');await p.fill('#mp-name',name);
    }
    const [host,guest]=pages;
    await host.click('#mp-create');await host.waitForFunction(()=>HoverMultiplayer.room);
    const code=await host.evaluate(()=>HoverMultiplayer.room.code);
    await guest.fill('#mp-code',code);await guest.click('#mp-join');
    await host.waitForFunction(()=>HoverMultiplayer.room.players.length===2);
    await host.click('#mp-discipline [value=race]');
    await host.waitForFunction(()=>HoverMultiplayer.room.maze===50&&!document.getElementById('mp-discipline').querySelector('[value=race]').disabled);
    await host.selectOption('#mp-rotation','49,50,60');
    for(const [leg,course] of circuits.entries()){
      await guest.waitForFunction(id=>HoverMultiplayer.room?.maze===id,course.id);
      for(const p of pages)await p.click('#mp-ready');
      await host.click('#mp-begin');
      for(const p of pages)await p.waitForFunction(()=>HoverMultiplayer.game?.connected&&HoverRace.driving);
      for(const p of pages){
        await p.evaluate(async course=>{
          const g=HoverMultiplayer.game,c=g.craft;
          // Send the test crossings in order without an extrapolated position
          // from the normal network timer landing between the two samples.
          const send=g.sendUpdate;g.sendUpdate=()=>{};
          await new Promise(resolve=>setTimeout(resolve,3400));
          for(let n=0;n<=3*course.corners.length;n++){
            const i=n%course.corners.length,j=(i+1)%course.corners.length;
            const [x,z]=course.corners[i],[u,v]=course.corners[j],len=Math.hypot(u-x,v-z);
            const y=96+((course.heights?.[i]||0)+(course.heights?.[j]||0))/2;
            for(const sign of [-1,1]){
              c.position.set((x+u)/2+sign*64*(u-x)/len,y,(z+v)/2+sign*64*(v-z)/len);c.velocity.set(0,0,0);
              await HoverMultiplayer.arcade('setCraftState',c.getStateUpdate());
              await new Promise(resolve=>setTimeout(resolve,65));
            }
          }
          g.sendUpdate=send;
        },course);
        if(p===host){
          await p.waitForFunction(()=>HoverMultiplayer.game.craft.raceFinished&&HoverMultiplayer.game.spectatorCraft);
          assert.match(await p.locator('#race-hud .round-report').innerText(),/Second\s+Racing/);
          const still=()=>p.evaluate(()=>HoverMultiplayer.game.craft.position.toArray());
          const pos=await still();await p.keyboard.down('ArrowUp');await p.waitForTimeout(300);await p.keyboard.up('ArrowUp');
          assert.deepEqual(await still(),pos);
        }
      }
      for(const p of pages){
        await p.waitForSelector('#mp-round-report');
        const result=await p.evaluate(()=>HoverMultiplayer.room);
        assert.equal(result.code,code);assert.equal(result.report.series.leg,leg+1);
        assert.deepEqual(result.report.rows.map(row=>row.name),['First','Second']);
        assert.deepEqual(result.report.series.rows.map(row=>row.points),[2*(leg+1),leg+1]);
      }
    }
    await host.click('#mp-finish');
    for(const p of pages){
      await p.waitForSelector('#mp-scores .hover-ceremony');
      const final=p.locator('#mp-scores .hover-ceremony');
      assert.match(await final.innerText(),/Switchback Circuit/);
      assert.match(await final.innerText(),/Tidal Power Station/);
      assert.equal(await final.locator('.place-1 strong').innerText(),'First · 6');
    }
    assert.deepEqual(errors,[]);console.log('PASS three races in one lobby, live results, spectator camera, locked controls and series standings');
  }catch(error){for(const p of pages)console.error(await p.evaluate(()=>[document.getElementById('mp-status')?.textContent,HoverMultiplayer.room?.maze,HoverMultiplayer.room?.rotation,document.getElementById('race-hud')?.innerText]));throw error;}finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
