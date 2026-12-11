const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({locale:'en-US'});
    await page.addInitScript(() => sessionStorage.setItem('hover-input-ready','1'));
    await page.goto(process.env.HOVER_URL);
    await page.click('#modern-retro');
    await page.click('#hover-menu-toggle');
    await page.click('#modern-settings');
    const size=await page.locator('#hover-settings').boundingBox();
    await page.selectOption('#retro-window-mode','browser');
    assert.equal(await page.locator('[data-start-layout=desktopWide]').isDisabled(),true);
    assert.deepEqual(await page.locator('#hover-settings').boundingBox(),size);
    await page.click('#hover-settings [data-command=resume]');
    await page.evaluate(() => {window.originalOpen=window.open;window.open=()=>null;});
    await page.click('#modern-play');
    assert.match(await page.locator('.retro-alert').innerText(),/Allow pop-ups/);
    await page.click('.retro-alert button');
    await page.evaluate(() => {window.open=window.originalOpen;});
    for(const mode of ['battle','race','flags']){
      if(mode==='battle')await page.click('#enhanced-battle');
      if(mode==='race'){
        await page.click('#enhanced-race');
        await page.selectOption('#race-laps','5');
      }
      const [game]=await Promise.all([page.waitForEvent('popup'),page.click({
        battle:'#battle-picker button:has(img)',race:'#race-launch',flags:'#modern-play'
      }[mode])]);
      game.on('pageerror',err=>console.error(err.message));
      await game.waitForFunction(()=>window.Hover?.router?.currentView?.playing);
      assert.equal(await page.locator('#hover-window-desktop').isVisible(),true);
      assert.equal(await page.evaluate(()=>HoverAudio.score.playing),false);
      if(mode==='race')assert.equal(await game.evaluate(()=>Hover.router.currentView.options.raceLaps),5);
      const opts=game.locator('.retro-game-menu details').filter({has:game.getByText('Options',{exact:true})});
      await opts.locator('summary').click();
      const [settings]=await Promise.all([game.waitForEvent('popup'),opts.getByText('Settings …').click()]);
      await settings.locator('input').first().fill('0.5');
      assert.equal(await game.evaluate(()=>HoverPreferences.values.music),0.5);
      assert.equal(await game.evaluate(()=>HoverEnhanced.isPaused(Hover.router.currentView.game)),false);
      await settings.close();
      await game.setViewportSize({width:1150,height:840});
      if(mode==='flags'){
        assert.equal(await game.locator('#main').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(0, 0, 0)');
        for(const name of ['tweet.exe','share_fb.exe']){
          const [share]=await Promise.all([page.waitForEvent('popup'),page.getByRole('button',{name,exact:true}).click()]);
          await share.getByRole('button',{name:'Next'}).click();
          assert.ok((await share.locator('#socialWizard').boundingBox()).y<=-20);
          await share.getByRole('textbox').fill('Testing Hover!');
          await share.getByRole('button',{name:'Back'}).click();
          await share.getByRole('button',{name:'Cancel'}).click();
        }
        await page.evaluate(async()=>{
          await HoverMaps.add(await (await fetch('maps/Depot-Loop.hovermap.json')).text());
        });
        const ghost={format:'hover-ghost',version:1,category:'test',track:'Test circuit',time:1,samples:[[0,0,0,0,0],[1,1,1,1,0]]};
        await page.locator('[data-section="ghosts"] input[type=file]').setInputFiles({
          name:'test.ghost.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(ghost))
        });
        await page.waitForFunction(async()=>(await HoverGhosts.list()).length>0);
        const [drive]=await Promise.all([page.waitForEvent('popup'),page.getByRole('button',{name:'HOVER (D:)'}).click()]);
        const open=name=>drive.getByRole('link',{name,exact:true}).click();
        const up=()=>drive.getByRole('button',{name:'Up',exact:true}).click();
        await open('Music');
        const song=drive.getByRole('link',{name:'Strange Factory.m4a',exact:true});
        const [music]=await Promise.all([drive.waitForEvent('download'),song.click()]);
        assert.equal(music.suggestedFilename(),'Strange Factory.m4a');
        await drive.getByRole('button',{name:'Details',exact:true}).click();
        assert.equal(await drive.getByRole('columnheader').count(),4);
        await drive.getByRole('link',{name:'Grid Select.m4a',exact:true}).waitFor();
        await up();await open('Ships');
        assert.ok(await drive.locator('a[download$=".hovercraft.json"]').count()>0);
        await up();await open('Tracks');
        assert.ok(await drive.locator('a[download$=".hovermap.json"][href^="blob:"]').count()>0);
        await up();await open('TilED_Addon');await drive.getByText('hover.js',{exact:true}).waitFor();
        await up();await open('Misc');await open('Releases');
        assert.match(await drive.getByRole('link',{name:'HoverDesktop-Windows-x64.zip'}).getAttribute('href'),/github.com/);
        await up();
        const [run]=await Promise.all([drive.waitForEvent('download'),drive.locator('a[download$=".ghost.json"]').first().click()]);
        assert.deepEqual(JSON.parse(require('node:fs').readFileSync(await run.path(),'utf8')),ghost);
        const [backup]=await Promise.all([drive.waitForEvent('download'),drive.getByText('Hover-library.json',{exact:true}).click()]);
        const library=JSON.parse(require('node:fs').readFileSync(await backup.path(),'utf8'));
        assert.equal(library.format,'hover-library');
        assert.equal(await page.getByRole('button',{name:'My Computer',exact:true}).count(),1);
        await up();
        await game.evaluate(()=>window.previousRound=true);
        await Promise.all([game.waitForEvent('domcontentloaded'),drive.getByRole('link',{name:'hover.exe',exact:true}).click()]);
        await game.waitForFunction(()=>window.Hover?.router?.currentView?.playing);
        assert.equal(await game.evaluate(()=>window.previousRound),undefined);await drive.close();
      }
      if(mode==='flags'){
        const respawn=await game.evaluate(()=>{
          const w=Hover.router.currentView.game.world,pod=w.pods[0],at=pod.location.clone();
          pod.remove();w.pods.splice(w.pods.indexOf(pod),1);
          const count=()=>w.pods.filter(p=>p.location.distanceTo(at)<1).length;
          for(let i=0;i<29;i++)w.update(.1);
          const before=count();w.update(.11);return [before,count()];
        });
        assert.deepEqual(respawn,[0,1]);
      }
      if(mode==='race'){
        await game.getByText('Game',{exact:true}).click();
        await game.locator('.retro-game-menu').getByText('Main menu').click();
      }else if(mode==='flags')await page.getByRole('button',{name:'My Computer',exact:true}).click();
      else await game.close();
      await page.waitForSelector('#hover-window-desktop',{state:'hidden'});
      await page.waitForFunction(()=>HoverAudio.score.playing);
    }
    await page.click('#hover-menu-toggle');
    await page.click('#modern-settings');
    await page.selectOption('#retro-window-mode','classic');
    await page.uncheck('[data-start-layout=desktopWide]');
    await page.click('#hover-settings [data-command=resume]');
    await page.click('#modern-play');
    await page.waitForFunction(()=>Hover.router.currentView.playing);
    await page.locator('#funstuff.embedded-drive-icon').click();
    const folder=page.frameLocator('.embedded-drive iframe');
    await folder.getByRole('link',{name:'Music',exact:true}).click();
    const [theme]=await Promise.all([page.waitForEvent('download'),folder.getByText('Grid Select.m4a',{exact:true}).click()]);
    assert.equal(theme.suggestedFilename(),'Grid Select.m4a');
    await page.locator('.embedded-drive header button').click();
    await page.locator('.retro-game-menu summary').first().click();
    await page.locator('.retro-game-menu').getByText('HOVER (D:)',{exact:true}).click();
    await page.evaluate(()=>window.oldCraft=Hover.router.currentView.game.craft);
    await folder.getByText('hover.exe',{exact:true}).click();
    await page.waitForFunction(()=>Hover.router.currentView?.playing && Hover.router.currentView.game.craft!==window.oldCraft);
    console.log('PASS detached games, desktop shortcuts, drive downloads, restart, CTF respawn and embedded Retro Explorer');
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exit(1);});
