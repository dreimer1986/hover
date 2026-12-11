/* Extended edition. A local duel on the archived open Neon Causeway layout. */
(function(){
  'use strict';
  const de=hoverLocale.lang==='de',t=(a,b)=>de?a:b;
  const panel=document.createElement('label');
  panel.innerHTML=`${t('Battle-Arena','Battle arena')} <select><option value="51">Neon Battle Arena</option><option value="52">${t('Stadt','City')}</option><option value="53">${t('Kanalisation','Sewer')}</option><option value="54">${t('Burg','Castle')}</option><option value="55">Neon Causeway</option><option value="59">Skyline Gardens</option><option value="61">${t('Rangierbahnhof','Freight Yard')}</option></select>`;

  const picker=document.createElement('dialog');
  picker.id='battle-picker';
  const heading=document.createElement('h2'),cards=document.createElement('div'),back=document.createElement('button');
  heading.textContent=t('Battle-Arena wählen','Choose a battle arena');
  back.textContent=t('Abbrechen','Cancel');back.onclick=()=>picker.close();
  const pulse=document.createElement('label');
  pulse.innerHTML='<input id="battle-last-pulse" type="checkbox" checked> '+t('Letzter Puls ab drei Piloten','Last pulse with three or more pilots');
  const opponents=document.createElement('label'),count=document.createElement('select');count.id='battle-bots';
  opponents.textContent=t('KI-Gegner','AI opponents');for(let i=1;i<=6;i++)count.add(new Option(i,i));opponents.append(count);
  function previewUrl(maze,retro){return 'maps/previews/'+maze+'-'+(retro?'retro':'modern')+'.webp';}
  function updatePreviews(retro){
    for(const image of cards.querySelectorAll('img'))image.src=previewUrl(image.dataset.maze,retro);
  }
  picker.append(heading,opponents,pulse,cards,back);document.body.append(picker);
  const select=panel.querySelector('select');
  for(const option of select.options){
    const button=document.createElement('button'),image=document.createElement('img');
    image.dataset.maze=option.value;image.alt='';
    button.append(image,document.createTextNode(option.textContent));
    button.onclick=async()=>{
      select.value=option.value;select.dispatchEvent(new Event('change'));
      if(HoverEnhanced.controls.get('solo-retro').checked && window.HoverWindows?.launch('battle',Number(option.value))){
        if(HoverWindows.desktopActive)picker.close();
        return;
      }
      picker.close();
      try{await HoverMaps.startBattle(HoverEnhanced.controls.get('solo-retro').checked,Number(option.value));}
      catch(error){HoverEnhanced.controls.get('enhanced-unlock-message').textContent=error.message;}
    };
    cards.append(button);
  }
  HoverEnhanced.startBattle=()=>{updatePreviews(HoverEnhanced.controls.get('solo-retro').checked);opponents.hidden=!HoverEnhanced.controls.get('solo-bots').checked;picker.showModal();cards.children[select.selectedIndex]?.focus();};
  const proto=Hover.views.GameView.prototype,init=proto.initialize;
  proto.initialize=function(){
    const result=init.call(this);
    if(!this.options.gameId&&this.options.soloBots!==false&&HoverMaps.isBattle(this.options.mazeId)&&+count.value>1){
      const game=this.game,spawn=game.spawnDrones;
      game.spawnDrones=function(){
        const previous=this.level,spots=this.world.droneLocations;
        try{
          this.level=0;
          for(let i=0;i<Math.min(+count.value,spots.length);i++){
            this.world.droneLocations=spots.slice(i).concat(spots.slice(0,i));spawn.call(this);
          }
        }finally{this.level=previous;this.world.droneLocations=spots;}
      };
    }
    return result;
  };
  const weapons={
    pulse:{name:t('Impuls','Pulse'),color:0x45caff,damage:25,speed:3700,delay:.32,ammo:14},
    plasma:{name:'Plasma',color:0xff693f,damage:40,speed:2350,delay:.8,ammo:8}
  };
  function drive(drone,id,world,slots,state,members,use){
    const rival=drone.craft||drone.craftObj;
    const nav=world.customNavigation;
    // Off-centre ships can cross their current tread to rejoin a stair route.
    function routeTo(p,goal){
      const direct=nav.route(p,goal);
      if(direct)return direct;
      const nearby=nav.nodes.filter(n=>n.y>96&&Math.abs(n.y-p.y)<220&&n.distanceTo(p)<1300);
      for(const node of nearby){
        for(const center of [new THREE.Vector3(node.x,p.y,p.z),new THREE.Vector3(p.x,p.y,node.z)]){
          if(center.distanceTo(p)<1||!nav.walk(p,center))continue;
          const route=nav.route(center,goal);
          if(route)return [center,...route];
        }
      }
      return [];
    }
    let path=[],destination=null,replan=0;
    const lastProgress=rival.position.clone();
    let stalled=0;
    drone.update=dt=>{
      replan-=dt;
      const bag=state.pilots[id],p=rival.position;
      const enemy=members().filter(m=>m.id!==id&&state.pilots[m.id]?.health>0).sort((a,b)=>a.craft.position.distanceToSquared(p)-b.craft.position.distanceToSquared(p))[0];
      if((!bag?.health&&!bag?.drone)||!enemy){rival.update(dt,0,0);return;}
      const q=enemy.craft.position;
      const visible=bag.ammo&&Math.abs(q.y-p.y)<125&&!world.getCollision(p,q);
      if(replan<=0){
        const goals=bag.drone||bag.ammo?[q]:slots.filter((_,i)=>weapons[state.kinds[i]]).map(s=>s.location).sort((a,b)=>p.distanceToSquared(a)-p.distanceToSquared(b));
        if(!path.length||!destination||!goals.some(goal=>goal.distanceTo(destination)<250)){
          path=[];destination=null;
          for(const goal of goals){
            path=routeTo(p,goal);
            if(path.length){destination=goal.clone();break;}
          }
        }
        replan=1.2;
      }
      while(path.length&&p.distanceTo(path[0])<90)path.shift();
      const firing=visible&&p.distanceTo(q)<2400;
      const aim=firing?q:path[0];
      if(aim){
        const dx=aim.x-p.x,dz=aim.z-p.z;
        const bearing=firing?Math.atan2(-dx,-dz):Math.atan2(rival.velocity.x*.35-dx,rival.velocity.z*.35-dz);
        const delta=Math.atan2(Math.sin(bearing-rival.angle),Math.cos(bearing-rival.angle));
        const speed=Math.hypot(rival.velocity.x,rival.velocity.z);
        const cap=Math.min(850,Math.max(80,Math.hypot(dx,dz)*.7));
        const throttle=!firing&&Math.abs(delta)<.25&&speed<cap?1:0;
        rival.update(dt,Math.max(-1,Math.min(1,-2*(delta-rival.turnRate*4))),throttle);
        if(firing&&state.pilots[enemy.id].hitGrace<=0&&Math.abs(delta)<.09)use(id,'fire');
      }else rival.update(dt,0,0);
      if(firing||!aim||p.distanceTo(lastProgress)>100){
        lastProgress.copy(p);stalled=0;
      }else if((stalled+=dt)>3){
        path=[];replan=0;stalled=0;
      }
      if(bag.wall>0&&firing)use(id,'wall');
      if(bag.spring>0&&stalled>1)use(id,'jump');
    };
  }
  // Keep decoration inside the solid building or hedge footprint. Pilots
  // and bots can use the same alleys in both visual styles.
  // Replace the nine building footprints before the world builds its collision index.
  function plantGardens(maze){
    const gardens=[];
    const wallMaterial=maze.Walls[0];
    const roofs=maze.Floors.filter(f=>f.Points[0].Y>0);
    const heights=new Set(roofs.map(f=>f.Points[0].Y));
    maze.Walls=maze.Walls.filter(w=>!heights.has(w.B.Y));
    function wall(x,z,endX,endZ,low,high){
      maze.Walls.push({...wallMaterial,A:{X:x,Y:low,Z:z},B:{X:endX,Y:high,Z:endZ}});
    }
    function box(x,z,w,d,height){
      const l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2;
      wall(l,n,r,n,0,height);wall(r,n,r,s,0,height);wall(r,s,l,s,0,height);wall(l,s,l,n,0,height);
    }
    for(const roof of roofs){
      const xs=roof.Points.map(p=>p.X),zs=roof.Points.map(p=>p.Z);
      const l=Math.min(...xs),r=Math.max(...xs),n=Math.min(...zs),s=Math.max(...zs);
      const x=(l+r)/2,z=(n+s)/2,w=r-l,d=s-n;
      for(const p of roof.Points)p.Y=4;
      const front=gardens.length%2 ? s : n,back=front===s?n:s;
      const fences=[[l,n,l,s],[r,n,r,s],[l,back,r,back],[l,front,x-340,front],[x+340,front,r,front]];
      for(const [a,b,c,e] of fences){
        wall(a,b,c,e,0,110);wall(a,b,c,e,181,218);
      }
      const mirror=gardens.length%2?-1:1;
      const trees=[[-.29,-.25],[.25,.25],[.19,-.27]].map(([u,v])=>[x+mirror*u*w,z+v*d]);
      for(const [tx,tz] of trees)box(tx,tz,84,84,330);
      const hedge={x:x-mirror*.23*w,z:z+.22*d,w:w*.32,d:210,h:355};
      box(hedge.x,hedge.z,hedge.w,hedge.d,hedge.h);
      const rocks=[[x+mirror*.12*w,z,255],[x+mirror*.26*w,z-.04*d,165]];
      for(const [rx,rz,radius] of rocks)box(rx,rz,radius,radius,radius*.98);
      gardens.push({x,z,w,d,fences,trees,hedge,rocks});
    }
    maze.Gardens=gardens;
  }
  function arenaScenery(game){
    const geometry=new THREE.Geometry(),retro=Hover.retro;
    function solid(shape,x,y,z,color){
      const offset=geometry.vertices.length;
      for(const v of shape.vertices)geometry.vertices.push(new THREE.Vector3(v.x+x,v.y+y,v.z+z));
      for(const f of shape.faces){
        const shade=new THREE.Color(color).multiplyScalar(.78+.18*f.normal.y+.12*f.normal.x);
        geometry.faces.push(new THREE.Face3(offset+f.a,offset+f.b,offset+f.c,undefined,shade));
      }
      shape.dispose();
    }
    for(const plot of game.world.map.Gardens||[]){
      const {x,z,w,d,fences,trees,hedge,rocks}=plot;
      solid(new THREE.CubeGeometry(w-12,8,d-12),x,8,z,0x719853);
      for(const [a,b,c,e] of fences){
        const dx=c-a,dz=e-b,count=Math.ceil(Math.hypot(dx,dz)/270);
        for(let i=0;i<=count;i++)solid(new THREE.CubeGeometry(40,258,40),a+dx*i/count,130,b+dz*i/count,0x885738);
        for(const y of [83,200])solid(new THREE.CubeGeometry(Math.abs(dx)+22,y===83?68:42,Math.abs(dz)+22),(a+c)/2,y,(b+e)/2,0xb98953);
      }
      for(const [index,[tx,tz]] of trees.entries()){
        solid(new THREE.CylinderGeometry(56,76,340,6),tx,176,tz,0x765034);
        if(index===1){
          solid(new THREE.IcosahedronGeometry(300,0),tx,520,tz,0x598749);
          solid(new THREE.IcosahedronGeometry(210,0),tx+125,620,tz+50,0x72974a);
          continue;
        }
        solid(new THREE.CylinderGeometry(0,320,690,7),tx,565,tz,0x417337);
        solid(new THREE.CylinderGeometry(0,215,500,7),tx,780,tz,0x60954a);
      }
      solid(new THREE.CubeGeometry(hedge.w+16,hedge.h+8,hedge.d+16),hedge.x,hedge.h/2+4,hedge.z,0x49783b);
      for(const [rx,rz,radius] of rocks){
        const stone=new THREE.IcosahedronGeometry(radius,0);
        for(const v of stone.vertices){v.x*=1.24;v.z*=1.07;v.y*=.9;}
        stone.computeFaceNormals();solid(stone,rx,radius*.53,rz,0x98958b);
      }
      solid(new THREE.CubeGeometry(310,16,178),x-w*.1+104,20,z+d*.27+42,0x866447);
      for(let i=0;i<8;i++){
        const fx=x-w*.1+(i%4)*69,fz=z+d*.27+Math.floor(i/4)*83;
        solid(new THREE.CubeGeometry(10,55,10),fx,40,fz,0x477441);
        solid(new THREE.CylinderGeometry(31,13,22,5),fx,70,fz,[0xffd859,0xd97597,0xe9e2cd][i%3]);
      }
    }
    for(const roof of game.world.map.Floors){
      const corners=roof.Points.slice(0,-1),h=corners[0].Y;
      if(h<100)continue;
      const x=corners.reduce((n,p)=>n+p.X,0)/corners.length,z=corners.reduce((n,p)=>n+p.Z,0)/corners.length;
      if(game.world.map.MazeId===61){
        // Keep the walkable loading decks clear. The enclosed freight cars
        // have corrugated sides, bogies and either a tank or a ventilated roof.
        if(h!==940)continue;
        const width=Math.max(...corners.map(p=>p.X))-Math.min(...corners.map(p=>p.X));
        const length=Math.max(...corners.map(p=>p.Z))-Math.min(...corners.map(p=>p.Z));
        const tank=x>7500&&z<10000;
        if(tank){
          const body=new THREE.CylinderGeometry(width*.43,width*.43,length-180,retro?8:16);
          for(const v of body.vertices)[v.y,v.z]=[-v.z,v.y];
          body.computeFaceNormals();
          solid(body,x,h+100,z,retro?0x9ca395:0xbac7c8);
        }else{
          solid(new THREE.CubeGeometry(width-50,95,length-40),x,h+42,z,0x697272);
          for(const dz of [-650,650])solid(new THREE.CubeGeometry(340,54,300),x,h+106,z+dz,0x49575c);
        }
        for(const side of [-1,1])for(const dz of [-length*.36,-length*.24,length*.24,length*.36]){
          const wheel=new THREE.CylinderGeometry(146,146,52,retro?8:14);
          for(const v of wheel.vertices)[v.x,v.y]=[v.y,-v.x];
          wheel.computeFaceNormals();
          solid(wheel,x+side*width/2,150,z+dz,0x303239);
        }
        continue;
      }
      for(const dx of [-360,360]){
        solid(new THREE.CubeGeometry(540,420,760),x+dx,h+210,z,0x43526d);
        solid(new THREE.CubeGeometry(554,32,772),x+dx,h+405,z,dx>0?0x64eee2:0xea71a9);
        solid(new THREE.CylinderGeometry(9,20,390,5),x+dx,h+615,z,0xb7bbbb);
      }
    }
    const material=new THREE.MeshBasicMaterial({vertexColors:THREE.FaceColors,side:THREE.DoubleSide});
    const mesh=new THREE.Mesh(geometry,material);mesh.name=game.world.map.MazeId===61?'Freight Yard rolling stock':(retro?'Skyline Gardens plots':'Skyline Gardens rooftops');game.scene.add(mesh);
    return ()=>{game.scene.remove(mesh);geometry.dispose();material.dispose();};
  }
  window.HoverBattle={plantGardens,previewUrl,drive,weapons,arenaScenery};
})();
