const {startFlagGame}=require('./navigation_helpers.cjs');
const {chromium,devices}=require('playwright-core');
const assert=require('node:assert/strict');
const {click}=require('./navigation_helpers.cjs');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    for(const device of ['Desktop Chrome','Pixel 7','iPhone 13']){
      const mobile=device!=='Desktop Chrome';
      const page=await browser.newPage({...devices[device],locale:mobile?'de-DE':'en-US'});
      await page.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
      await page.goto(process.env.HOVER_LAYOUT_URL||'http://127.0.0.1:8781/play/modified/');
      async function check(wide,touch){
        await page.waitForFunction(()=>window.HoverPreferences);
        assert.deepEqual(await page.evaluate(()=>[document.documentElement.classList.contains('modern-wide'),HoverEnhanced.inputMode()]),[wide,touch?'touch':'off']);
      }
      await check(true,mobile);
      await click(page,'#modern-settings');
      const [wide,touch]=await page.locator('.start-layout input').all();
      assert(await wide.isChecked());assert.equal(await touch.isChecked(),mobile);
      await wide.uncheck();await touch.setChecked(!mobile);
      await page.click('[data-command=resume]');
      await check(false,!mobile);
      await page.reload();await check(false,!mobile);
      await click(page,'#modern-wide');await click(page,'#modern-touch');
      await check(true,mobile);
      await page.reload();await check(false,!mobile);
      await click(page,'#modern-settings');await page.click('[data-command=reset]');await page.click('[data-command=resume]');
      await check(true,mobile);
      await page.evaluate(()=>{localStorage.setItem('hover-preferences','{"camera":600}')});
      await page.reload();await check(true,mobile);
      assert.equal(await page.evaluate(()=>HoverPreferences.values.camera),600);
      await page.evaluate(()=>Hover.settings.setIntroMessageShown(true));
      await startFlagGame(page,mobile);
      await page.waitForFunction(()=>Hover.router.currentView.playing);
      await page.waitForFunction(touch=>!document.querySelector('#modern-controls').hidden===touch,mobile);
      const canvas=await page.evaluate(()=>Hover.router.currentView.game.renderer.domElement.getBoundingClientRect().toJSON());
      assert.equal(canvas.x,0);assert.equal(canvas.y,0);
      assert.equal(canvas.width,await page.evaluate(()=>innerWidth));
      console.log(device,'defaults, override, reload, session toggles, reset and migration passed');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
