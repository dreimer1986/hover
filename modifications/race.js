/* Extended edition only. The site builder embeds the same course the server reads. */
(function () {
  'use strict';
  const course = /* COURSE */ null;
  const api = HoverEnhanced;
  const t = (de, en) => hoverLocale.lang === 'de' ? de : en;
  const point = (X, Z, Y = 0) => ({X, Y, Z});
  const corners = course.corners.map(([x,z]) => point(x,z));
  const size = corners.length;
  const gates = corners.map((a,i) => {
    const b = corners[(i+1)%size], length = Math.hypot(b.X-a.X,b.Z-a.Z);
    const dx = (b.X-a.X)/length, dz = (b.Z-a.Z)/length;
    return {x:(a.X+b.X)/2,z:(a.Z+b.Z)/2,dx,dz};
  });
  const walls = [];
  const floors = [];
  const edges = [-1,1].map(side => corners.map((p,i) => {
    const a = gates[(i+size-1)%size], b = gates[i];
    const scale = side*course.halfWidth/(1+a.dx*b.dx+a.dz*b.dz);
    return point(Math.round(p.X+scale*(a.dz+b.dz)),Math.round(p.Z-scale*(a.dx+b.dx)));
  }));
  for (let i=0;i<size;i++) {
    const j=(i+1)%size;
    for (const edge of edges) walls.push({...Hover.json.mazes[44].Walls[0],DoubleSided:true,A:edge[i],B:{...edge[j],Y:640}});
    floors.push({Texture:'FBASE_01', Points:[edges[0][i],edges[0][j],edges[1][j],edges[1][i],edges[0][i]]});
  }
  Hover.json.mazes[course.id]={MazeId:course.id,Name:course.name,Scheme:'Maze1',Order:0,Walls:walls,Floors:floors,
    Flags:[],Pods:[],Beacons:corners,Spawns:course.Spawns};
  function crosses(a,b,g) {
    const before=(a.x-g.x)*g.dx+(a.z-g.z)*g.dz;
    const after=(b.x-g.x)*g.dx+(b.z-g.z)*g.dz;
    if(before>=0||after<0||a.distanceTo(b)>1600)return false;
    const k=-before/(after-before),height=a.y+k*(b.y-a.y);
    return height>=0&&height<=640&&Math.abs((a.x+k*(b.x-a.x)-g.x)*g.dz-(a.z+k*(b.z-a.z)-g.z)*g.dx)<=course.halfWidth;
  }
  // Tune live race instances only. Network prediction and the host use the same profile.
  const pacing=HoverRacePacing(course.corners);
  const tuned=new WeakMap();
  function tune(craft){
    if(!craft||tuned.has(craft))return;
    const base=HoverRaceProfile(craft);
    tuned.set(craft,{base,factor:1});
    Object.assign(craft,base);
  }
  function adjust(craft,target,dt){
    if(!craft)return;
    tune(craft);
    const state=tuned.get(craft);
    state.factor+=(target-state.factor)*(-Math.expm1(-dt/1.5));
    craft.maxSpeed=Math.max(1832/20,Math.min(2015/20,state.base.maxSpeed*state.factor));
    craft.acceleration=state.base.acceleration*state.factor;
  }
  function driver(controller,difficulty) {
    const c=controller.craft||controller.craftObj;
    tune(c);
    let target=1;
    const pace={easy:.70,normal:.87,hard:1}[difficulty]||.87;
    controller.update=function(dt){
      const p=c.position,b=corners[target],dx=b.X-p.x,dz=b.Z-p.z;
      const distance=Math.max(1,Math.hypot(dx,dz));
      const speed=Math.hypot(c.velocity.x,c.velocity.z);
      if(distance<Math.min(840,450+speed*.23))target=(target+1)%size;
      // Brake before the bend; use the ship's thrust to redirect existing momentum.
      const limit=Math.min(c.maxSpeed*20*pace,Math.sqrt(600**2+2*c.acceleration*230*distance));
      const desired=Math.atan2(-(dx/distance*limit-c.velocity.x*.78),-(dz/distance*limit-c.velocity.z*.78));
      const delta=Math.atan2(Math.sin(desired-c.angle),Math.cos(desired-c.angle));
      const steer=Math.max(-1,Math.min(1,-2.8*(delta-c.turnRate*2.6)));
      c.update(dt,steer,Math.abs(delta)<.95&&speed<limit?1:0);
    };
  }
  function finishBanner(retro){
    const canvas=document.createElement('canvas');
    canvas.width=128;canvas.height=32;
    const ctx=canvas.getContext('2d');
    for(let y=0;y<4;y++)for(let x=0;x<16;x++){
      ctx.fillStyle=(x+y)%2?'#141421':'#ffffff';
      ctx.fillRect(x*8,y*8,8,8);
    }
    const texture=new THREE.Texture(canvas);
    texture.magFilter=THREE.NearestFilter;texture.needsUpdate=true;
    const material=new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,
      transparent:!retro,opacity:retro?1:.32,depthWrite:retro});
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(course.halfWidth*2,retro?180:490),material);
    const gate=gates[0];
    mesh.rotation.y=Math.atan2(gate.dx,gate.dz);
    mesh.position.set(gate.x,retro?540:365,gate.z);
    return mesh;
  }
  const panel=document.createElement('div');
  panel.innerHTML='<p>'+t('Drei fliegende Runden. Durchfahre jedes leuchtende Tor der Reihe nach.','Three flying laps. Cross each highlighted gate in order.')+'</p><label><input type="checkbox" class="race-retro"> Retro</label> <label><input type="checkbox" class="race-bot" checked> '+t('KI mitfahren lassen','Race with AI')+'</label> <button type="button">▶ Switchback Circuit</button>';
  api.registerSection('race',t('Zeitfahren','Time trial'),panel);
  panel.querySelector('button').onclick=async()=>{
    if(window.HoverMultiplayer?.room)return alert(t('Bitte zuerst die Lobby verlassen.','Leave the lobby first.'));
    await HoverCrafts.ready;HoverAudio.unlock();
    const retro=panel.querySelector('.race-retro').checked;
    Hover.retro=retro;await new Promise(resolve=>Hover.audio.loadSounds(resolve));
    Hover.settings.setIntroMessageShown(true);api.closeSection();Hover.router.navigate('time-trial',{trigger:false});
    Hover.router.setCurrentView(new Hover.views.GameView({mazeId:course.id,retro,aiDifficulty:document.getElementById('modern-ai')?.value||'normal',raceBot:panel.querySelector('.race-bot').checked,
      craftProfile:Hover.Profiles[api.controls.get('modern-craft').value]}));
  };
  const hud=document.createElement('div');
  hud.id='race-hud';hud.hidden=true;hud.innerHTML='<strong></strong><br><span></span> <button type="button">'+t('Hauptmenü','Home')+'</button>';
  document.body.append(hud);hud.querySelector('button').onclick=()=>api.showHome();
  let active=null;
  function advance(count,time){if(active){active.count=count;active.finish=time;}}
  window.HoverRace={advance,driver,tune,field(rows){if(active)active.factors=pacing.factors(rows);}};
  const proto=Hover.views.GameView.prototype,init=proto.initialize,ready=proto.onSoundAndGameReady,remove=proto.remove;
  proto.initialize=function(){
    if(this.options.mazeId===course.id)this.mazeIds=[course.id];
    const result=init.call(this);
    if(this.options.mazeId===course.id){const loading=this.el.querySelector('#gameLoadingText');if(loading)loading.textContent=course.name;}
    if(this.options.mazeId===course.id&&!this.options.gameId){
      if(!this.options.raceBot)this.game.spawnDrones=()=>{};
      else {
        const original=this.game.spawnDrones;
        this.game.spawnDrones=function(){this.world.beaconGraph.getUniquePath=pos=>[pos.clone(),pos.clone()];original.call(this);};
      }
    }
    return result;
  };
  proto.onSoundAndGameReady=function(){
    const result=ready.call(this);
    if(this.options.mazeId!==course.id)return result;
    const g=this.game, mp=!!this.options.gameId;
    this.el.classList.add('race-view');
    tune(g.craft);
    g.craft.angle=0;
    g.craft.fire=()=>{};g.craft.placeWall=()=>{};
    for(const bot of g.world.drones)driver(bot,this.options.aiDifficulty||'normal');
    const geometry=new THREE.CubeGeometry(1,1,1);
    g.scene.add(finishBanner(Hover.retro));
    const arches=gates.map(gate=>{
      const mat=new THREE.MeshBasicMaterial({color:0x42658a});
      const add=(side,y,width,height,material=mat)=>{
        const mesh=new THREE.Mesh(geometry,material);
        mesh.scale.set(width,height,60);mesh.rotation.y=Math.atan2(gate.dx,gate.dz);
        mesh.position.set(gate.x+side*gate.dz,y,gate.z-side*gate.dx);g.scene.add(mesh);return mesh;
      };
      add(-course.halfWidth,320,72,640);add(course.halfWidth,320,72,640);add(0,630,course.halfWidth*2,64);
      add(0,3,course.halfWidth*2,6);
      const marker=new THREE.MeshBasicMaterial({color:0xffe682});
      return {mat,marker:add(0,690,360,55,marker)};
    });
    const run=active={count:0,finish:null,factors:new Map()};
    const bots=g.world.drones.map(d=>({craft:d.craft,count:0,previous:d.craft.position.clone()}));
    const key=(bots.length?'hover-switchback-pack-v1:':'hover-switchback-solo-v3:')+g.craftProfile.modelName+':'+Number(Hover.retro);
    let elapsed=0,lapStart=0,lastLap=0,completedLaps=0,highlight=-1,best=Number(localStorage.getItem(key))||0;
    hud.hidden=false;hud.querySelector('button').hidden=true;
    const update=g.updatePhysics;
    g.updatePhysics=function(dt){
      const previous=g.craft.position.clone();
      const network=window.HoverMultiplayer;
      if(mp){
        adjust(g.craft,run.factors.get(network.playerId)??1,dt);
        for(const p of Object.values(g.players.players)){
          const target=run.factors.get(p.ConnectionId)??1;
          adjust(p.craftObj,target,dt);
          adjust(p.controller?.actualCraft,target,dt);
        }
      } else if(bots.length){
        const row=(id,craft,count)=>({id,count,x:craft.position.x,z:craft.position.z,finished:count>size*course.laps});
        const rows=[row(g.craft,g.craft,run.count),...bots.map(b=>row(b.craft,b.craft,b.count))];
        run.factors=pacing.factors(rows);
        for(const r of rows)adjust(r.id,run.factors.get(r.id)??1,dt);
      }
      const ret=update.call(this,dt);
      for(const b of bots){
        if(b.count<=size*course.laps&&crosses(b.previous,b.craft.position,gates[b.count%size]))b.count++;
        b.previous.copy(b.craft.position);
      }
      if(run.count>0&&run.finish===null)elapsed+=dt;
      if(!mp&&run.finish===null&&crosses(previous,g.craft.position,gates[run.count%size])){
        run.count++;
        if(run.count>size*course.laps){run.finish=elapsed;if(!best||elapsed<best){best=elapsed;localStorage.setItem(key,String(best));}}
      }
      const laps=Math.max(0,Math.floor((run.count-1)/size));
      if(laps>completedLaps){lastLap=(run.finish??elapsed)-lapStart;lapStart=run.finish??elapsed;completedLaps=laps;}
      const gate=run.count%size;
      if(run.count!==highlight){
        const completed=run.count===0?0:(run.count-1)%size;
        arches.forEach(({mat,marker},i)=>{
          const passed=run.finish!==null||(i>0&&i<=completed);
          mat.color.setHex(passed?0x21d776:0xed4756);
          marker.visible=run.finish===null&&i===gate;
        });
        highlight=run.count;
      }
      const done=run.finish!==null;
      hud.querySelector('strong').textContent=done?t('Ziel','Finish'):run.count===0?t('Startlinie durchfahren','Cross the start line'):
        t('Runde ','Lap ')+Math.min(course.laps,1+Math.floor((run.count-1)/size))+'/'+course.laps+' · '+(gate?t('Tor ','Gate ')+gate:'/ START');
      hud.querySelector('span').textContent=(run.finish??elapsed).toFixed(2)+' s'+(lastLap?' · '+t('Letzte Runde ','Last lap ')+lastLap.toFixed(2)+' s':'')+(best?' · '+t('Bestzeit ','Best ')+best.toFixed(2)+' s':'')+(mp&&done?' · '+t('Warte auf das Feld','Waiting for finishers'):'');
      hud.querySelector('button').hidden=mp||!done;
      return ret;
    };
    return result;
  };
  proto.remove=function(){active=null;hud.hidden=true;return remove.call(this);};
})();
