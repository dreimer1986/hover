const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');

(async () => {
  const b = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try {
    const p = await b.newPage({locale:'de-DE'});
    await p.addInitScript(()=>sessionStorage.setItem('hover-input-ready','1'));
    await p.goto(process.env.HOVER_URL);
    for(const id of [62,63,64,65]){
      const labels=await p.evaluate(id=>['.race-track','#mp-arena','#mp-vote'].map(s=>document.querySelector(s+' option[value="'+id+'"]').textContent),id);
      for(const label of labels)assert(label.includes(['Stadt','Kanalisation','Burg','Neon Causeway'][id-62]));
    }
    for(const retro of [false,true]){
      await p.evaluate(retro=>HoverMaps.startBattle(retro,61),retro);
      await p.waitForFunction(()=>Hover.router.currentView.playing);
      await p.evaluate(retro=>{
        const g=Hover.router.currentView.game,w=g.world;
        const blocked=(x,y,z,X,Y,Z)=>!!w.getCollision(new THREE.Vector3(x,y,z),new THREE.Vector3(X,Y,Z));
        for(const [x,z] of [[5532,6250],[7432,6250],[10132,9900],[12032,9900]]){
          for(const y of [96,500])if(!blocked(x-160,y,z+625,x+160,y,z+625))throw Error('Open stair back at '+x);
          if(blocked(x-160,960,z+625,x+160,960,z+625))throw Error('Blocked deck at '+x);
        }
        for(const [x,z] of [[6482,6250],[11082,9900]]){
          if(blocked(x,96,z-160,x,96,z+1400))throw Error('Blocked bridge crossing');
        }
        if(!retro)return;
        // Draw an archived animated pickup before a later scenery mesh, as the game does.
        const group=Hover.sprites.groups.POD02,r=g.renderer;
        const camera=new THREE.PerspectiveCamera(60,1,1,10000);
        const point=new THREE.Vector3(0,0,-4*group.radius);
        group.addPoint(point);
        const scene=new THREE.Scene(),wall=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000),new THREE.MeshBasicMaterial({color:0xc933cd,side:THREE.DoubleSide}));
        wall.position.z=-2000;scene.add(wall);
        const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        function sample(withPod){
          r.clear();
          if(withPod)group.draw(camera);
          r.render(scene,camera);
          ctx.drawImage(r.domElement,0,0,128,128);
          return ctx.getImageData(0,0,128,128).data;
        }
        const plain=sample(false),drawn=sample(true);
        const diff=(x,y)=>[0,1,2].some(c=>Math.abs(plain[(y*128+x)*4+c]-drawn[(y*128+x)*4+c])>20);
        for(const x of [38,89])for(const y of [38,89])if(diff(x,y))throw Error('Opaque pickup corner');
        let ink=0;
        for(let x=45;x<83;x++)for(let y=45;y<83;y++)if(diff(x,y))ink++;
        if(ink<40)throw Error('Missing pickup artwork');
        group.removePoint(point);wall.geometry.dispose();wall.material.dispose();
      },retro);
      await p.evaluate(()=>HoverEnhanced.showHome());
      await p.waitForSelector('#enhanced-battle');
    }
    console.log('PASS German CTF course labels, four solid stair backs, two drive-through bridges and transparent Retro pickup corners');
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
