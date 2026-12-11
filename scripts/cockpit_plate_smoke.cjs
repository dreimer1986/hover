const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({locale:'de-DE'});
    await page.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
    await page.goto(process.env.HOVER_URL);
    for(const mode of ['ctf','race','battle']){
      await page.evaluate(async mode=>{
        HoverEnhanced.setWideDefault(false);
        if(mode==='ctf')await HoverEnhanced.start(true);
        if(mode==='battle')await HoverMaps.startBattle(true,61);
        if(mode==='race'){
          document.querySelector('#solo-retro').checked=true;
          HoverEnhanced.startRace();
          document.querySelector('.race-items').checked=true;
          document.querySelector('#race-launch').click();
        }
      },mode);
      await page.waitForFunction(()=>Hover.router.currentView.playing);
      for(const width of [1280,920]){
        await page.setViewportSize({width,height:800});
        const panel=await page.evaluate(mode=>{
          const hud=document.querySelector('#hud');
          const overlay=mode==='ctf'?getComputedStyle(hud,'::before'):
            getComputedStyle(hud.querySelector('#'+mode+'-hud'));
          return [parseFloat(overlay.left)/hud.clientWidth,parseFloat(overlay.width)/hud.clientWidth,
            parseFloat(overlay.top)/hud.clientHeight,overlay.backgroundColor,hud.dataset.flagTitle];
        },mode);
        assert(Math.abs(panel[0]-247/800)<.001 && Math.abs(panel[1]-285/800)<.001);
        assert(Math.abs(panel[2]-9/600)<.001);
        assert.equal(panel[3],'rgb(16, 35, 43)');
        if(mode==='ctf')assert.equal(panel[4],'Flaggenjagd');
      }
      await page.evaluate(()=>HoverEnhanced.setWideDefault(true));
      await page.waitForFunction(()=>getComputedStyle(document.querySelector('#hud'),'::before').content==='none');
      await page.evaluate(()=>HoverEnhanced.showHome());
      await page.waitForSelector('#enhanced-battle');
    }
    console.log('PASS framed CTF, Race and Battle plates at two viewport sizes and wide view toggle');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
