const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({locale:'en-US'});
    await page.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
    await page.goto(process.env.HOVER_URL || 'http://127.0.0.1:8776/play/modified/');
    await page.click('#enhanced-race');
    assert.equal(await page.locator('.race-items').isChecked(), false);
    await page.check('.race-items');
    await page.uncheck('.race-bot');
    await page.click('[data-section=race] button');
    await page.waitForSelector('#race-item-hud');
    await page.evaluate(()=>{
      const g=Hover.router.currentView.game,c=g.craft,hud=document.querySelector('#race-item-hud');
      const tick=n=>{for(let i=0;i<n;i++)g.updatePhysics(1/60);};
      const items=()=>g.scene.children.filter(m=>m.userData.kind&&m.scale.x===90);
      const start=c.position.clone();
      tick(1);
      const [a,b]=items(),home=a.position.clone();
      function collect(pos){c.position.copy(pos);c.position.y-=12;c.velocity.set(0,0,0);tick(1);}
      collect(home);
      const first=hud.innerText;
      collect(b.position);
      if(hud.innerText!==first||!items().includes(b))throw Error('Full slot did not retain the item');
      c.position.copy(start);c.fire();tick(60);
      const random=Math.random;
      try{
        for(const [index,kind] of ['pulse','plasma','boost','slow','wall','shield','spring'].entries()){
          Math.random=()=>(index+.4)/7;
          c.position.copy(start);tick(605);
          const pickup=items().find(m=>m.position.distanceTo(home)<1);
          if(pickup?.userData.kind!==kind)throw Error('Wrong respawn: '+kind);
          collect(home);c.position.copy(start);c.fire();tick(2);
          if(!hud.innerText.includes('Collect an item'))throw Error('Failed to consume '+kind);
          if(kind==='boost'&&c.maxSpeedModifier<=1)throw Error('Missing boost');
          if(kind==='shield'&&!c.isProtected())throw Error('Missing shield');
          if(kind==='spring'&&c.velocity.y<=0)throw Error('Missing jump');
          if(kind==='wall'){
            const wall=g.scene.children.find(m=>m.material?.color?.getHex()===0x59dff5);
            if(!wall)throw Error('Missing wall');
            tick(295);if(!g.scene.children.includes(wall))throw Error('Wall expired early');
            tick(5);if(g.scene.children.includes(wall))throw Error('Wall outlived five seconds');
          }
        }
      }finally{Math.random=random;}
    });
    console.log('PASS default clean race, single slot, seven respawn types, five-second wall, boost, jump and shield');
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
