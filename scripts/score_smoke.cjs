const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage({locale:'en-US'}),errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
    await page.goto(process.env.HOVER_URL);
    await page.click('#enhanced-unlock');
    await page.click('#solo-options summary');
    await page.uncheck('#solo-bots');
    await page.selectOption('#modern-flags','3');
    await page.evaluate(()=>{
      const make=hoverChargeLane;
      window.hoverChargeLane=(...args)=>{
        const strip=make(...args);window.testLane=strip;
        return strip;
      };
    });
    async function music(name){
      await page.waitForFunction(name=>HoverAudio.score.playing&&HoverAudio.score.file.endsWith(name+'.m4a'),name);
    }
    await music('menu');
    const courses=await page.evaluate(()=>Array.from(document.querySelector('.race-track').options,o=>Number(o.value)));
    const tracks=['switchback','skyline','tidal','original','sewer','castle','neon'];
    for(const [index,id] of courses.entries()){
      await page.locator('#solo-retro').setChecked(index%2===1);
      await page.click('#enhanced-race');
      await page.selectOption('.race-track',String(id));
      await page.click('#race-launch');
      await page.waitForFunction(()=>HoverRace.driving);
      await music(id===62?'MUSIC.4108bf25':tracks[index]);
      const boost=await page.evaluate(()=>{
        const game=Hover.router.currentView.game,{lane,step}=testLane;
        if(game.world.map.MazeId>=62 && game.world.map.Floors.some(f=>f.Texture.includes('SLED')))throw Error('Steering pad on Original Cup circuit');
        const craft={position:new THREE.Vector3(),velocity:new THREE.Vector3(lane.dx*800,0,lane.dz*800)};
        for(let distance=-lane.halfLength;distance<lane.halfLength*.25;distance+=8){
          craft.position.set(lane.x+distance*lane.dx,lane.height+96,lane.z+distance*lane.dz);
          step(craft,.01);
        }
        const charged=step(craft,0).boost;
        craft.velocity.set(0,0,0);for(let n=0;n<200;n++)step(craft,.01);
        const drained=step(craft,0).boost;
        const size=game.scene.children.filter(s=>s.material?.color?.getHex()===0xffe682).length;
        if(!size)throw Error('Missing checkpoint markers');
        HoverRace.advance(1+size,null);game.updatePhysics(.016);
        if(game.finalLapMusic)throw Error('Early final lap music');
        HoverRace.advance(1+size*2,null);game.updatePhysics(.016);
        return [charged,drained];
      });
      assert(boost[0]>0);assert.equal(boost[1],0);
      await music(tracks[index]+'-final');
      await page.evaluate(()=>HoverEnhanced.showHome());
      await music('menu');
    }
    assert.deepEqual(errors,[]);console.log('PASS menu, seven regular/final themes and seven single-use charge lanes');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
