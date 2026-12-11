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
