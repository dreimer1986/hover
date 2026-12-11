/* One simulation per round, run locally or by the lobby host. Guests render the
   same pickups and projectiles and retain control of their own craft physics. */
(function(){
  'use strict';
  const t=(de,en)=>hoverLocale.lang==='de'?de:en;
  const {weapons}=HoverBattle;
  const names={pulse:weapons.pulse.name,plasma:'Plasma',boost:t('Schub','Boost'),slow:t('Bremspuls','Slow pulse'),wall:t('Wand','Wall'),shield:t('Schild','Shield'),spring:t('Feder','Spring')};
  const stockPods={boost:1,slow:2,shield:4,spring:5,wall:7};
  const pickupSounds={pulse:'OBT_PULSE',plasma:'OBT_PLASMA',spring:'OBT_JUMP',wall:'OBT_WALL'};
  const effectSounds={boost:'SPEED_EN',slow:'SPEED_RE',shield:'INVIN_ST',spring:'JUMP_ST',wall:'SHIELD',pulse:'ARC_PULSE',plasma:'ARC_PLASMA'};
  const kinds=Object.keys(names),choose=list=>list[Math.floor(Math.random()*list.length)];
  let active;
  const proto=Hover.views.GameView.prototype,ready=proto.onSoundAndGameReady,remove=proto.remove;
  proto.onSoundAndGameReady=function(){
    const result=ready.call(this),opts=this.options,battle=HoverMaps.isBattle(opts.mazeId);
    if(!battle&&!opts.raceItems){
      if(!opts.gameId){
        const world=this.game.world,pending=[];
        function watch(pod){
          const remove=pod.remove;
          pod.remove=function(){
            pending.push({point:{X:this.location.x,Y:this.location.y,Z:this.location.z},seconds:3});
            this.remove=remove;
            return remove.call(this);
          };
        }
        world.pods.forEach(watch);
        const update=world.update;
        world.update=function(dt){
          for(let i=pending.length-1;i>=0;i--){
            const entry=pending[i];
            if((entry.seconds-=dt)<=0){
              pending.splice(i,1);
              watch(this.spawnPod(entry.point,1+Math.floor(Math.random()*8)));
            }
          }
          return update.call(this,dt);
        };
      }
      return result;
    }
    const g=this.game,w=g.world,mp=opts.gameId?HoverMultiplayer:null,own=mp?.playerId||'player';
    const host=!mp||mp.room.host===own;
    const lastPulse=document.getElementById(mp?'mp-last-pulse':'battle-last-pulse')?.checked!==false;
    const releaseScenery=[59,61].includes(opts.mazeId)?HoverBattle.arenaScenery(g):null;
    if(releaseScenery){const center=opts.mazeId===61?8400:7200;g.craft.angle=Math.atan2(g.craft.position.x-center,g.craft.position.z-center);}
    const damageRace=!battle&&!!opts.raceDamage;
    const slots=(battle?w.map.ArcadePods:HoverRace.pickupPositions()).map(p=>({location:new THREE.Vector3(p.X,p.Y,p.Z),wait:0}));
    if(battle&&opts.mazeId===51){
      for(const x of [14168,19624])slots.unshift({location:new THREE.Vector3(x,96,16384),wait:0});
      if(!mp){g.craft.position.set(13568,96,16384);g.craft.angle=-Math.PI/2;
        if(w.drones.length){w.drones[0].craft.position.set(20224,96,16384);w.drones[0].craft.angle=Math.PI/2;}}
    }
    const ids=mp?mp.room.players.map(p=>p.id):[own,...w.drones.map((_,i)=>'bot'+i)];
    function members(){
      if(!mp)return [{id:own,craft:g.craft},...w.drones.map((d,i)=>({id:ids[i+1],craft:d.craft,bot:true}))];
      return mp.room?.players.map(p=>({id:p.id,craft:p.id===own?g.craft:g.players.players[p.id]?.craftObj,bot:p.bot})).filter(p=>p.craft)||[];
    }
    const state={kinds:slots.map((_,i)=>host?choose(battle&&i<2?['pulse','plasma']:kinds):null),
      pilots:Object.fromEntries(ids.map(id=>[id,{sounds:{},health:100,hitGrace:0,shield:0,kind:null,ammo:0,utility:null,spring:0,wall:0,speed:1,speedTime:0,jumps:0,pickups:0,hits:0,blocks:0,damage:0,landed:0,kills:0,by:null,rank:null,slowTarget:null,slowNotice:0,slowTime:0}]))};
    if(host&&battle&&slots.length>1)state.kinds[1]=state.kinds[0]==='pulse'?'plasma':'pulse';
    const shots=[],walls=[],models=hoverItemModels({pulse:weapons.pulse.color,plasma:weapons.plasma.color}),cooldowns=new Map(),rendered=new Map(),jumps=new Map();
    const audioCounts={},pods=new Map();
    function cue(bag,sound){bag.sounds[sound]=(bag.sounds[sound]||0)+1;}
    function clearPod(index){
      const pod=pods.get(index);
      pod.remove();pod.mesh?.material.dispose();pods.delete(index);
    }
    const wallGeo=new THREE.PlaneGeometry(760,215),wallMat=new THREE.MeshBasicMaterial({map:Hover.Editor.schemeLoader.getTexture('FORCE_FIELD'),side:THREE.DoubleSide,transparent:true});
    const hud=document.createElement('section');hud.id=battle?'battle-hud':'race-item-hud';(battle?this.el.querySelector('#hud'):document.getElementById('race-hud')).append(hud);
    if(battle)this.el.classList.add('battle-view');
    function stockCount(bag,kind){
      return battle ? (bag[kind] ?? Number(bag.utility===kind)) : Number(bag.kind===kind);
    }
    g.craft.getSpringCount=()=>stockCount(state.pilots[own],'spring');
    g.craft.getWallCount=()=>stockCount(state.pilots[own],'wall');
    g.craft.getCloakCount=()=>0;
    g.craft.arcadeWallTime=()=>walls.reduce((life,wall)=>wall.owner===own?Math.max(life,wall.life):life,0);
    const cockpit=g.craft.hud,drawWall=cockpit.drawWallStats;
    cockpit.drawWallStats=function(count){return drawWall.call(this,count,g.craft.arcadeWallTime(),5);};
    const lastPositions=new Map(),wrecks=new Map();
    const bars=new Map(),frame=this.el.querySelector('#hud');
    const energySlots=['own','rival'].map(side=>{
      const slot=document.createElement('div');slot.className='arcade-energy-slot '+side;
      (Hover.retro?frame.querySelector('#dash_top'):frame.querySelector('#dash-bottom-dials')).append(slot);
      return slot;
    });
    for(const id of battle||damageRace?ids:[]){
      const label=document.createElement('div'),bar=document.createElement('progress');bar.max=100;
      const pilotName=id===own?t('Du','You'):(mp?.room.players.find(p=>p.id===id)?.name||'Bot '+ids.indexOf(id));
      label.className='arcade-energy '+(id===own?'own':'rival');label.textContent=pilotName;
      bar.setAttribute('aria-label',pilotName+' · '+t('Energie','Energy'));label.append(bar);bars.set(id,bar);
    }
    function updateBars(field){
      const wide=document.documentElement.classList.contains('modern-wide');
      let nearest=null,distance=Infinity;
      for(const m of field){
        if(m.id===own||state.pilots[m.id].health<=0)continue;
        const d=m.craft.position.distanceToSquared(g.craft.position);
        if(d<distance){distance=d;nearest=m.id;}
      }
      for(const [id,bar] of bars){
        const label=bar.parentElement;
        const target=wide?hud:energySlots[Number(id!==own)];
        if(label.parentElement!==target)target.append(label);
        const showRival=wide&&battle || (battle||Hover.retro)&&id===nearest;
        label.hidden=id!==own&&!showRival;
        bar.value=state.pilots[id].health;
      }
    }
    const info=document.createElement('span'),home=document.createElement('button');info.className='weapon-name';hud.append(info,home);
    const icon=document.createElement('img'),ammo=document.createElement('small');
    let shownKind=null,shownAmmo=0;
    function showWeapon(kind,count){
      if(kind!==shownKind){
        shownKind=kind;
        info.replaceChildren();
        if(kind){
          icon.src='weapon-icons/'+kind+(Hover.retro?'-retro':'')+'.png';
          icon.alt=names[kind];info.title=names[kind];
          info.append(icon,ammo);
        }else info.removeAttribute('title');
      }
      if(kind&&count!==shownAmmo)ammo.textContent='×'+count;
      shownAmmo=count;
    }
    if(!battle){
      const label=document.createElement('b');label.textContent='Item';hud.prepend(label);
    }
    home.hidden=true;home.textContent=t('Hauptmenü','Home');home.onclick=()=>HoverEnhanced.showHome();
    let elapsed=0,serial=0,nextSync=0,ended=false,inFlight=false,nextRequest=0;
    function entity(kind,pos,angle=0){
      const id=++serial;
      return {id,kind,x:pos.x,y:pos.y,z:pos.z,angle};
    }
    const pulseWindows=new Map(),flashes=new Map(),seenBlocks=new Map();
    const flashGeo=new THREE.SphereGeometry(195,12,8),flashMat=new THREE.MeshBasicMaterial({color:0x9deaff,transparent:true,opacity:.45,wireframe:true});
    const feedback=document.createElement('span');feedback.className='slow-feedback';(battle?frame:hud).append(feedback);
    const report=document.createElement('div');report.className='round-report';hud.append(report);
    const watch=HoverResults.watch(g,hud);
    const name=id=>mp?.room.players.find(p=>p.id===id)?.name||(id===own?t('Du','You'):'Bot '+ids.indexOf(id));
    const eligible=id=>state.pilots[id].health>0&&(battle||!HoverRace.finished(id));
    function slowOpponent(id,position){
      const enemy=members().filter(p=>p.id!==id&&eligible(p.id)&&state.pilots[p.id].shield<=0&&state.pilots[p.id].hitGrace<=0&&elapsed>=(pulseWindows.get(p.id)?.immuneUntil||0))
        .sort((a,b)=>a.craft.position.distanceToSquared(position)-b.craft.position.distanceToSquared(position))[0];
      if(!enemy)return;
      const rival=state.pilots[enemy.id],prior=pulseWindows.get(enemy.id);
      const start=rival.slowTime>0&&prior?prior.start:elapsed;
      const end=Math.min(start+5,elapsed+3);
      cue(rival,effectSounds.slow);
      rival.speed=.55;rival.slowTime=rival.speedTime=end-elapsed;
      pulseWindows.set(enemy.id,{start,immuneUntil:end>=start+5?end+2:0});
      state.pilots[id].slowTarget=enemy.id;state.pilots[id].slowNotice=2;
    }
    function use(id,action){
      const m=members().find(p=>p.id===id),bag=state.pilots[id];
      if(!host||ended||!m||!eligible(id)||(cooldowns.get(id)||0)>elapsed||(!battle&&!HoverRace.simulating))return;
      const utility={jump:'spring',wall:'wall'}[action];
      const kind=action==='fire'?bag.kind:battle&&utility&&stockCount(bag,utility)>0?utility:null;
      if(!kind)return;
      const craft=m.craft,p=craft.position;
      if(kind==='spring'&&Math.abs(craft.velocity.y)>40)return;
      if(kind!=='slow')cue(bag,effectSounds[kind]);
      if(weapons[kind]){
        const shot=entity(kind,p,craft.angle);
        shots.push({...shot,owner:id,life:2.5});
        if(--bag.ammo<=0)bag.kind=null;
      }else{
        if(kind==='spring')bag.jumps++;
        if(kind==='wall'){
          const wall=entity(kind,p,craft.angle);wall.x+=Math.sin(wall.angle)*355;wall.z+=Math.cos(wall.angle)*355;
          walls.push({...wall,owner:id,life:5});
        }
        if(kind==='shield')bag.shield=6;
        if(kind==='boost'){bag.speed=1.45;bag.speedTime=3;bag.slowTime=0;}
        if(kind==='slow'){
          slowOpponent(id,p);
        }
        if(battle){
          bag[kind]--;
          bag.utility=bag.spring?'spring':bag.wall?'wall':null;
        }else bag.kind=null;
      }
      cooldowns.set(id,elapsed+(weapons[kind]?.delay||.3));nextSync=0;
    }
    function input(action){
      if(host)return use(own,action);
      if(elapsed<nextRequest||!g.connected||!state.pilots[own].health)return;
      const bag=state.pilots[own];
      if(!(action==='fire'?bag.kind:stockCount(bag,action==='jump'?'spring':'wall')))return;
      nextRequest=elapsed+.22;mp.arcade('arcadeInput',action).catch(()=>{});
    }
    g.craft.fire=()=>input('fire');g.craft.placeWall=()=>input('wall');g.craft.jump=()=>input('jump');
    function pickup(id,index){
      const bag=state.pilots[id],kind=state.kinds[index];
      if(!kind||!battle&&bag.kind)return;
      if(weapons[kind]||!battle){bag.kind=kind;bag.ammo=weapons[kind]?(battle?weapons[kind].ammo:1):0;}
      else if(kind==='spring'||kind==='wall'){
        if(bag[kind]>=9)return;
        bag[kind]++;bag.utility=kind;
      }
      else if(kind==='shield')bag.shield=6;
      else if(kind==='boost'){bag.speed=1.45;bag.speedTime=3;bag.slowTime=0;}
      else{
        slowOpponent(id,slots[index].location);
      }
      const instant=battle&&['shield','boost'].includes(kind);
      cue(bag,instant?effectSounds[kind]:pickupSounds[kind]||'HIT_POD');
      bag.pickups++;state.kinds[index]=null;slots[index].wait=3;nextSync=0;
    }
    function damage(victim,owner,amount){
      const bag=state.pilots[victim],attacker=state.pilots[owner];
      attacker.landed++;attacker.damage+=Math.min(bag.health,amount);
      bag.health=Math.max(0,bag.health-amount);bag.hitGrace=1;
      if(!bag.health){
        bag.by=owner;attacker.kills++;bag.rank=1+ids.filter(id=>state.pilots[id].health>0).length;
        bag.outAt=elapsed;const pos=members().find(p=>p.id===victim).craft.position;bag.wreck=[pos.x,pos.y,pos.z];
        bag.drone=battle&&ids.length>=3&&bag.rank>2&&lastPulse;bag.armTime=1.5;
        bag.kind=bag.utility=null;bag.spring=bag.wall=0;bag.shield=bag.ammo=0;
      }
    }
    function advance(dt,field){
      for(const [i,slot] of slots.entries()){
        if(!state.kinds[i]&&(slot.wait-=dt)<=0)state.kinds[i]=choose(kinds);
        for(const m of field)if(eligible(m.id)&&m.craft.position.distanceTo(slot.location)<205)pickup(m.id,i);
      }
      for(const m of field){
        const bag=state.pilots[m.id];
        if(bag.drone){
          bag.armTime-=dt;
          if(bag.armTime<=0&&field.filter(other=>eligible(other.id)).length>1){
            const target=field.filter(other=>eligible(other.id)&&!state.pilots[other.id].hitGrace&&
              other.craft.position.distanceTo(m.craft.position)<340&&!w.getCollision(m.craft.position,other.craft.position))
              .sort((a,b)=>a.craft.position.distanceToSquared(m.craft.position)-b.craft.position.distanceToSquared(m.craft.position))[0];
            if(target){
              bag.drone=false;bag.blast=(bag.blast||0)+1;cue(bag,'ARC_PLASMA');
              const hit=state.pilots[target.id];if(hit.shield>0){hit.shield=0;hit.blocks++;cue(hit,'SHIELD');}
              else{hit.hits++;cue(hit,'HIT_ROBT');damage(target.id,m.id,34);}
              nextSync=0;
            }
          }
        }
        if(!bag.health)continue;
        if(damageRace&&eligible(m.id)&&g.chargeLane){
          const pos=m.craft.position,prev=lastPositions.get(m.id);
          // Remote interpolation can repeat a sample between network packets.
          const stamp=prev?.at??elapsed;
          if(!prev||!prev.pos.equals(pos)||m.id===own||m.bot){
            const gain=g.chargeLane.healing(prev?.pos,pos,Math.min(elapsed-stamp,.3));
            if(gain>0&&bag.health<100&&!bag.repairing)cue(bag,'SPEED_EN');
            bag.repairing=gain>0;
            bag.health=Math.min(100,bag.health+gain);
            lastPositions.set(m.id,{pos:pos.clone(),at:elapsed});
          }
        }
        bag.hitGrace=Math.max(0,bag.hitGrace-dt);bag.shield=Math.max(0,bag.shield-dt);
        bag.slowTime=Math.max(0,bag.slowTime-dt);bag.slowNotice=Math.max(0,bag.slowNotice-dt);
        if((bag.speedTime-=dt)<=0){bag.speedTime=0;bag.speed=1;}
        if(!battle&&m.bot&&bag.kind)use(m.id,'fire');
      }
      for(let i=shots.length-1;i>=0;i--){
        const s=shots[i],weapon=weapons[s.kind],p=new THREE.Vector3(s.x,s.y,s.z);
        const delta=new THREE.Vector3(-Math.sin(s.angle)*weapon.speed*dt,0,-Math.cos(s.angle)*weapon.speed*dt),q=p.clone().add(delta);
        let hit=null,best=Infinity;
        for(const m of field){
          if(m.id===s.owner||!eligible(m.id))continue;
          const pos=m.craft.position,f=Math.max(0,Math.min(1,pos.clone().sub(p).dot(delta)/(delta.lengthSq()||1)));
          const near=p.clone().add(delta.clone().multiplyScalar(f));
          if(f<best&&Math.abs(near.y-pos.y)<92&&Math.hypot(near.x-pos.x,near.z-pos.z)<180&&!w.getCollision(p,near)){
            hit=m;best=f;
          }
        }
        if(hit&&state.pilots[hit.id].hitGrace<=0&&(!battle||Object.values(state.pilots).filter(pilot=>pilot.health>0).length>1)){
          const bag=state.pilots[hit.id];
          if(bag.shield<=0){
            bag.hits++;cue(bag,'HIT_ROBT');
            if(battle||damageRace){
              damage(hit.id,s.owner,weapon.damage);
            }
            else{bag.slowTime=0;bag.speed=s.kind==='plasma'?.48:.65;bag.speedTime=2;bag.shield=2;}
            nextSync=0;
          }else{bag.blocks++;cue(bag,'SHIELD');if(battle||damageRace)bag.shield=0;nextSync=0;}
        }
        if(hit||(s.life-=dt)<=0||w.getCollision(p,q)||w.getGroundHeightBelowPoint(new THREE.Vector3(q.x,q.y+128,q.z))>q.y)shots.splice(i,1);
        else {s.x=q.x;s.z=q.z;}
      }
      for(let i=walls.length-1;i>=0;i--)if((walls[i].life-=dt)<=0)walls.splice(i,1);
    }
    function renderObjects(dt){
      const seen=new Set();
      function draw(key,kind,x,y,z,angle,size){
        seen.add(key);let mesh=rendered.get(key);
        if(mesh?.userData.kind!==kind){
          if(mesh)g.scene.remove(mesh);
          mesh=key.startsWith('wall')?new THREE.Mesh(wallGeo,wallMat):models.make(kind,size);
          mesh.userData.kind=kind;rendered.set(key,mesh);g.scene.add(mesh);
        }
        mesh.position.set(x,y,z);mesh.rotation.y=angle;
      }
      slots.forEach((s,i)=>{const k=state.kinds[i],p=s.location;const pod=pods.get(i);
        if(pod&&pod.kind!==k)clearPod(i);
        if(stockPods[k]){
          if(!pods.has(i)){
            // Keep arcade collisions authoritative; only borrow CTF's visual constructor.
            const visual=w.spawnPod.call({map:w.map,scene:g.scene,pods:[]},{X:p.x,Y:p.y,Z:p.z},stockPods[k]);
            if(visual.mesh)visual.location.y=p.y-76;
            visual.kind=k;pods.set(i,visual);
          }
          pods.get(i).update(dt);
        }else if(k)draw('pod'+i,k,p.x,p.y+12,p.z,elapsed*1.6+i,90);});
      for(const m of members())if(state.pilots[m.id]?.drone){
        const p=m.craft.position;draw('drone'+m.id,'plasma',p.x,p.y+95,p.z,elapsed*3,90);
      }
      for(const s of shots)draw('shot'+s.id,s.kind,s.x,s.y,s.z,elapsed*4,40);
      for(const v of walls)draw('wall'+v.id,'wall',v.x,v.y,v.z,v.angle,1);
      for(const [key,mesh] of rendered)if(!seen.has(key)){g.scene.remove(mesh);rendered.delete(key);}
    }
    function snapshot(){return {pilots:state.pilots,kinds:state.kinds,shots,walls};}
    function receive(data){
      if(host)return;
      state.pilots=data.pilots;state.kinds=data.kinds;shots.splice(0,shots.length,...data.shots);walls.splice(0,walls.length,...data.walls);
    }
    const driveBot=(controller,id)=>HoverBattle.drive(controller,id,w,slots,state,members,use);
    if(battle&&!mp)w.drones.forEach((d,i)=>driveBot(d,ids[i+1]));
    active={receive,use,driveBot};
    const update=g.updatePhysics;
    g.updatePhysics=function(dt){
      if(ended||(!mp&&damageRace&&g.craft.raceOut&&!HoverRace.simulating))return;
      elapsed+=dt;
      const field=members(),local=field.filter(m=>m.id===own||host&&m.bot);
      const positions=local.map(m=>m.craft.position.clone());
      for(const m of local){
        const bag=state.pilots[m.id],c=m.craft;
        c.maxSpeedModifier=bag.speed*(damageRace ? .90+.10*bag.health/100 : 1);c.maxSpeedModifierTime=bag.speedTime>0?bag.speedTime+dt:0;
        c.protectionTime=Math.max(bag.hitGrace||0,bag.shield);
        if(bag.jumps>(jumps.get(m.id)||0)){if(c.profile?.retailBlock)HoverRetailDriving.jump(c);else c.velocity.y=800;jumps.set(m.id,bag.jumps);}
        if(!bag.health&&!bag.drone){c.disabledTime=1;c.velocity.set(0,0,0);}
      }
      update.call(this,dt);
      // The archived disabled-craft path uses an empty string for idle thrust.
      // Network craft states use numeric thrust, including while spectating.
      if(mp)for(const {craft} of local)if(craft.lastEngine==='')craft.lastEngine=0;
      if(mp&&!g.connected||!battle&&!HoverRace.simulating)return;
      for(const [i,m] of local.entries()){
        const c=m.craft,p=positions[i];
        if(!state.pilots[m.id].health&&!state.pilots[m.id].drone){c.position.copy(p);continue;}
        for(const v of walls){
          const along=q=>(q.x-v.x)*Math.sin(v.angle)+(q.z-v.z)*Math.cos(v.angle);
          const a=along(p),b=along(c.position);
          if(Math.abs(b)>135&&a*b>0||Math.abs(b)>=Math.abs(a)&&a*b>0)continue;
          if(Math.abs((c.position.x-v.x)*Math.cos(v.angle)-(c.position.z-v.z)*Math.sin(v.angle))>492||Math.abs(c.position.y-v.y)>166)continue;
          c.position.copy(p);const normal=c.velocity.x*Math.sin(v.angle)+c.velocity.z*Math.cos(v.angle);
          c.velocity.x-=1.4*normal*Math.sin(v.angle);c.velocity.z-=1.4*normal*Math.cos(v.angle);
        }
      }
      if(host)advance(dt,field);
      else for(const s of shots){s.x-=Math.sin(s.angle)*weapons[s.kind].speed*dt;s.z-=Math.cos(s.angle)*weapons[s.kind].speed*dt;}
      renderObjects(dt);updateBars(field);
      for(const m of field){const hp=state.pilots[m.id].health;if(battle)m.craft.health=hp;
        if(!hp&&state.pilots[m.id].wreck){
          const pilot=state.pilots[m.id];
          if(damageRace)m.craft.raceOut=pilot.outAt||1;
          if(!wrecks.has(m.id))m.craft.isVisible=()=>false;
          if(m.craft.mesh)m.craft.mesh.visible=false;
          if(!wrecks.has(m.id)){
            if(damageRace&&m.id===own){
              g.wreckCameraPosition=new THREE.Vector3(...pilot.wreck);
              if(mp)g.spectateAfter=performance.now()+3000;
            }
            wrecks.set(m.id,hoverWreck(g,pilot.wreck,ids.indexOf(m.id)));
            Hover.audio.getSound('ARC_EXPLOSION').play();
          }
        }}
      const bag=state.pilots[own];
      if(battle)showWeapon(bag.kind,bag.ammo);
      else info.textContent=bag.kind?names[bag.kind]+(bag.ammo?' × '+bag.ammo:''):t('Item einsammeln','Collect an item');
      const heldEffect=!battle&&['boost','slow','shield'].includes(bag.kind)?bag.kind:'';
      if(frame.dataset.heldEffect!==heldEffect)frame.dataset.heldEffect=heldEffect;
      for(const [sound,count] of Object.entries(bag.sounds||{})){
        if(count>(audioCounts[sound]||0))Hover.audio.getSound(sound).play();
        audioCounts[sound]=count;
      }
      feedback.textContent=[bag.slowTime>0?t('Bremspuls ','Slow pulse ')+Math.ceil(bag.slowTime)+' s':'',
        bag.slowNotice>0?name(bag.slowTarget)+t(' gebremst',' slowed'):''].filter(Boolean).join(' · ');
      for(const m of field){
        const blocked=state.pilots[m.id].blocks+(state.pilots[m.id].blast||0);
        if(blocked>(seenBlocks.get(m.id)||0)){
          const mesh=flashes.get(m.id)?.mesh||new THREE.Mesh(flashGeo,flashMat);
          if(!mesh.parent)g.scene.add(mesh);
          flashes.set(m.id,{mesh,end:elapsed+.45});
        }
        seenBlocks.set(m.id,blocked);
        const flash=flashes.get(m.id);
        if(flash){flash.mesh.position.copy(m.craft.position);if(elapsed>=flash.end){g.scene.remove(flash.mesh);flashes.delete(m.id);}}
      }
      if(bag.drone)info.textContent=t("Letzter Puls · Gegner berühren","Last pulse · ram a rival");
      if(battle&&bag.health===0&&!bag.drone)watch(field.filter(m=>eligible(m.id)).map(m=>({...m,name:name(m.id)})));
      const alive=ids.filter(id=>state.pilots[id].health>0);
      if(host&&mp&&!inFlight&&elapsed>=nextSync){
        nextSync=elapsed+.13;inFlight=true;
        mp.arcade('arcadeFrame',snapshot()).then(ok=>{
          if(ok&&battle&&alive.length===1)return mp.arcade('battleWinner',alive[0]).then(done=>{ended=!!done;});
        }).catch(()=>{}).finally(()=>inFlight=false);
      }
      if(!mp&&battle&&alive.length===1&&ids.length>1){
        ended=true;watch([]);HoverResults.show(report,'battle',ids.map(id=>{
          const p=state.pilots[id];return {rank:p.rank||1,name:name(id),damage:p.damage,hits:p.landed,kills:p.kills,by:p.by?name(p.by):null};
        }).sort((a,b)=>a.rank-b.rank));
        HoverResults.ceremony(report,[{maze:opts.mazeId,name:opts.customMapName,pilots:ids.map(id=>({
          id,name:name(id),points:ids.length-(state.pilots[id].rank||1)+1,ship:HoverResults.profileKey(field.find(m=>m.id===id)?.craft.profile)
        })).sort((a,b)=>b.points-a.points)}]);info.textContent=alive[0]===own?t('Duell gewonnen','Duel won'):t('Duell verloren','Duel lost');home.hidden=false;
      }
    };
    this.releaseArcade=()=>{for(const wreck of wrecks.values())wreck.close();releaseScenery?.();active=null;for(const index of pods.keys())clearPod(index);g.spectatorCraft=null;for(const f of flashes.values())g.scene.remove(f.mesh);flashGeo.dispose();flashMat.dispose();for(const mesh of rendered.values())g.scene.remove(mesh);models.dispose();wallGeo.dispose();wallMat.dispose();hud.remove();for(const slot of energySlots)slot.remove();feedback.remove();};
    return result;
  };
  proto.remove=function(){this.releaseArcade?.();return remove.call(this);};
  window.HoverArcade={receive:data=>active?.receive(data),input:(id,action)=>active?.use(id,action),
    driver(craft,id){const controller={craft};active?.driveBot(controller,id);return controller.update;}};
})();
