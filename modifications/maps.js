/* Local, data-only map library. Includes the bundled fourth arena; archived editions remain unchanged. */
(function(){
 'use strict';
 const api=HoverEnhanced,t=(de,en)=>hoverLocale.lang==='de'?de:en,entries=new Map();let db,activeSkin=null,busy=false;
 const panel=document.createElement('div');panel.id='map-library';panel.innerHTML=`<p>${t('Karte und Spielmodus wählen. In einer Lobby kann der Gastgeber die Karte mit allen Piloten teilen.','Choose a map and game mode. In a lobby the host can share the map with all pilots.')}</p><input id="map-file" type="file" accept=".json"><button id="map-import">${t('Karte importieren','Import map')}</button><button id="map-depot">Depot Loop · CTF / Battle / ${t('Rennen','Race')}</button><a href="tiled/hover.js" download> Tiled Add-on </a><button id="map-example">${t('Neon Causeway laden','Load Neon Causeway')}</button><label>${t('Karte','Map')}<select id="map-select"></select></label><canvas id="map-preview" width="640" height="480" style="width:100%;max-width:640px"></canvas><p id="map-info"></p><label>${t('Spielmodus','Game mode')}<select id="map-game"><option value="56">CTF</option><option value="57">${t('Rennen','Race')}</option><option value="58">Battle</option></select></label><div id="map-route" hidden><button id="map-draw">${t('Rennlinie zeichnen','Draw racing line')}</button> <button id="map-undo" hidden>${t('Letzten Punkt entfernen','Undo last point')}</button><button id="map-save-route" hidden>${t('Als Kopie speichern','Save as a copy')}</button><label id="map-height-label" hidden>${t('Fahrbahnhöhe','Road elevation')} <input id="map-height" type="number" value="0"></label><label><input id="map-items" type="checkbox">${t('Mit Items','With items')}</label><label hidden><input id="map-damage" type="checkbox">${t('Waffenschaden und Reparaturspur','Weapon damage and repair lane')}</label></div><label>${t('Darstellung','Graphics')}<select id="map-mode"><option>Modern</option><option>Retro</option></select></label><label>${t('Flaggen pro Team','Flags per team')}<select id="map-flags"><option>3</option><option>4</option><option>5</option><option>6</option></select></label><p>${t('Verwendet das im Hauptmenü gewählte Schiff.','Uses the craft selected on the home screen.')}</p><button id="map-play">${t('Karte starten','Play map')}</button><button id="map-share">${t('Für Multiplayer-Lobby wählen','Select for multiplayer lobby')}</button><button id="map-export">${t('Exportieren','Export')}</button><button id="map-delete">${t('Löschen','Delete')}</button><p id="map-status" role="status"></p>`;
 api.registerSection('maps',t('Eigene Karten','Custom maps'),panel);
 const $=id=>panel.querySelector('#'+id),message=text=>$('map-status').textContent=text;
 api.onMenuTheme(retro=>{$('map-mode').value=retro?'Retro':'Modern';});
 function tx(mode,fn){return new Promise((resolve,reject)=>{if(!db)return reject(Error(t('Browserspeicher nicht verfügbar.','Browser storage unavailable.')));const transaction=db.transaction('maps',mode),request=fn(transaction.objectStore('maps'));let result;request.onsuccess=()=>result=request.result;transaction.oncomplete=()=>resolve(result);transaction.onerror=()=>reject(transaction.error);transaction.onabort=()=>reject(transaction.error||Error('Storage operation aborted'));});}
 async function checked(raw){
  const data=HoverMapFormat.validate(raw),json=JSON.stringify(data),bytes=new TextEncoder().encode(json);
  if(bytes.length>HoverMapFormat.limits.bytes)throw Error('Map exceeds 16 MiB');
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  const hash=[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
  const images={},cache=new Map();
  async function loadBank(bank,prefix){
   for(const [key,src] of Object.entries(bank)){
    if(!cache.has(src)){
     if(!src.startsWith('data:image/png;base64,iVBORw0KGgo')&&!src.startsWith('data:image/jpeg;base64,/9j/'))throw Error('Expected PNG/JPEG image data');
     const image=new Image();image.src=src;await image.decode();
     if(image.width>4096||image.height>4096||!image.width||!image.height)throw Error('Texture exceeds 4096 pixels');
     cache.set(src,image);
    }
    images[prefix+key]=cache.get(src);
   }
  }
  await loadBank(data.assets,'');await loadBank(data.retroAssets||{},'retro_');
  return {hash,data,json,images};
 }
 async function add(raw){const entry=await checked(raw);if(entries.size>=HoverMapFormat.limits.stored&&!entries.has(entry.hash))throw Error('Map library limit: 8');await tx('readwrite',s=>s.put({hash:entry.hash,json:entry.json}));entries.set(entry.hash,entry);refresh(entry.hash);return entry;}
 function selected(){const entry=entries.get($('map-select').value);if(!entry)throw Error(t('Zuerst eine Karte importieren.','Import a map first.'));return entry;}
 function refresh(hash){const select=$('map-select');select.replaceChildren(...[...entries.values()].map(e=>new Option(e.data.name,e.hash)));if(hash)select.value=hash;preview();}
 function preview(){const e=entries.get($('map-select').value),canvas=$('map-preview'),ctx=canvas.getContext('2d');ctx.fillStyle='#120c20';ctx.fillRect(0,0,640,480);for(const id of ['map-play','map-share','map-export','map-delete'])$(id).disabled=!e;if(!e){$('map-info').textContent='';return;}const {maze,bounds:b}=e.data,scale=Math.min(600/(b.maxX-b.minX),440/(b.maxZ-b.minZ)),x=v=>20+(v-b.minX)*scale,z=v=>20+(v-b.minZ)*scale;for(const floor of maze.Floors){ctx.beginPath();floor.Points.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](x(p.X),z(p.Z)));ctx.fillStyle=floor.Points[0].Y>0?'#28546b':'#24263d';ctx.fill();}ctx.strokeStyle='#62e8f1';for(const wall of maze.Walls){ctx.beginPath();ctx.moveTo(x(wall.A.X),z(wall.A.Z));ctx.lineTo(x(wall.B.X),z(wall.B.Z));ctx.stroke();}for(const f of maze.Flags){ctx.fillStyle=f.Team==='RED'?'#ff688b':'#60aaff';ctx.fillRect(x(f.X)-3,z(f.Z)-3,6,6);}const route=drawing||e.data.route||[];
 if(+$('map-game').value===57&&route.length){ctx.strokeStyle='#ffcb47';ctx.beginPath();route.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](x(p.X),z(p.Z)));if(!drawing)ctx.closePath();ctx.stroke();for(const p of route)ctx.fillRect(x(p.X)-2,z(p.Z)-2,4,4);}
 $('map-info').textContent=`${e.data.name} · ${e.data.author} · ${b.maxX-b.minX} × ${b.maxZ-b.minZ} · ${maze.Floors.length} ${t('Bodenflächen','floor polygons')}. ${e.data.description}`;}
 async function action(fn){if(busy)return;busy=true;panel.setAttribute('aria-busy','true');message(t('Bitte warten …','Please wait …'));try{await ready;await fn();message(t('Fertig.','Done.'));}catch(e){message(e.message);}finally{busy=false;panel.setAttribute('aria-busy','false');}}
 $('map-import').onclick=()=>action(async()=>{const file=$('map-file').files[0];if(!file)throw Error('Select a .hovermap.json file');if(file.size>HoverMapFormat.limits.bytes)throw Error('Map exceeds 16 MiB');await add(await file.text());});
 $('map-depot').onclick=()=>action(async()=>{const r=await fetch('maps/Depot-Loop.hovermap.json');if(!r.ok)throw Error('Depot Loop download failed');await add(await r.text());});
 $('map-example').onclick=()=>action(async()=>{const response=await fetch('maps/Neon-Causeway.hovermap.json',{cache:'no-cache'});if(!response.ok)throw Error('Example download failed');await add(await response.text());});
 let drawing=null;
 function controls(){
  $('map-damage').parentElement.hidden=Number($('map-game').value)!==57||!$('map-items').checked;
  const race=+$('map-game').value===57;
  $('map-route').hidden=!race;$('map-flags').parentElement.hidden=+$('map-game').value===58;
  $('map-flags').parentElement.firstChild.textContent=race?t('Runden','Laps'):t('Flaggen pro Team','Flags per team');
  $('map-draw').textContent=drawing?t('Abbrechen','Cancel'):t('Rennlinie zeichnen','Draw racing line');
  $('map-undo').hidden=$('map-save-route').hidden=$('map-height-label').hidden=!drawing;
  preview();
 }
 $('map-items').onchange=controls;
 $('map-select').onchange=$('map-game').onchange=()=>{drawing=null;controls();};
 $('map-draw').onclick=()=>{drawing=drawing?null:[];controls();message(drawing?t('Eckpunkte der Runde der Reihe nach anklicken. Start/Ziel liegt in der Mitte der ersten Strecke.','Click circuit corners in order. Start/finish is midway along the first segment.'):'');};
 $('map-preview').onclick=event=>{
  if(!drawing)return;
  const canvas=$('map-preview'),rect=canvas.getBoundingClientRect(),b=selected().data.bounds;
  const scale=Math.min(600/(b.maxX-b.minX),440/(b.maxZ-b.minZ));
  drawing.push({X:Math.round(b.minX+((event.clientX-rect.left)*640/rect.width-20)/scale),Z:Math.round(b.minZ+((event.clientY-rect.top)*480/rect.height-20)/scale),Y:Number($('map-height').value),width:768});preview();
 };
 $('map-undo').onclick=()=>{drawing?.pop();preview();};
 $('map-save-route').onclick=()=>action(async()=>{await add({...selected().data,name:selected().data.name.slice(0,51)+t(' · Rennen',' · Race'),route:drawing});drawing=null;controls();});

 $('map-delete').onclick=()=>action(async()=>{const e=selected();await tx('readwrite',s=>s.delete(e.hash));entries.delete(e.hash);refresh();});
 $('map-export').onclick=()=>action(async()=>{const e=selected(),url=URL.createObjectURL(new Blob([e.json],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=e.data.name.replace(/[^\w-]/g,'_')+'.hovermap.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 function texture(image,name,retro,sky=false){const canvas=document.createElement('canvas');canvas.width=sky?1024:512;canvas.height=512;canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);const tex=new THREE.Texture(canvas);tex.name=name;tex.originalWidth=tex.originalHeight=512;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.magFilter=retro?THREE.NearestFilter:THREE.LinearFilter;tex.minFilter=THREE.LinearMipMapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;}
 // Load the bundled arena on demand, without using or depending on IndexedDB.
 const builtinId=48;let builtinPromise;
 function loadBuiltin(){if(!builtinPromise)builtinPromise=fetch('maps/Neon-Causeway.hovermap.json',{cache:'no-cache'}).then(response=>{if(!response.ok)throw Error('Neon Causeway download failed');return response.text();}).then(checked).catch(error=>{builtinPromise=null;throw error;});return builtinPromise;}
 const access=Hover.Editor.dataAccess,getMaze=access.getMazeById;
 const battleSources={51:51,52:44,53:46,54:47,55:48,59:59,61:61};
 const isBattle=id=>Number(id)===58||Object.hasOwn(battleSources,id);
 const packagedArenas={59:'Skyline-Gardens',61:'Freight-Yard'},arenaCache=new Map();
 function loadPackaged(id){
  if(!arenaCache.has(id))arenaCache.set(id,fetch('maps/'+packagedArenas[id]+'.hovermap.json').then(response=>{
   if(!response.ok)throw Error(packagedArenas[id]+' download failed');
   return response.text();
  }).then(checked).catch(error=>{arenaCache.delete(id);throw error;}));
  return arenaCache.get(id);
 }
 let current=null;
 let openArena;
 function loadOpen(){
  if(!openArena)openArena=Promise.all(['Neon-Causeway-open-battle-layout.hovermap.json','battle-stairs.json'].map(async file=>{
   const response=await fetch('maps/'+file);if(!response.ok)throw Error('Battle arena download failed');return response.json();
  })).then(([raw,stairs])=>{raw.maze.Walls.push(...stairs.Walls);raw.maze.Floors.push(...stairs.Floors);return checked(raw);}).catch(error=>{openArena=null;throw error;});
  return openArena;
 }
 access.getMazeById=function(id,callback){
  const source=battleSources[id]??Number(id);
  const deliver=maze=>{
   if(isBattle(id))maze={...maze,MazeId:Number(id),ArcadePods:maze.Pods,Flags:[],Pods:[]};
   if(Number(id)===59&&Hover.retro)HoverBattle.plantGardens(maze);
   callback(maze);
  };
  if([56,57,58].includes(Number(id))&&current){
   activeSkin=current;
   try{return deliver(structuredClone(Hover.json.mazes[id]));}finally{activeSkin=null;}
  }
  if(!packagedArenas[source]&&source!==51&&source!==builtinId)return getMaze.call(this,source,deliver);
  return (packagedArenas[source]?loadPackaged(source):source===51?loadOpen():loadBuiltin()).then(entry=>{activeSkin=entry;try{deliver(JSON.parse(JSON.stringify({...entry.data.maze,MazeId:source})));}finally{activeSkin=null;}}).catch(error=>{const el=document.getElementById('gameLoadingText');if(el)el.textContent=error.message;});
 };
 const loader=Hover.Editor.schemeLoader,load=loader.loadSchemeByName;
 loader.loadSchemeByName=function(name,callback){
  const skin=activeSkin;
  return load.call(this,name,()=>{
   if(skin){
    const retro=Hover.retro,images={...skin.images};
    if(retro)for(const key of Object.keys(skin.data.retroAssets||{}))images[key]=images['retro_'+key];
    for(const key of Object.keys(skin.data.assets)){
     const id={wall:'CUSTOM_WALL',floor:'CUSTOM_FLOOR',sky:'BACKGRND'}[key]||key;
     this.textures[id]=texture(images[key],id,retro,key==='sky');
     if(key==='wall'||key==='floor'){
      const mask=skin.data.name==='Neon Causeway'?HoverNeonLighting.mask(images[key]):images[key];
      this.textures[id+'_GLOW']=texture(mask,id+'_GLOW',retro);
     }
    }
   }
   callback();
  });
 };
 // A bounded uniform grid covers the entire imported arena, including negative coordinates.
 function collisionIndex(world){const steps=new Set(world.map.Walls.filter(w=>w.Step).map(w=>[w.A.X,w.A.Z,w.B.X,w.B.Z,w.A.Y,w.B.Y].join(',')));world.collisionWalls=world.collisionWalls.filter(w=>!steps.has([w[0].x,w[0].z,w[1].x,w[1].z,w[0].y,w[1].y].join(','))&&!steps.has([w[1].x,w[1].z,w[0].x,w[0].z,w[0].y,w[1].y].join(',')));const size=1024,cells=new Map();for(const wall of world.collisionWalls){const a=wall[0],b=wall[1];for(let x=Math.floor(Math.min(a.x,b.x)/size);x<=Math.floor(Math.max(a.x,b.x)/size);x++)for(let z=Math.floor(Math.min(a.z,b.z)/size);z<=Math.floor(Math.max(a.z,b.z)/size);z++){const key=x+','+z;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(wall);}}const root=world.wallQuad.root;world.wallQuad={root,getCollisionChildren(query,result){const left=query.topLeft?.x??Math.min(query.x1,query.x2),right=query.bottomRight?.x??Math.max(query.x1,query.x2),top=query.topLeft?.y??Math.min(query.y1,query.y2),bottom=query.bottomRight?.y??Math.max(query.y1,query.y2),seen=new Set(result);for(let x=Math.floor(left/size);x<=Math.floor(right/size);x++)for(let z=Math.floor(top/size);z<=Math.floor(bottom/size);z++)for(const wall of cells.get(x+','+z)||[])if(!seen.has(wall)){seen.add(wall);result.push(wall);}}};}
 const proto=Hover.views.GameView.prototype,initialize=proto.initialize,onReady=proto.onSoundAndGameReady,render=proto.render;
 proto.mazeIds=[44,46,47,builtinId];
 proto.initialize=function(){if(this.options.singleArena||this.options.customMap||isBattle(this.options.mazeId))this.mazeIds=[this.options.mazeId];const result=initialize.call(this);if(this.options.customMap||[48,51,55,59,61].includes(Number(this.options.mazeId))){const game=this.game,loaded=game.mapLoaded;game.mapLoaded=function(){const result=loaded.apply(this,arguments);collisionIndex(this.world);HoverNeonLighting.install(this.world);if(!this.gameId)HoverMapAI.install(this.world);return result;};}return result;};
 proto.render=function(){const result=render.call(this);if(this.options.customMap||[48,51,55,59,61].includes(Number(this.options.mazeId))){const text=this.el.querySelector('#gameLoadingText');if(text)text.textContent=isBattle(this.options.mazeId)?'Battle':this.options.customMap?t('Karte wird geladen: ','Loading map: ')+this.options.customMapName:t('Karte 4 wird geladen: Neon Causeway','Loading map 4: Neon Causeway');}return result;};
 proto.onSoundAndGameReady=function(){if(!this.options.gameId&&!this.options.practice){if(!this.game.world.customNavigation){collisionIndex(this.game.world);HoverMapAI.install(this.game.world);}HoverMapAI.drive(this.game.world,this.game.world.drones,this.options.aiDifficulty);}if(this.options.customMap||[48,51,55,59,61].includes(Number(this.options.mazeId))){collisionIndex(this.game.world);for(const camera of [this.game.camera])if(camera){camera.far=100000;camera.updateProjectionMatrix();}const bg=this.game.bg;if(bg){bg.geometry.dispose();bg.geometry=new THREE.CylinderGeometry(1000,1000,1000,64,1,true);bg.rotation.z=0;}}return onReady.call(this);};
 function prepare(entry,id){
  const {maze,route}=entry.data;
  if(id===57)HoverRace.registerMap(entry,id);
  const map={...maze,MazeId:id};
  if(id===57){
   map.Flags=[];map.Pods=[];
   const [a,b]=route,dist=Math.hypot(b.X-a.X,b.Z-a.Z),dx=(b.X-a.X)/dist,dz=(b.Z-a.Z)/dist;
   map.Spawns=Array.from({length:8},(_,i)=>{
    const lane=i%2?160:-160,back=Math.min(dist*.42,240+Math.floor(i/2)*310);
    return {X:(a.X+b.X)/2-dx*back+dz*lane,Y:(a.Y+b.Y)/2+96,Z:(a.Z+b.Z)/2-dz*back-dx*lane,Team:i===0?'RED':'BLUE'};
   });
  }
  if(id===58&&!map.Pods.length)map.Pods=map.Beacons.map(p=>({...p,Y:p.Y+96}));
  current=entry;Hover.json.mazes[id]=map;
 }
 async function start(entry,retro,count,id=56){
  if(window.HoverMultiplayer?.room)throw Error(t('Zuerst die Lobby verlassen.','Leave the lobby first.'));
  prepare(entry,id);await HoverCrafts.ready;HoverAudio.unlock();Hover.retro=retro;await new Promise(resolve=>Hover.audio.loadSounds(resolve));
  Hover.settings.setIntroMessageShown(true);api.closeSection();Hover.router.navigate('custom-map',{trigger:false});
  const bots=api.controls.get('solo-bots').checked;
  Hover.router.setCurrentView(new Hover.views.GameView({mazeId:id,customMap:entry.hash,customMapName:entry.data.name,retro,flagCount:count,raceLaps:count,raceDamage:id===57&&$('map-items').checked&&$('map-damage').checked,raceItems:id===57&&$('map-items').checked,raceBot:bots,soloBots:bots,battle:id===58,aiDifficulty:api.controls.get('modern-ai')?.value||'normal',craftProfile:Hover.Profiles[api.controls.get('modern-craft').value]}));
 }
 $('map-play').onclick=()=>action(()=>start(selected(),$('map-mode').value==='Retro',Number($('map-flags').value),Number($('map-game').value)));
 $('map-share').onclick=()=>action(()=>HoverMultiplayer.selectMap(selected(),Number($('map-game').value),$('map-mode').value==='Retro',Number($('map-flags').value), $('map-items').checked,Number($('map-game').value)===57&&$('map-items').checked&&$('map-damage').checked));
 const ready=(async()=>{db=await new Promise((resolve,reject)=>{const request=indexedDB.open('hover-maps',1);request.onupgradeneeded=()=>request.result.createObjectStore('maps',{keyPath:'hash'});request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});for(const saved of (await tx('readonly',s=>s.getAll())).slice(0,HoverMapFormat.limits.stored)){try{const entry=await checked(saved.json);if(saved.hash!==entry.hash)throw Error('Checksum mismatch');entries.set(entry.hash,entry);}catch(e){message(e.message);}}refresh();})();ready.catch(e=>message(e.message));
 async function startBattle(retro,mazeId=51){
  if(window.HoverMultiplayer?.room)throw Error(t('Zuerst die Lobby verlassen.','Leave the lobby first.'));
  if(packagedArenas[mazeId])await loadPackaged(mazeId);if(mazeId===51)await loadOpen();if(mazeId===55)await loadBuiltin();
  await HoverCrafts.ready;HoverAudio.unlock();Hover.retro=retro;await new Promise(resolve=>Hover.audio.loadSounds(resolve));
  api.closeSection();Hover.settings.setIntroMessageShown(true);Hover.router.navigate('battle',{trigger:false});
  Hover.router.setCurrentView(new Hover.views.GameView({mazeId,retro,soloBots:api.controls.get('solo-bots').checked,battle:true,craftProfile:Hover.Profiles[api.controls.get('modern-craft').value]}));
 }
 window.HoverMaps= {ready,add,checked,prepare,start,startBattle,isBattle,list:()=>[...entries.values()],collisionIndex};preview();
})();
