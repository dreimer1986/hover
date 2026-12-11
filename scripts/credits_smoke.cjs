const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
  for(const retro of [false,true])for(const wide of [false,true]){
   const page=await browser.newPage({locale:'en-US',viewport:{width:1280,height:800}});
   const errors=[];page.on('pageerror',err=>errors.push(err.message));
   await page.addInitScript(w=>{sessionStorage.setItem('hover-input-ready','1');localStorage.setItem('hover-preferences',JSON.stringify({desktopWide:w}));},wide);
   await page.goto(process.env.HOVER_URL);await page.waitForSelector('#modern-play');
   if(retro)await page.click('#modern-retro');
   await page.keyboard.type('ibmab');assert.equal(await page.locator('#gameContainer').count(),0);
   await page.keyboard.down('Control');for(const k of 'ibmab')await page.keyboard.press(k);await page.keyboard.up('Control');
   await page.waitForFunction(()=>Hover.router.currentView.playing&&Hover.router.currentView.options.credits);
   assert.deepEqual(await page.evaluate(()=>[document.documentElement.classList.contains('modern-wide'),Hover.retro,Hover.router.currentView.game.world.map.MazeId]),[wide,retro,9002]);
   const start=await page.evaluate(()=>Hover.router.currentView.game.craft.position.clone().toArray());
   await page.keyboard.down('ArrowUp');await page.waitForTimeout(600);await page.keyboard.up('ArrowUp');
   const pos=await page.evaluate(()=>Hover.router.currentView.game.craft.position.toArray());
   assert(Math.hypot(start[0]-pos[0],start[2]-pos[2])>2&&pos[1]>=64);
   await page.keyboard.press('b');
   const mirror=page.locator('.hover-rearview');await mirror.waitFor({state:'visible'});
   await page.waitForFunction(()=>{const c=document.querySelector('.hover-rearview'),p=c.getContext('2d').getImageData(0,0,c.width,c.height);return new Set(new Uint32Array(p.data.buffer)).size>15;});
   await mirror.waitFor({state:'hidden',timeout:6500});
   await page.click('#hover-menu-toggle');await page.click('#modern-full');
   await page.waitForFunction(()=>!!document.fullscreenElement);
   await page.evaluate(()=>document.exitFullscreen());
   assert.deepEqual(errors,[]);
   console.log('PASS credits and five-second live mirror',retro?'Retro':'Modern',wide?'wide':'classic');await page.close();
  }
  const desktop=await browser.newPage();
  await desktop.addInitScript(()=>{sessionStorage.setItem('hover-input-ready','1');localStorage.setItem('hover-preferences',JSON.stringify({retroWindowMode:'browser'}));});
  await desktop.goto(process.env.HOVER_URL);await desktop.click('#modern-retro');
  const opened=desktop.waitForEvent('popup');await desktop.keyboard.down('Control');
  for(const k of 'ibmab')await desktop.keyboard.press(k);await desktop.keyboard.up('Control');
  const popup=await opened;await popup.waitForFunction(()=>window.Hover?.router?.currentView?.playing);
  assert(await popup.evaluate(()=>Hover.router.currentView.options.credits));
  assert(await desktop.locator('#hover-window-desktop').isVisible());
  await popup.close();await desktop.locator('#hover-window-desktop').waitFor({state:'hidden'});
  console.log('PASS credits in a separate Retro window');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
