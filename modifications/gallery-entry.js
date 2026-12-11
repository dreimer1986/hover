/* The credits use the normal GameView and its cockpit, controls and windows. */
(()=>{
  const id=9002, sequence='ibmab';
  let matched=0, starting=false, assets;
  async function load(){
    const response=await fetch('gallery/room.json');
    if(!response.ok)throw Error('Credits '+response.status);
    const room=await response.json(),images={};
    const names=new Set(['CBASE','FBASE','BACKGRND',...room.portraits.map(p=>p.texture)]);
    await Promise.all([...names].map(async name=>{
      const image=new Image();image.src='gallery/'+name+'.png';await image.decode();images[name]=image;
    }));
    return {room,images};
  }
  async function start(retro){
    if(retro&&window.HoverWindows?.launch('credits'))return;
    if(starting)return;
    starting=true;
    try{
      HoverAudio.unlock();
      assets=await (assets||load());
      const {room}=assets,[x,z]=room.start;
      const point=(X,Z,Y=0)=>({X,Y,Z});
      const floor=[[6144,6144],[7168,4096],[8192,4096],[9216,6144],[9216,10808],[6144,10808],[6144,6144]];
      Hover.json.mazes[id]={MazeId:id,Name:'Credits',Scheme:'Maze1',Order:0,
        Floors:[{Texture:'FBASE_01',Points:floor.reverse().map(([a,b])=>point(a,b))}],
        Walls:room.walls.map(({segment:[a,b,c,d],bottom,top})=>({...Hover.json.mazes[44].Walls[0],A:point(a,b,bottom),B:point(c,d,top)})),
        Spawns:[{...point(x,z,96),Team:'RED'}],Flags:[],Pods:[],Beacons:[]};
      await HoverCrafts.ready;Hover.retro=retro;
      await new Promise(resolve=>Hover.audio.loadSounds(resolve));
      Hover.router.navigate('credits',{trigger:false});
      Hover.router.setCurrentView(new Hover.views.GameView({credits:true,singleArena:true,
        mazeId:id,soloBots:false,retro,craftProfile:Hover.Profiles[HoverEnhanced.controls.get('modern-craft').value]}));
    }catch(error){assets=null;alert('Hover! · Credits\n'+error.message);}
    finally{starting=false;}
  }
  window.HoverCredits={start};
  const proto=Hover.views.GameView.prototype,ready=proto.onSoundAndGameReady,remove=proto.remove;
  proto.onSoundAndGameReady=function(){
    if(!this.options.credits)return ready.apply(this,arguments);
    const game=this.game,{room,images}=assets,scene=new THREE.Scene(),textures=[],materials=[],geometries=[];
    const paint=(name,u=1,v=1)=>{
      const tex=new THREE.Texture(images[name]);tex.needsUpdate=true;
      tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(u,v);
      tex.magFilter=Hover.retro?THREE.NearestFilter:THREE.LinearFilter;
      textures.push(tex);
      const mat=new THREE.MeshBasicMaterial({map:tex,alphaTest:.5});materials.push(mat);return mat;
    };
    function plane(width,height,material){
      const geom=new THREE.PlaneGeometry(width,height);geometries.push(geom);
      const mesh=new THREE.Mesh(geom,material);scene.add(mesh);return mesh;
    }
    function wall(segment,bottom,top,name,repeat){
      const [x,z,b,d]=segment,w=Math.hypot(b-x,d-z),h=top-bottom;
      const mesh=plane(w,h,paint(name,repeat?w/256:1,repeat?h/256:1));
      mesh.rotation.y=-Math.atan2(d-z,b-x);mesh.position.set((x+b)/2,(bottom+top)/2,(z+d)/2);
    }
    for(const {segment:s,bottom,top,front,back} of room.walls){
      wall(s,bottom,top,front,true);wall([s[2],s[3],s[0],s[1]],bottom,top,back,true);
    }
    for(const {segment:s,texture} of room.portraits){
      const [x,z,b,d]=s;
      const facesInside=(z-d)*(7680-x)+(b-x)*(7452-z)>0;
      wall(facesInside?s:[b,d,x,z],0,256,texture,false);
    }
    for(const [name,y,angle] of [['FBASE',0,-Math.PI/2],['CBASE',512,Math.PI/2]]){
      const mesh=plane(4096,7168,paint(name,16,28));mesh.rotation.x=angle;mesh.position.set(7680,y,7452);
    }
    game.world.draw=(camera,glow)=>{if(!glow)game.renderer.render(scene,camera);};
    game.craft.angle=-Math.PI/2-room.start[2]*Math.PI/256;
    this.disposeGallery=()=>{for(const r of [...textures,...materials,...geometries])r.dispose();};
    return ready.apply(this,arguments);
  };
  proto.remove=function(){this.disposeGallery?.();return remove.apply(this,arguments);};
  addEventListener('blur',()=>matched=0);
  addEventListener('keyup',event=>{if(!event.ctrlKey)matched=0;},true);
  addEventListener('keydown',event=>{
    if(event.repeat)return;
    if(!event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||
       Hover.router?.currentView?.id!=='homeView'||HoverEnhanced.sectionOpen||
       window.HoverWindows?.desktopActive||document.querySelector('dialog[open]')||
       event.target.closest?.('input,textarea,select,[contenteditable=true]')){
      matched=0;return;
    }
    const key=event.key.toLowerCase();
    if(key!==sequence[matched])matched=0;
    if(key!==sequence[matched])return;
    event.preventDefault();event.stopImmediatePropagation();
    if(++matched===sequence.length){matched=0;start(HoverEnhanced.menuIsRetro());}
  },true);
})();
