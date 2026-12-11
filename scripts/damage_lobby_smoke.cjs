const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
 const ps=[];
 for(const n of ['Host','Guest']){
  const p=await b.newPage({locale:'en-US'});ps.push(p);await p.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
  if(n==='Host')await p.route(/\/arcade\.js(\?|$)/,async r=>{const res=await r.fetch();await r.fulfill({response:res,body:(await res.text()).replace('active={receive,use,driveBot};','window.testPilots=state.pilots;active={receive,use,driveBot};')})});
  await p.goto(process.env.HOVER_URL);await p.click('#enhanced-multiplayer');await p.fill('#mp-name',n);
 }
 const [h,g]=ps;await h.check('#mp-mode-voting');await h.click('#mp-create');await h.waitForFunction(()=>HoverMultiplayer.room?.modeVoting);
 await g.fill('#mp-code',await h.evaluate(()=>HoverMultiplayer.room.code));await g.click('#mp-join');
 await h.click('#mp-discipline [value=race]');await h.check('#mp-items');await h.check('#mp-damage');
 await g.waitForFunction(()=>HoverMultiplayer.room?.raceDamage);assert(await g.isDisabled('#mp-damage'));
 for(const p of ps)await p.click('#mp-ready');await h.click('#mp-begin');
 for(const p of ps)await p.waitForFunction(()=>HoverMultiplayer.game?.connected&&HoverRace.driving);
 const guest=await g.evaluate(()=>HoverMultiplayer.playerId);
 await h.evaluate(id=>testPilots[id].health=40,guest);await g.waitForFunction(()=>[...document.querySelectorAll('#hud .arcade-energy progress')].some(bar=>bar.value===40&&bar.getAttribute('aria-label').startsWith('You')));
 await h.evaluate(id=>Object.assign(testPilots[id],{outAt:18,wreck:[100,96,100],health:0}),guest);
 await g.waitForFunction(()=>HoverMultiplayer.game?.wreckCameraPosition);
 assert.equal(await g.evaluate(()=>!!HoverMultiplayer.game.spectatorCraft),false);
 await g.waitForFunction(()=>!!HoverMultiplayer.game?.spectatorCraft);
 await h.evaluate(()=>{for(const pilot of Object.values(testPilots)){pilot.outAt=20;pilot.wreck=[100,96,100];pilot.health=0;}});
 for(const p of ps)await p.waitForSelector('#mp-ballot');
 await g.click('#mp-ballot [value=battle]');await h.click('#mp-ballot [value=battle]');
 for(const p of ps){await p.waitForFunction(()=>HoverMultiplayer.room?.modeDecided&&HoverMultiplayer.room.maze===51);assert.equal(await p.locator('#mp-ready').getAttribute('aria-pressed'),'false');}
 console.log('PASS host-only race damage, guest HP replication, DNF lobby return, majority vote switches both clients to Battle');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
