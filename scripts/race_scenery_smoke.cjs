const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    for(const id of [49,50])for(const retro of [false,true]){
      const page=await browser.newPage({locale:'en-US',viewport:{width:1100,height:760}});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
      await page.goto(process.env.HOVER_URL||'http://127.0.0.1:8797/play/modified/');
      await page.click('#enhanced-unlock');
      await page.click('#solo-options summary');await page.locator('#solo-retro').setChecked(retro);await page.uncheck('#solo-bots');
      await page.click('#enhanced-race');await page.selectOption('.race-track',String(id));await page.click('#race-launch');
      await page.waitForFunction(()=>Hover.router.currentView.playing);
      const n=await page.evaluate(()=>{
        const game=Hover.router.currentView.game,w=game.world;
        const sills=w.map.Walls.filter(edge=>edge.B.Y%512===54);
        if(!sills.length||game.scene.children.filter(c=>c.name==='Race scenery').length!==2)throw Error('Missing viewing bays or scenery');
        for(const {A:a,B:b} of sills){
          const x=(a.X+b.X)/2,z=(a.Z+b.Z)/2,l=Math.hypot(b.X-a.X,b.Z-a.Z),dx=120*(b.Z-a.Z)/l,dz=-120*(b.X-a.X)/l;
          for(const y of [b.Y+42,b.Y+950])if(!w.getCollisionXYZ(x-dx,y,z-dz,x+dx,y,z+dz))throw Error('Fence collision failed');
        }
        const {A:a,B:b}=sills[0],x=(a.X+b.X)/2,z=(a.Z+b.Z)/2;
        const pos=game.craft.position;
        // First bay runs along the west side on both courses.
        pos.set(x+700,b.Y+42,z+850);game.craft.angle=Math.atan2(700,850);
        return sills.length;
      });
      if(process.env.HOVER_SCENERY_PREVIEW){await page.waitForTimeout(650);await page.screenshot({path:process.env.HOVER_SCENERY_PREVIEW+'-'+id+'-'+retro+'.jpg'});}
      assert.deepEqual(errors,[]);console.log('PASS',id,retro?'Retro':'Modern',n,'protected viewing bays at driving and jumping height');await page.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
