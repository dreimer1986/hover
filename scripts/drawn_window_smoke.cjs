const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try {
    for(const mode of ['flags','race','battle']){
      const page = await browser.newPage({locale:'en-US',viewport:{width:1366,height:850}});
      await page.addInitScript(()=>{
        sessionStorage.setItem('hover-input-ready','1');
        if(!localStorage.getItem('hover-preferences'))localStorage.setItem('hover-preferences','{"retroWindows":false}');
      });
      const url = new URL(process.env.HOVER_URL);
      if(mode!=='flags')url.searchParams.set('desktop','window');
      await page.goto(url.href);
      if(mode==='flags'){
        await page.click('#modern-retro');
        await page.click('#hover-menu-toggle');await page.click('#modern-settings');
        await page.selectOption('#retro-window-mode','drawn');
        await page.click('#hover-settings [data-command=resume]');
        await page.reload();
        assert.equal(await page.inputValue('#retro-window-mode'),'drawn');
      }
      await page.click({flags:'#modern-play',race:'#enhanced-race',battle:'#enhanced-battle'}[mode]);
      if(mode==='race')await page.click('#race-launch');
      if(mode==='battle')await page.locator('#battle-picker button:has(img)').first().click();
      await page.waitForFunction(()=>window.Hover?.router?.currentView?.playing);
      const box = selector=>page.locator(selector).boundingBox();
      async function drag(selector,dx,dy){
        const rect=await box(selector),x=rect.x+rect.width*.8,y=rect.y+rect.height*.8;
        await page.mouse.move(x,y);await page.mouse.down();
        await page.mouse.move(x+dx,y+dy,{steps:10});await page.mouse.up();
      }
      const initial=await box('.gameCanvas'),desktopIcon=await box('.embedded-computer');
      await page.evaluate(()=>window.initialRenderer=Hover.router.currentView.game.renderer);
      await drag('.drawn-title',80,35);
      assert.ok(Math.abs((await box('.gameCanvas')).x-initial.x-80)<2);
      assert.deepEqual(await box('.embedded-computer'),desktopIcon);
      await drag('.drawn-grip',-160,-120);
      const smaller=await box('.gameCanvas');
      assert.ok(smaller.width<initial.width-100);
      assert.ok(Math.abs(smaller.width/smaller.height-4/3)<.001);
      assert.deepEqual(await box('#hud'),smaller);
      for(const id of ['twitter','facebook']){
        await page.locator('#header #'+id).click();
        const wizard=page.frameLocator('.embedded-social iframe');
        await wizard.getByRole('button',{name:'Next'}).click();
        await wizard.getByRole('textbox').fill('Testing');
        await wizard.getByRole('button',{name:'Cancel'}).click();
        await page.locator('.embedded-social').waitFor({state:'detached'});
      }
      await page.locator('.embedded-drive-icon').click();
      await page.frameLocator('.embedded-drive iframe').getByRole('link',{name:'Music',exact:true}).click();
      await page.frameLocator('.embedded-drive iframe').getByText('Grid Select.m4a',{exact:true}).waitFor();
      await page.locator('.embedded-drive header button').click();
      await page.locator('.drawn-title').dblclick();
      await page.waitForSelector('html.modern-wide');
      const menu=page.locator('.retro-game-menu details').nth(1);
      await menu.locator('summary').click();await menu.locator('button').first().click();
      assert.ok(Math.abs((await box('.gameCanvas')).width-smaller.width)<1);
      assert.equal(await page.evaluate(()=>initialRenderer===Hover.router.currentView.game.renderer),true);
      await page.locator('.embedded-computer').click();
      await page.waitForFunction(()=>Hover.router.currentView.id==='homeView');
      await page.close();
      console.log('PASS drawn Retro window, '+mode);
    }
    const page=await browser.newPage();
    await page.addInitScript(()=>{
      sessionStorage.setItem('hover-input-ready','1');
      localStorage.setItem('hover-preferences','{"retroWindows":true}');
    });
    const url=new URL(process.env.HOVER_URL);
    url.searchParams.set('desktop','window');
    await page.goto(url.href);
    const [game]=await Promise.all([page.waitForEvent('popup'),page.click('#modern-play')]);
    await game.waitForFunction(()=>window.Hover?.router?.currentView?.playing);
    assert.equal(await page.locator('#hover-window-desktop').isVisible(),true);
    assert.equal(await page.locator('.gameCanvas').count(),0);
    assert.equal(await game.locator('.gameCanvas').count(),1);
    await game.close();
    url.searchParams.set('desktop','drawn');
    await page.goto(url.href);
    assert.equal(await page.inputValue('#retro-window-mode'),'drawn');
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('hover-preferences')).retroWindowMode),'drawn');
    await page.click('#modern-play');
    await page.waitForFunction(()=>window.Hover?.router?.currentView?.playing);
    assert.equal(await page.locator('.drawn-title').isVisible(),true);
    assert.equal(page.context().pages().length,1);
    console.log('PASS saved separate-window preference on the Retro trial link');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
