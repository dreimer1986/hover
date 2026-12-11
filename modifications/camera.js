/* Optional chase camera; craft physics retain their original position reference. */
(function(){
 const de=hoverLocale.lang==='de',t=(a,b)=>de?a:b;let enabled=false;
 const button=document.createElement('button');button.id='modern-camera';button.type='button';button.textContent=t('Außenansicht','Chase view');button.setAttribute('aria-pressed','false');button.hidden=true;document.getElementById('modern-toolbar').appendChild(button);
 button.onclick=()=>{enabled=!enabled;button.setAttribute('aria-pressed',String(enabled));};
 const ready=Hover.views.GameView.prototype.onGameReady;
 Hover.views.GameView.prototype.onGameReady=function(){
  const result=ready.call(this),g=this.game,model=Hover.Editor.schemeLoader.models[g.craftProfile.modelName];
  if(!model?.geometry)return result;
  const material=new THREE.MeshLambertMaterial({map:model.redDiffuseTexture||model.diffuseTexture,transparent:true,alphaTest:.1}),mesh=new THREE.Mesh(model.geometry,material);g.scene.add(mesh);g.chaseMesh=mesh;mesh.visible=false;
  const draw=g.draw;
  g.draw=function(dt){
   const target=g.spectatorCraft,wreck=!target&&g.wreckCameraPosition;
   g.chaseCameraEnabled=enabled||!!target||!!wreck;mesh.visible=!target&&!wreck&&enabled&&g.craft.cloakTime<=0;
   if(!target&&!enabled&&!wreck)return draw.call(this,dt);
   const craft=target||g.craft,pos=wreck||craft.position,front=g.camera.position,short=g.shortCamera.position,rx=g.camera.rotation.x,sx=g.shortCamera.rotation.x,light=g.spotLight.position,order=g.camera.rotation.order,shortOrder=g.shortCamera.rotation.order;
   let distance=window.HoverPreferences?.values.camera||430,camera=null;
   // Never push the camera inside the craft when a wall is immediately behind it.
   for(;distance>=240;distance-=40){const candidate=new THREE.Vector3(pos.x+Math.sin(craft.angle)*distance,pos.y+distance*.3,pos.z+Math.cos(craft.angle)*distance);if(g.raisedRaceDeck){
     const surface=g.world.getGroundHeightBelowPoint(new THREE.Vector3(candidate.x,candidate.y+96,candidate.z));
     candidate.y=Math.max(candidate.y,surface+64);
   }
   if(!g.world.getCollisionXYZ(pos.x,pos.y,pos.z,candidate.x,candidate.y,candidate.z)){camera=candidate;break;}}
   if(!camera){mesh.visible=false;if(!target)return draw.call(this,dt);camera=pos.clone();}
   g.camera.position=camera;g.shortCamera.position=camera;g.spotLight.position=camera.clone();g.camera.rotation.order=g.shortCamera.rotation.order='YXZ';g.camera.rotation.x=g.shortCamera.rotation.x=-.18;
   mesh.position.copy(pos);mesh.position.y-=60;mesh.rotation.y=craft.angle;
   material.map=craft.team==='blue'?(model.blueDiffuseTexture||model.diffuseTexture):model.redDiffuseTexture||model.diffuseTexture;
   const pilotAngle=g.craft.angle;if(target)g.craft.angle=target.angle;
   try{return draw.call(this,dt);}finally{g.craft.angle=pilotAngle;g.spotLight.position=light;g.camera.position=front;g.shortCamera.position=short;g.camera.rotation.x=rx;g.shortCamera.rotation.x=sx;g.camera.rotation.order=order;g.shortCamera.rotation.order=shortOrder;}
  };
  return result;
 };
 const update=HoverEnhanced.updateMap;
 HoverEnhanced.updateMap=function(game,view){update?.(game,view);button.hidden=!view?.playing||!game?.chaseMesh;};
})();

/* Draw a second view only while a pilot is using the mirror. Both cameras
   share the live scene, including pickups, other craft and gallery portraits. */
(()=>{
  const api=HoverEnhanced;
  const proto=Hover.views.GameView.prototype,ready=proto.onGameReady,remove=proto.remove;
  api.showMirror=()=>{
    const view=Hover.router.currentView;
    if(view?.playing&&!api.menuOpen&&!api.mapOpen)view.openMirror?.();
  };
  proto.onGameReady=function(){
    const result=ready.apply(this,arguments),game=this.game;
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
    canvas.className='hover-rearview';canvas.hidden=true;
    canvas.setAttribute('aria-label',hoverLocale.lang==='de'?'Rückspiegel':'Rear-view mirror');
    const hud=this.el.querySelector('#hud');
    hud.append(canvas);
    const camera=new THREE.PerspectiveCamera(54,3.5,game.camera.near,game.camera.far);
    let timer,last=-Infinity;
    this.openMirror=()=>{
      if(hud.querySelector('.hover-ceremony,.round-report:not(:empty)'))return;
      canvas.hidden=false;hud.classList.add('mirror-active');clearTimeout(timer);
      timer=setTimeout(()=>{canvas.hidden=true;hud.classList.remove('mirror-active');},5000);
    };
    this.releaseMirror=()=>clearTimeout(timer);
    const draw=game.draw;
    game.draw=function(dt){
      if(!canvas.hidden&&performance.now()-last>=33){
        last=performance.now();
        const gl=game.renderer,source=gl.domElement,craft=game.spectatorCraft||game.craft;
        const status=hud.querySelector('#race-hud:not([hidden]),#battle-hud:not([hidden])');
        const rect=status?.getBoundingClientRect(),hr=hud.getBoundingClientRect();
        canvas.style.removeProperty('width');canvas.style.removeProperty('height');
        if(rect?.width&&hr.width){
          const scale=hud.offsetWidth/hr.width;
          canvas.style.width=Math.max(canvas.offsetWidth,Math.ceil(rect.width*scale))+'px';
          canvas.style.height=Math.max(canvas.offsetHeight,Math.ceil(rect.height*scale))+'px';
        }
        const w=Math.min(source.width,384),h=Math.max(1,Math.min(source.height,Math.round(w*canvas.offsetHeight/Math.max(1,canvas.offsetWidth))));
        if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
        camera.aspect=w/h;camera.updateProjectionMatrix();camera.position.copy(craft.position);
        camera.rotation.y=craft.angle+Math.PI;camera.updateMatrixWorld();
        const own=game.chaseMesh,visible=own?.visible;if(own)own.visible=false;
        try{
          gl.setViewport(0,0,w,h);gl.setScissor(0,0,w,h);gl.enableScissorTest(true);gl.clear();
          gl.render(game.bgScene,camera);game.scene.onBeforeRender.call(game.scene,camera);game.world.draw(camera);Hover.sprites.draw(camera);gl.render(game.scene,camera);
          ctx.setTransform(-1,0,0,1,w,0);ctx.drawImage(source,0,source.height-h,w,h,0,0,w,h);
        }finally{
          if(own)own.visible=visible;
          gl.enableScissorTest(false);gl.setViewport(0,0,source.width,source.height);
        }
      }
      return draw.call(this,dt);
    };
    return result;
  };
  proto.remove=function(){this.releaseMirror?.();return remove.apply(this,arguments);};
})();
