const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    for(const retro of [false,true]){
      const page=await browser.newPage({viewport:{width:1280,height:720}});
      await page.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
      await page.goto(process.env.HOVER_URL||'http://127.0.0.1:8787/play/modified/');
      await page.click('#enhanced-unlock');
      await page.click('#solo-options summary');
      await page.locator('#solo-bots').uncheck();
      await page.locator('#solo-retro').setChecked(retro);
      await page.click('#enhanced-race');
      await page.selectOption('.race-track','50');
      await page.click('#race-launch');
      await page.waitForSelector('#race-hud');
      await page.evaluate(()=>{
        const game=Hover.router.currentView.game;
        document.querySelector('#modern-camera').click();
        game.craft.position.set(15700,96,2060);game.craft.angle=Math.atan2(-3840,-3328);
        const geometry=new THREE.Geometry();
        for(const floor of game.world.map.Floors){
          if(!floor.Points[0].Y)continue;
          const n=geometry.vertices.length;
          for(const p of floor.Points.slice(0,4))geometry.vertices.push(new THREE.Vector3(p.X,p.Y-6,p.Z));
          geometry.faces.push(new THREE.Face3(n,n+1,n+2),new THREE.Face3(n,n+2,n+3));
        }
        window.testMarker=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:0xff00ff,side:THREE.DoubleSide}));
        game.scene.add(testMarker);
      });
      async function visiblePixels(){
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        const png=await page.screenshot();
        return page.evaluate(async data=>{
          const bitmap=await createImageBitmap(await (await fetch('data:image/png;base64,'+data)).blob());
          const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
          const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);
          const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
          let count=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]>248&&pixels[i+1]<8&&pixels[i+2]>248)count++;
          return count;
        },png.toString('base64'));
      }
      assert.equal(await visiblePixels(),0,'Marker below elevated treads');
      await page.evaluate(()=>testMarker.position.y+=16);
      assert(await visiblePixels()>1000,'Positive control above treads');
      await page.close();
      console.log('PASS chase camera stair occlusion',retro?'Retro':'Modern');
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
