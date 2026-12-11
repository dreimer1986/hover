/* Extended edition only. The site builder embeds the same course the server reads. */
(function () {
  'use strict';
  const courses = /* COURSE */ null;
  for(const course of courses)if(course.source)course.name=HoverResults.arenaName(course.id);
  const api = HoverEnhanced;
  const t = (de, en) => hoverLocale.lang === 'de' ? de : en;
  const point = (X, Z, Y = 0) => ({X, Y, Z});
  function buildTrack(course,imported=false){
    const corners = course.corners.map(([x,z]) => point(x,z));
    const size = corners.length;
    const gates = corners.map((a,i) => {
      const b = corners[(i+1)%size], length = Math.hypot(b.X-a.X,b.Z-a.Z);
      const dx = (b.X-a.X)/length, dz = (b.Z-a.Z)/length;
      return {height:((course.heights?.[i]||0)+(course.heights?.[(i+1)%size]||0))/2,width:((course.widths?.[i]??course.halfWidth)+(course.widths?.[(i+1)%size]??course.halfWidth))/2,x:(a.X+b.X)/2,z:(a.Z+b.Z)/2,dx,dz};
    });
    const walls = [];
    const floors = [];
    // The driving surface stays with the archived floor physics. Vertical faces
    // are scenery so a 32-unit riser cannot act like a wall across the track.
    const risers=new THREE.Geometry(),deck=new THREE.Geometry();
    function quad(vertices,color){
      const offset=deck.vertices.length;
      deck.vertices.push(...vertices.map(p=>new THREE.Vector3(p.X,p.Y,p.Z)));
      for(const indices of [[0,1,2],[0,2,3]]){
        deck.faces.push(new THREE.Face3(...indices.map(i=>offset+i),undefined,new THREE.Color(color)));
        deck.faceVertexUvs[0].push(indices.map(i=>new THREE.Vector2(vertices[i].X/256,(vertices[i].Z+vertices[i].Y)/256)));
      }
    }
    function riser(left,right,bottom,top){
      if(bottom===top)return;
      // Overlap the horizontal faces slightly to seal subpixel cracks at oblique angles.
      const base=Math.min(bottom,top)-1,crest=Math.max(bottom,top)+1;
      // A narrow light edge above a flat vertical face keeps the right angle
      // visible even when the eye is level with the next tread.
      const n=risers.vertices.length;
      for(const y of [base,crest-4,crest]){
        risers.vertices.push(new THREE.Vector3(left.X,y,left.Z),new THREE.Vector3(right.X,y,right.Z));
      }
      for(const [offset,color] of [[0,0x8996a3],[2,0xe7edf3]]){
        const i=n+offset;
        risers.faces.push(new THREE.Face3(i,i+1,i+3,undefined,new THREE.Color(color)),
          new THREE.Face3(i,i+3,i+2,undefined,new THREE.Color(color)));
      }
    }
    if(imported){
      if(course.stairLeg!==undefined){
        const i=course.stairLeg,g=gates[i],a=corners[i],b=corners[(i+1)%size];
        g.height=256;
        const at=(f,side,y)=>point(a.X+(b.X-a.X)*f+g.dz*side,a.Z+(b.Z-a.Z)*f-g.dx*side,y);
        const width=g.width+48;
        for(let n=0;n<8;n++){
          const from=.12+.045*n,to=n===7?.69:from+.045,y=(n+1)*32;
          const top=[at(from,-width,y),at(from,width,y),at(to,width,y),at(to,-width,y)];
          const base=top.map(p=>({...p,Y:0}));
          floors.push({Texture:'FBASE_01',Points:[top[0],top[3],top[2],top[1],top[0]]});
          quad(top,n%2?0xa9bac7:0xc2cbd3);
          for(const [u,v] of [[0,1],[1,2],[2,3],[3,0]])quad([top[u],top[v],base[v],base[u]],0x818e98);
        }
      }
      return {course,corners,gates,size,risers,deck,floors,pacing:HoverRacePacing(course.corners)};
    }
    const edges = [-1,1].map(side => corners.map((p,i) => {
      const a = gates[(i+size-1)%size], b = gates[i];
      const scale = side*(course.widths?.[i]??course.halfWidth)/(1+a.dx*b.dx+a.dz*b.dz);
      return point(Math.round(p.X+scale*(a.dz+b.dz)),Math.round(p.Z-scale*(a.dx+b.dx)));
    }));
    const scenery={windows:[],tunnels:[],tidal:course.divider!==undefined};
    const winding=Math.sign(corners.reduce((sum,p,i)=>{const q=corners[(i+1)%size];return sum+p.X*q.Z-q.X*p.Z;},0));
    const between=(a,b,f)=>point(Math.round(a.X+(b.X-a.X)*f),Math.round(a.Z+(b.Z-a.Z)*f));
    for (let i=0;i<size;i++) {
      const j=(i+1)%size;
      const low=course.heights?.[i]||0,high=course.heights?.[j]||0;
      const tunnel=i%4===1||course.divider!==undefined&&i===3;
      const ceiling=Math.max(low,high)+1536;
      if(tunnel)scenery.tunnels.push([edges[0][i],edges[1][i],edges[1][j],edges[0][j]].map(p=>({...p,Y:ceiling})));
      for(const [side,edge] of edges.entries()){
        const a=edge[i],b=edge[j],skin=['WBASE_02','WBASE_05','WBASE_03'][i%3];
        const wall=(from,to,top)=>walls.push({...Hover.json.mazes[44].Walls[0],Texture:skin,DoubleSided:true,A:from,B:{...to,Y:top}});
        const open=(side===1?1:-1)===winding&&!tunnel&&low===high&&Math.hypot(b.X-a.X,b.Z-a.Z)>2200;
        if(!open){wall(a,b,tunnel?ceiling:Math.max(low,high)+640);continue;}
        const start=between(a,b,.12),end=between(a,b,.88);
        wall(a,start,low+640);wall(start,end,low+54);wall(end,b,low+640);
        scenery.windows.push({start,end,height:low,side:winding});
      }
      // A tapered splitter leaves a narrow inside ramp and a broad racing line.
      // Both lanes cross the same gate before rejoining on the crest.
      if(i===course.divider){
        const across=(f,offset,y)=>{
          const center=between(corners[i],corners[j],f),g=gates[i];
          return point(Math.round(center.X+offset*g.dz),Math.round(center.Z-offset*g.dx),y);
        };
        const rim=[[.16,900],[.25,730],[.70,730],[.80,900],[.70,1070],[.25,1070]];
        const top=Math.max(low,high)+160;
        for(let k=0;k<rim.length;k++){
          const a=across(...rim[k],0),b=across(...rim[(k+1)%rim.length],top);
          walls.push({...Hover.json.mazes[44].Walls[0],Texture:'WBASE_03',DoubleSided:true,A:a,B:b});
        }
        const cap=rim.map(pair=>across(...pair,top));
        const offset=deck.vertices.length;
        deck.vertices.push(...cap.map(p=>new THREE.Vector3(p.X,p.Y,p.Z)));
        for(let k=1;k+1<cap.length;k++){
          deck.faces.push(new THREE.Face3(offset,offset+k,offset+k+1,undefined,new THREE.Color(0xe7ac4b)));
          deck.faceVertexUvs[0].push([0,k,k+1].map(j=>new THREE.Vector2(cap[j].X/256,cap[j].Z/256)));
        }
      }
      const steps=Math.max(1,Math.ceil(Math.abs(high-low)/32));
      let previous=low;
      for(let k=0;k<steps;k++){
        const height=low+(high-low)*(k+.5)/steps;
        const at=(edge,f)=>point(edge[i].X+(edge[j].X-edge[i].X)*f,edge[i].Z+(edge[j].Z-edge[i].Z)*f,height);
        const a=at(edges[0],k/steps),b=at(edges[0],(k+1)/steps),c=at(edges[1],(k+1)/steps),d=at(edges[1],k/steps);
        riser(a,d,previous,height);
        if(k===steps-1)riser(b,c,height,high);
        previous=height;
        if(height>0){
          // Render an opaque tread above the legacy static pass and close the sides
          // down to ground level, including the elevated bend between ramps.
          const top=[a,b,c,d].map((p,index)=>{
            const lip=index===0||index===3?-2:2;
            return point(p.X+lip*gates[i].dx,p.Z+lip*gates[i].dz,p.Y);
          });
          const bottom=top.map(p=>({...p,Y:0}));
          quad(top,k%2?0xa9bac7:0xc2cbd3);quad(bottom,0x697984);
          for(const [i,j] of [[0,1],[3,2]])quad([top[i],top[j],bottom[j],bottom[i]],0x818e98);
          // Full-height end caps inside each block also back the decorative risers.
          for(const [left,right,sign] of [[0,3,1],[1,2,-1]]){
            const cap=[top[left],top[right],bottom[right],bottom[left]].map(p=>point(p.X+sign*gates[i].dx,p.Z+sign*gates[i].dz,p.Y));
            quad(cap,0x8795a1);
          }
        }
        floors.push({Texture:'FBASE_01',Points:[a,b,c,d,a]});
      }
    }
    Hover.json.mazes[course.id]={MazeId:course.id,Name:course.name,Scheme:'Maze1',Order:0,Walls:walls,Floors:floors,
      Flags:[],Pods:[],Beacons:corners,Spawns:course.Spawns||courses[0].Spawns};
    return {course,corners,gates,size,risers,deck,scenery,pacing:HoverRacePacing(course.corners)};
  }
  const tracks=new Map(courses.map(c=>[c.id,buildTrack(c,!!c.source)]));
  const access=Hover.Editor.dataAccess,loadMaze=access.getMazeById;
  access.getMazeById=function(id,callback){
    const c=tracks.get(Number(id))?.course;
    if(!c?.source)return loadMaze.call(this,id,callback);
    return loadMaze.call(this,c.source,original=>{
      const maze={...original,MazeId:c.id,Name:c.name,Flags:[],Pods:[],Spawns:c.Spawns,
        Floors:original.Floors.filter(floor=>!floor.Texture.includes('SLED')).concat(tracks.get(c.id).floors),Walls:[...original.Walls]};
      for(const [[x,z],[u,v]] of c.barriers)maze.Walls.push({...Hover.json.mazes[44].Walls[0],DoubleSided:true,Texture:original.Walls[0].Texture,A:point(x,z),B:point(u,v,384)});
      Hover.json.mazes[c.id]=maze;callback(maze);
    });
  };
  let {course,corners,gates,size,pacing}=tracks.get(49);
  function crosses(a,b,g) {
    const before=(a.x-g.x)*g.dx+(a.z-g.z)*g.dz;
    const after=(b.x-g.x)*g.dx+(b.z-g.z)*g.dz;
    if(before>=0||after<0||a.distanceTo(b)>1600)return false;
    const k=-before/(after-before),height=a.y+k*(b.y-a.y);
    return height>=g.height-40&&height<=g.height+640&&Math.abs((a.x+k*(b.x-a.x)-g.x)*g.dz-(a.z+k*(b.z-a.z)-g.z)*g.dx)<=g.width;
  }
  // Tune live race instances only. Network prediction and the host use the same profile.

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
  // These three ribbon circuits have one drivable surface per X/Z position.
  // Probe from above so a hull below a tread can still find the road.
  const roadProbe=new THREE.Vector3();
  function keepOnRoad(c,previous,gate){
    if(c.raceOut||c.raceFinished)return;
    const floor=p=>c.world.getGroundHeightBelowPoint(roadProbe.set(p.x,8192,p.z));
    let height=floor(c.position);
    if(height!==-1000&&c.position.y>height)return;
    if(height===-1000){
      if(floor(previous)!==-1000)c.position.copy(previous);
      else c.position.set(gate.x,gate.height+96,gate.z);
      c.velocity.set(0,0,0);
      height=floor(c.position);
    }
    if(height!==-1000&&c.position.y<=height){
      c.position.y=height+96;
      c.velocity.y=Math.max(0,c.velocity.y);
    }
    c.lastPosition.copy(c.position);
  }
  function driver(controller,difficulty) {
    const c=controller.craft||controller.craftObj;
    tune(c);
    let target=1;
    if(course.source){
      // Stay on the racing line in the original arenas' short, blind bends.
      // Alternate gate exits and corners so a bot cannot turn before a gate.
      const start=gates[0];
      const lane=Math.max(-225,Math.min(225,(c.position.x-start.x)*start.dz-(c.position.z-start.z)*start.dx));
      const marks=gates.flatMap((g,i)=>[
        point(g.x+g.dx*100+lane*g.dz,g.z+g.dz*100-lane*g.dx),point(corners[(i+1)%size].X+lane*g.dz,corners[(i+1)%size].Z-lane*g.dx)
      ]);
      let mark=0;
      controller.update=dt=>{
        const dest=marks[mark],dx=dest.X-c.position.x,dz=dest.Z-c.position.z,d=Math.hypot(dx,dz);
        if(d<80){mark=(mark+1)%marks.length;}
        const speed=Math.min(c.maxSpeed*20*({easy:.69,normal:.84,hard:.96}[difficulty]||.84),Math.sqrt(10000+1400*d));
        const blend=1-Math.exp(-dt*7);
        c.velocity.x+=(dx/Math.max(1,d)*speed-c.velocity.x)*blend;
        c.velocity.z+=(dz/Math.max(1,d)*speed-c.velocity.z)*blend;
        const yaw=Math.atan2(-dx,-dz);
        c.angle+=Math.atan2(Math.sin(yaw-c.angle),Math.cos(yaw-c.angle))*blend;
        c.update(dt,0,0);
      };
      return;
    }
    // Carry the starting lane through bends, leaving room for side-by-side racing.
    const start=gates[0];
    const lane=(c.position.x-start.x)*start.dz-(c.position.z-start.z)*start.dx;
    const offset=Math.max(-320,Math.min(320,lane));
    const line=corners.map((p,i)=>{
      const before=gates[(i+size-1)%size],after=gates[i];
      const scale=offset/(1+before.dx*after.dx+before.dz*after.dz);
      return point(p.X+scale*(before.dz+after.dz),p.Z-scale*(before.dx+after.dx));
    });
    const guarded=!!tracks.get(course.id)?.scenery,previous=new THREE.Vector3();
    const pace={easy:.88,normal:.99,hard:1}[difficulty]||.99;
    const cornerSpeed={easy:670,normal:850,hard:960}[difficulty]||850;
    controller.update=function(dt){
      const p=c.position,b=line[target],dx=b.X-p.x,dz=b.Z-p.z;
      const distance=Math.max(1,Math.hypot(dx,dz));
      const speed=Math.hypot(c.velocity.x,c.velocity.z);
      if(distance<Math.min(1050,470+speed*.30))target=(target+1)%size;
      // Brake before the bend; use the ship's thrust to redirect existing momentum.
      const limit=Math.min(c.maxSpeed*20*pace,Math.sqrt(cornerSpeed**2+2*c.acceleration*230*distance));
      const desired=Math.atan2(-(dx/distance*limit-c.velocity.x*.78),-(dz/distance*limit-c.velocity.z*.78));
      const delta=Math.atan2(Math.sin(desired-c.angle),Math.cos(desired-c.angle));
      const steer=Math.max(-1,Math.min(1,-2.8*(delta-c.turnRate*2.6)));
      if(guarded)previous.copy(c.position);
      c.update(dt,steer,Math.abs(delta)<.95&&speed<limit?1:0);
      if(guarded)keepOnRoad(c,previous,gates[(target+size-1)%size]);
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
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(gates[0].width*2,retro?180:490),material);
    const gate=gates[0];
    mesh.rotation.y=Math.atan2(gate.dx,gate.dz);
    mesh.position.set(gate.x,gate.height+(retro?540:365),gate.z);
    return mesh;
  }
  const panel=document.createElement('label');
  panel.textContent=t('Rennstrecke','Circuit');
  const track=document.createElement('select');track.className='race-track';
  for(const c of courses)track.add(new Option(c.name,c.id));track.value='50';panel.append(track);
  const items=document.createElement('label');items.innerHTML='<input class="race-items" type="checkbox"> '+t('Mit Items und Waffen','With items and weapons');
  items.className='race-item-option';
  const cup=document.createElement('select');cup.id='race-cup';
  cup.add(new Option('Horizon Cup','horizon'));cup.add(new Option('Original Cup','original'));
  const cupLabel=document.createElement('label');cupLabel.textContent=t('Rennserie','Cup');cupLabel.append(cup);
  const picker=document.createElement('dialog');picker.id='race-picker';
  const heading=document.createElement('h2');heading.id='race-picker-title';heading.textContent=t('Rennen','Race');
  picker.setAttribute('aria-labelledby',heading.id);
  const laps=document.createElement('select');laps.id='race-laps';
  for(let n=3;n<=6;n++)laps.add(new Option(n,n));
  const lapLabel=document.createElement('label');lapLabel.textContent=t('Runden','Laps');lapLabel.append(laps);
  const damage=document.createElement('label');
  damage.innerHTML='<input type="checkbox" class="race-damage"> '+t('Waffenschaden und Reparaturspur','Weapon damage and repair lane');
  damage.hidden=true;items.firstElementChild.onchange=e=>{damage.hidden=!e.target.checked;};
  function raceToggle(id,text){
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='checkbox';input.id=id;label.append(input,' '+text);return label;
  }
  const opponents=raceToggle('race-bots',t('KI-Gegner','AI opponents'));
  const go=document.createElement('button'),back=document.createElement('button');
  go.id='race-launch';go.textContent=t('Rennen starten','Start race');back.textContent=t('Abbrechen','Cancel');back.onclick=()=>picker.close();
  picker.append(heading,cupLabel,panel,lapLabel,opponents,items,damage,go,back);document.body.append(picker);
  const mapKey='hover-solo-map-enhanced-race',saved=sessionStorage.getItem(mapKey);
  if([...track.options].some(o=>o.value===saved))track.value=saved;
  const homePanel=panel.cloneNode(true),homeTrack=homePanel.querySelector('select');
  homeTrack.className='home-race-track';
  api.registerHomeMode('enhanced-race',homePanel);
  homeTrack.onchange=()=>{track.value=homeTrack.value;};
  track.onchange=()=>{homeTrack.value=track.value;sessionStorage.setItem(mapKey,track.value);};
  api.startRace=()=>{
    panel.hidden=!api.levelUnlocked;cupLabel.hidden=api.levelUnlocked;
    opponents.firstElementChild.checked=api.controls.get('solo-bots').checked;
    picker.showModal();(api.levelUnlocked?track:cup).focus();
  };
  go.onclick=async()=>{
    if(go.disabled)return;
    if(api.controls.get('solo-retro').checked && window.HoverWindows?.launch('race')){
      if(HoverWindows.desktopActive)picker.close();
      return;
    }
    go.disabled=true;
    try{await launchRace();picker.close();}
    catch(error){picker.close();api.controls.get('enhanced-unlock-message').textContent=error.message;}
    finally{go.disabled=false;}
  };
  async function launchRace(){
    if(window.HoverMultiplayer?.room)return alert(t('Bitte zuerst die Lobby verlassen.','Leave the lobby first.'));
    await HoverCrafts.ready;HoverAudio.unlock();
    const retro=api.controls.get('solo-retro').checked;
    Hover.retro=retro;await new Promise(resolve=>Hover.audio.loadSounds(resolve));
    Hover.settings.setIntroMessageShown(true);api.closeSection();Hover.router.navigate('time-trial',{trigger:false});
    Hover.router.setCurrentView(new Hover.views.GameView({mazeId:api.levelUnlocked?Number(track.value):cup.value==='original'?62:49,raceSeries:api.levelUnlocked?null:[],retro,raceDamage:items.firstElementChild.checked&&damage.firstElementChild.checked,raceItems:items.querySelector('input').checked,raceLaps:Number(laps.value),aiDifficulty:document.getElementById('modern-ai')?.value||'normal',raceBot:opponents.firstElementChild.checked,
      craftProfile:Hover.Profiles[api.controls.get('modern-craft').value]}));
  };
  const hud=document.createElement('div');
  hud.id='race-hud';hud.hidden=true;hud.innerHTML='<strong></strong><br><span></span> <button type="button">'+t('Hauptmenü','Home')+'</button>';
  document.body.append(hud);hud.querySelector('button').onclick=()=>api.showHome();
  const guidance=document.createElement('div'),standing=document.createElement('div'),lights=document.createElement('strong');
  const arrow=document.createElement('span'),reset=document.createElement('button');
  arrow.textContent='↑';arrow.className='race-arrow';
  reset.type='button';reset.textContent=t('Zum Checkpoint','Reset to checkpoint');
  guidance.append(arrow,document.createTextNode(t(' Nächstes Tor · ',' Next gate · ')),reset);
  hud.append(lights,standing,guidance);
  let active=null,gridSignal=null;
  function advance(count,time){if(active&&count>=active.count){active.count=count;if(time!=null)active.finish=time;}}
  function moveCraft(c,pos,angle){
    c.position.set(pos.X,pos.Y,pos.Z);c.velocity.set(0,0,0);c.angle=angle;c.turnRate=0;
  }
  async function recover(){
    const run=active;
    if(!run||run.finish!==null||run.craft.raceOut||run.locked||run.recovering||api.menuOpen)return;
    const gate=gates[run.count?(run.count-1)%size:0],offset=run.count?120:-640;
    let target={position:point(gate.x+gate.dx*offset,gate.z+gate.dz*offset,gate.height+96),angle:Math.atan2(-gate.dx,-gate.dz)};
    run.recovering=true;
    try{
      if(run.mp)target=await HoverMultiplayer.resetCheckpoint();
      if(target&&run===active)moveCraft(run.craft,target.position,target.angle);
    }catch(error){if(run===active)standing.textContent=error.message;}
    finally{run.recovering=false;reset.blur();}
  }
  reset.onclick=recover;
  window.HoverRace={registerMap(entry,id){
    const route=entry.data.route;
    if(!route)throw Error(t('Eine Rennlinie mit mindestens drei Punkten zeichnen.','Draw a racing line with at least three points.'));
    const old=tracks.get(id);old?.risers.dispose();old?.deck.dispose();
    tracks.set(id,buildTrack({id,name:entry.data.name,laps:3,corners:route.map(p=>[p.X,p.Z]),heights:route.map(p=>p.Y),widths:route.map(p=>p.width)},true));
  },pickupPositions:()=>gates.map(g=>point(g.x,g.z,g.height+96)),get simulating(){return !!active&&!active.locked&&!active.soloEnded;},get driving(){return active&&!active.locked&&!active.soloEnded&&(active.mp||active.finish===null);},finished(id){return !!active?.finishedIds?.has(id);},advance,driver,tune,recover,
    lights(delay,grid){gridSignal={green:performance.now()+delay*1000,grid};},
    field(rows,elapsed){
      if(!active)return;
      active.rows=rows;active.factors=pacing.factors(rows);
      const own=rows.find(r=>r.id===HoverMultiplayer.playerId);
      if(own)advance(own.count,own.time??null);
      if(Number.isFinite(elapsed))active.clock={elapsed,at:performance.now()};
    }
  };
  function positionText(rows,id){
    const distance=row=>row.count?pacing.progress(row):(row.x-gates[0].x)*gates[0].dx+(row.z-gates[0].z)*gates[0].dz;
    const sorted=rows.slice().sort((a,b)=>Number(b.finished)-Number(a.finished)||
      (a.finished?a.time-b.time:distance(b)-distance(a)));
    const index=sorted.findIndex(r=>r.id===id);
    if(index<0)return '';
    const own=sorted[index],other=sorted[index===0?1:index-1];
    let text=t('Platz ','Position ')+(index+1)+'/'+rows.length;
    const split=Math.min(own.splits?.length||0,other?.splits?.length||0)-1;
    if(split>=0){
      const delta=own.splits[split]-other.splits[split];
      text+=' · '+(delta>=0?'+':'−')+Math.abs(delta).toFixed(2)+' s '+(split%size?t('am Tor ','at gate ')+(split%size):t('an Start/Ziel','at start/finish'));
    }
    return text;
  }
  const proto=Hover.views.GameView.prototype,init=proto.initialize,ready=proto.onSoundAndGameReady,remove=proto.remove;
  proto.initialize=function(){
    if(tracks.has(this.options.mazeId)){({course,corners,gates,size,pacing}=tracks.get(this.options.mazeId));this.mazeIds=[course.id];}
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
    const thisView=this,g=this.game, mp=!!this.options.gameId;
    const strip=g.chargeLane=hoverChargeLane(g,corners,gates);
    const chargeLabel=document.createElement('span');chargeLabel.className='charge-status';chargeLabel.hidden=true;
    hud.append(chargeLabel);
    this.clearLane=()=>{strip?.close();chargeLabel.remove();};
    const totalLaps=this.options.raceLaps??course.laps;
    this.el.classList.add('race-view');
    if(this.options.raceItems)this.el.classList.add('with-race-items');
    this.el.querySelector('#hud').append(hud);
    tune(g.craft);
    const startAngle=(course.source||this.options.customMap)?Math.atan2(-gates[0].dx,-gates[0].dz):0;
    g.craft.angle=startAngle;
    g.craft.fire=()=>{};g.craft.placeWall=()=>{};
    const geometry=new THREE.CubeGeometry(1,1,1);
    const risers=tracks.get(course.id).risers;
    if(risers.faces.length||tracks.get(course.id).deck.faces.length){
      const material=new THREE.MeshBasicMaterial({color:Hover.retro?0xa2a3a6:0x7794ad,vertexColors:THREE.FaceColors,side:THREE.DoubleSide});
      const fronts=new THREE.Mesh(risers,material);fronts.frustumCulled=false;g.scene.add(fronts);
      const deck=new THREE.Mesh(tracks.get(course.id).deck,new THREE.MeshBasicMaterial({
        map:Hover.Editor.schemeLoader.getTexture('FBASE_01'),vertexColors:THREE.FaceColors,side:THREE.DoubleSide,
        polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
      }));
      deck.name='Viaduct deck';deck.frustumCulled=false;g.scene.add(deck);
      g.raisedRaceDeck=true;
    }
    const scenery=tracks.get(course.id).scenery;
    if(scenery)this.releaseScenery=HoverRaceScenery(g,scenery,corners,Hover.retro);
    g.scene.add(finishBanner(Hover.retro));
    const arches=gates.map(gate=>{
      const mat=new THREE.MeshBasicMaterial({color:0x42658a});
      const add=(side,y,width,height,material=mat)=>{
        const mesh=new THREE.Mesh(geometry,material);
        mesh.scale.set(width,height,60);mesh.rotation.y=Math.atan2(gate.dx,gate.dz);
        mesh.position.set(gate.x+side*gate.dz,y+gate.height,gate.z-side*gate.dx);g.scene.add(mesh);return mesh;
      };
      add(-gate.width,320,72,640);add(gate.width,320,72,640);add(0,630,gate.width*2,64);
      add(0,3,gate.width*2,6);
      const marker=new THREE.MeshBasicMaterial({color:0xffe682});
      return {mat,marker:add(0,690,360,55,marker)};
    });
    const run=active={count:0,finish:null,factors:new Map(),rows:[],craft:g.craft,mp,locked:true};
    run.finishedIds=new Set();
    const report=document.createElement('div');report.className='round-report';hud.append(report);
    const spectator=document.createElement('div');hud.append(spectator);
    const watch=HoverResults.watch(g,spectator);
    this.clearRaceResults=()=>{report.remove();spectator.remove();g.spectatorCraft=null;};
    const collision=g.world.checkCraftCollisions;
    g.world.checkCraftCollisions=function(craft,...args){
      if(craft.raceFinished||craft.raceOut)return null;
      const hit=collision.call(this,craft,...args);
      return hit?.raceFinished||hit?.raceOut?null:hit;
    };
    const homeButton=hud.querySelector('button');
    lights.hidden=true;standing.textContent='';guidance.hidden=false;
    const bots=g.world.drones.map(d=>({craft:d.craft,count:0,splits:[],previous:d.craft.position.clone()}));
    if(!mp&&bots.length){
      // The original collision response rolls both ships back. Repeating it on
      // every tick while their hulls still overlap can pin both pilots in place.
      const collide=g.world.simulateCollisions;
      let contact=null;
      g.world.simulateCollisions=function(craft){
        if(contact&&craft.getOrientedBoundingBox().overlaps(contact.getOrientedBoundingBox()))return null;
        const hit=collide.call(this,craft);
        contact=hit?.craft||null;
        return hit;
      };
      const slots=Hover.json.mazes[course.id].Spawns;
      [g.craft,...bots.map(b=>b.craft)].forEach((craft,i)=>moveCraft(craft,slots[i%slots.length],startAngle));
      for(const b of bots)b.previous.copy(b.craft.position);
    }
    for(const bot of g.world.drones){
      driver(bot,this.options.aiDifficulty||'normal');
    }
    const key=(course.id===49&&!bots.length?'hover-switchback-solo-v3:':'hover-race-'+(this.options.customMap||course.id)+(bots.length?'-grid-v2:':'-solo:'))+g.craftProfile.modelName+':'+Number(Hover.retro)+(totalLaps===3?'':':laps-'+totalLaps)+(this.options.raceDamage?':damage':this.options.raceItems?':items':'')+(course.source?':route-v2':'')+(this.options.retailHandling?':1995-v2':'');
    const ghost=!mp&&!bots.length?HoverGhosts.session(g,key,this.options.customMapName||course.name):null;
    this.closeGhost=()=>ghost?.close();
    const splits=[];let reference=[];
    try{reference=JSON.parse(localStorage.getItem(key+'-splits'))||[];}catch(_){}
    let elapsed=0,lapStart=0,lastLap=0,completedLaps=0,highlight=-1,best=Number(localStorage.getItem(key))||0,splitDelta=null;
    let countdown=bots.length?3:0;
    hud.hidden=false;homeButton.hidden=true;
    const update=g.updatePhysics;
    g.updatePhysics=function(dt){
      if(run.soloEnded)return;
      const grid=mp?gridSignal?.grid:!!bots.length;
      const remaining=mp?(gridSignal?(gridSignal.green-performance.now())/1000:0):countdown;
      run.locked=remaining>0||(mp&&!g.connected);
      lights.hidden=!grid||remaining<-.8;
      if(grid){lights.textContent=remaining>0?'● '+Math.ceil(remaining):t('● LOS!','● GO!');lights.style.color=remaining>0?'#ff6868':'#6dffae';}
      if(!mp)countdown-=dt;
      reset.disabled=run.locked;
      if(run.locked)return;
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
        const row=(id,craft,count,splits)=>({id,count,splits,time:splits.at(-1),x:craft.position.x,z:craft.position.z,finished:count>size*totalLaps});
        const rows=[row(g.craft,g.craft,run.count,splits),...bots.map(b=>row(b.craft,b.craft,b.count,b.splits))];
        run.rows=rows;run.factors=pacing.factors(rows);
        for(const r of rows)adjust(r.id,run.factors.get(r.id)??1,dt);
      }
      const boosted=[];
      if(strip&&!thisView.options.raceDamage){
        const local=mp?[g.craft,...Object.values(g.players.players).map(p=>p.craftObj).filter(c=>c?.networkBotId)]:[g.craft,...bots.map(b=>b.craft)];
        for(const craft of local){
          if(craft.raceFinished)continue;
          const state=strip.step(craft,dt);
          if(craft===g.craft){
            chargeLabel.hidden=!state.charge&&!state.boost;
            const label=state.boost?t('Schub','Boost')+' '+state.boost.toFixed(1)+' s':t('Ladespur','Charging');
            if(chargeLabel.textContent!==label)chargeLabel.textContent=label;
          }
          if(state.boost&&!(craft.maxSpeedModifier>1)){
            boosted.push([craft,craft.maxSpeed,craft.acceleration]);
            craft.maxSpeed*=1.18;craft.acceleration*=1.18;
          }
        }
      }
      let ret;
      try{ret=update.call(this,dt);}finally{for(const [craft,speed,acceleration] of boosted){craft.maxSpeed=speed;craft.acceleration=acceleration;}}
      if(scenery)keepOnRoad(g.craft,previous,gates[run.count?((run.count-1)%size):0]);
      if(run.clock)elapsed=run.clock.elapsed+(performance.now()-run.clock.at)/1000;
      else if(grid||run.count>0)elapsed+=dt;
      for(const b of bots){
        if(!b.craft.raceOut&&b.count<=size*totalLaps&&crosses(b.previous,b.craft.position,gates[b.count%size])){b.count++;b.splits.push(elapsed);}
        b.previous.copy(b.craft.position);
      }

      if(!mp&&!g.craft.raceOut&&run.finish===null&&crosses(previous,g.craft.position,gates[run.count%size])){
        splits.push(elapsed);
        if(Number.isFinite(reference[run.count]))splitDelta=elapsed-reference[run.count];
        run.count++;
        if(run.count>size*totalLaps){run.finish=elapsed;if(!best||elapsed<best){best=elapsed;localStorage.setItem(key,String(best));localStorage.setItem(key+'-splits',JSON.stringify(splits));}}
      }
      if(ghost&&run.count&&!run.ghostDone){ghost.sample(run.finish??elapsed,run.finish!==null);if(run.finish!==null){run.ghostDone=true;ghost.finish(run.finish);}}
      const laps=Math.max(0,Math.floor((run.count-1)/size));
      if(laps>=totalLaps-1)g.finalLapMusic=true;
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
      const done=run.finish!==null||g.craft.raceOut;
      if(done)chargeLabel.hidden=true;
      hud.querySelector('strong').textContent=g.craft.raceOut?t('Ausgeschieden','Eliminated'):done?t('Ziel','Finish'):run.count===0?t('Startlinie durchfahren','Cross the start line'):
        t('Runde ','Lap ')+Math.min(totalLaps,1+Math.floor((run.count-1)/size))+'/'+totalLaps+' · '+(gate?t('Tor ','Gate ')+gate:'/ START');
      hud.querySelector('span').textContent=(run.finish??elapsed).toFixed(2)+' s'+(lastLap?' · '+t('Letzte Runde ','Last lap ')+lastLap.toFixed(2)+' s':'')+(best&&!mp?' · '+t('Bestzeit ','Best ')+best.toFixed(2)+' s':'')+(mp&&done?' · '+t('Warte auf das Feld','Waiting for finishers'):'');
      guidance.hidden=done;homeButton.hidden=mp||!done;
      const localId=mp?network.playerId:'player';
      const entries=mp?network.room.players.map(p=>{
        const craft=p.id===localId?g.craft:g.players.players[p.id]?.craftObj;
        const row=run.rows.find(r=>r.id===p.id);
        return {id:p.id,name:p.name,craft,time:p.id===localId?run.finish:row?.time};
      }):[{id:'player',name:t('Du','You'),craft:g.craft,time:run.finish},...bots.map((b,i)=>({
        id:'bot'+i,name:'Bot '+(i+1),craft:b.craft,time:b.count>size*totalLaps?b.splits.at(-1):null
      }))];
      for(const entry of entries)if(Number.isFinite(entry.time)){
        run.finishedIds.add(entry.id);
        if(entry.craft&&!entry.craft.raceFinished){
          entry.craft.raceFinished=true;
          if(!mp||entry.id===localId||entry.craft.networkBotId){
            entry.craft.velocity.set(0,0,0);entry.craft.turnRate=0;entry.craft.update=()=>{};
          }
        }
      }
      if(done){
        const ordered=entries.sort((a,b)=>Number(!!a.craft?.raceOut)-Number(!!b.craft?.raceOut)||(a.time??Infinity)-(b.time??Infinity)||(b.craft?.raceOut||0)-(a.craft?.raceOut||0));
        HoverResults.show(report,'race',ordered.map((p,i)=>({name:p.name,rank:Number.isFinite(p.time)?i+1:null,time:p.time,dnf:!!p.craft?.raceOut,stopped:!mp&&!!g.craft.raceOut&&!Number.isFinite(p.time)})));
        const soloOut=!mp&&!!g.craft.raceOut;
        if(!g.craft.raceOut||(mp&&performance.now()>=g.spectateAfter)){
          watch(ordered.filter(p=>p.id!==localId&&!Number.isFinite(p.time)&&p.craft&&!p.craft.raceOut));
        }
        if(!mp&&!run.recorded&&(soloOut||ordered.every(p=>Number.isFinite(p.time)||p.craft?.raceOut))){
          run.soloEnded=soloOut;
          run.recorded=true;
          const levels=[...(thisView.options.raceSeries||[]),{name:thisView.options.customMapName||course.name,
            pilots:ordered.map((p,i)=>({id:p.id,name:p.name,points:Number.isFinite(p.time)?ordered.length-i:0,ship:HoverResults.profileKey(p.craft.profile||g.craftProfile)}))}];
          const seriesCourses=courses.filter(c=>!!c.source===!!course.source);
          const nextCourse=!soloOut && thisView.options.raceSeries && seriesCourses[seriesCourses.indexOf(course)+1];
          if(nextCourse){
            standing.textContent=t('Nächste Strecke','Next circuit')+' · '+nextCourse.name;
            thisView.nextRaceTimer=setTimeout(()=>{
              if(Hover.router.currentView===thisView)Hover.router.setCurrentView(new Hover.views.GameView({...thisView.options,mazeId:nextCourse.id,raceSeries:levels}));
            },4000);
          }else HoverResults.ceremony(report,levels);
        }
      }
      const next=gates[gate],c=g.craft;
      const bearing=Math.atan2(-(next.x-c.position.x),-(next.z-c.position.z));
      arrow.style.transform='rotate('+(c.angle-bearing)+'rad)';
      if(run.rows.length>1)standing.textContent=positionText(run.rows,mp?network.playerId:c);
      else if(splitDelta!==null)standing.textContent=t('Zur Bestfahrt ','Best run ')+(splitDelta>=0?'+':'−')+Math.abs(splitDelta).toFixed(2)+' s';
      return ret;
    };
    return result;
  };
  proto.remove=function(){clearTimeout(this.nextRaceTimer);this.clearLane?.();this.closeGhost?.();this.releaseScenery?.();this.clearRaceResults?.();gridSignal=null;active=null;hud.hidden=true;return remove.call(this);};
})();
