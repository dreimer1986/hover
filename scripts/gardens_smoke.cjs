const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage();
    await page.addInitScript(() => sessionStorage.setItem('hover-input-ready','1'));
    await page.goto(process.env.HOVER_URL);
    for (const retro of [true,false,true]) {
      await page.evaluate(style => HoverMaps.startBattle(style,59),retro);
      await page.waitForFunction(() => Hover.router.currentView.playing);
      const result = await page.evaluate(() => {
        const world=Hover.router.currentView.game.world;
        if(!world.map.Gardens)return world.map.Floors.filter(f=>f.Points[0].Y>1000).length;
        const blocked=(x,z,X,Z,y)=>!!world.getCollision(new THREE.Vector3(x,y,z),new THREE.Vector3(X,y,Z));
        for(const [index,plot] of world.map.Gardens.entries()){
          const {x,z,d,hedge,rocks,fences}=plot,gate=fences[3][1];
          if(blocked(x,gate-140,x,gate+140,96))throw Error('Blocked entrance '+index);
          if(!blocked(x-490,gate-140,x-490,gate+140,96))throw Error('Missing fence '+index);
          const cover=[...rocks.map(([a,b,r])=>[a,b,r]),[hedge.x,hedge.z,hedge.d]];
          for(const [a,b,size] of cover){
            if(!blocked(a,b-size-80,a,b+size+80,120))throw Error('Missing cover '+index);
          }
          if(blocked(x,z-d,x,z+d,2400))throw Error('Old tower collision '+index);
        }
        return world.map.Gardens.length;
      });
      assert.equal(result,9);
      await page.evaluate(()=>HoverEnhanced.showHome());
      await page.waitForSelector('#enhanced-battle');
    }
    console.log('PASS nine Retro plots, entrances, fences, solid cover and Modern towers after a style change');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
