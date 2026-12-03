/* Extended edition. A local duel on the archived open Neon Causeway layout. */
(function(){
  'use strict';
  const de=hoverLocale.lang==='de',t=(a,b)=>de?a:b;
  const panel=document.createElement('div');
  panel.innerHTML=`<p>${t('Duell gegen die KI auf der offenen Neon Battle Arena. Sammle Waffen, bevor du feuerst. Ein Schild fängt Treffer ab. Mit einer Feder kannst du über Schüsse springen.','Duel the AI in the open Neon Battle Arena. Collect weapons before firing. Shields block hits. Collect a spring to jump over shots.')}</p>
    <p>${t('Blau: Impuls · Rot: Plasma · Schild: 6 Sekunden Schutz','Blue: pulse · Red: plasma · Shield: 6 seconds of protection')}</p>
    <label><input type="checkbox"> Retro</label> <button type="button">${t('Duell starten','Start duel')}</button><p role="status"></p>`;
  HoverEnhanced.registerSection('battle','Battle',panel);
  const start=panel.querySelector('button'),status=panel.querySelector('[role=status]');
  start.onclick=async()=>{
    start.disabled=true;status.textContent=t('Arena wird geladen …','Loading arena …');
    try{await HoverMaps.startBattle(panel.querySelector('input').checked);status.textContent='';}
    catch(error){status.textContent=error.message;}finally{start.disabled=false;}
  };
  const weapons={
    pulse:{name:t('Impuls','Pulse'),color:0x45caff,damage:18,speed:3700,delay:.32,ammo:14},
    plasma:{name:'Plasma',color:0xff693f,damage:36,speed:2350,delay:.8,ammo:8}
  };
  const proto=Hover.views.GameView.prototype,ready=proto.onSoundAndGameReady,remove=proto.remove;
  proto.onSoundAndGameReady=function(){
    const result=ready.call(this);
    if(!this.options.battle)return result;
    this.el.classList.add('battle-view');
    const hud=document.createElement('section');
    hud.id='battle-hud';
    hud.innerHTML=`<div>${t('Du','You')} <progress max="100"></progress></div><div>Rival <progress max="100"></progress></div><span></span> <button type="button" hidden>${t('Hauptmenü','Home')}</button>`;
    this.el.append(hud);
    hud.querySelector('button').onclick=()=>{hud.hidden=true;HoverEnhanced.showHome();};
    const game=this.game,world=game.world,player=game.craft,drone=world.drones[0],rival=drone.craft;
    const pilots=[player,rival],slots=[],shots=[];
    const gear=new Map(pilots.map(c=>[c,{kind:null,ammo:0,cooldown:0}]));
    const ball=new THREE.SphereGeometry(45,8,6);
    const materials=Object.fromEntries(Object.entries(weapons).map(([k,w])=>[k,new THREE.MeshBasicMaterial({color:w.color})]));
    function shoot(c){
      const bag=gear.get(c);
      if(!bag.ammo||bag.cooldown>0||c.health<=0)return;
      const w=weapons[bag.kind],mesh=new THREE.Mesh(ball,materials[bag.kind]);
      mesh.position.copy(c.position);
      game.scene.add(mesh);
      shots.push({mesh,w,target:c===player?rival:player,life:2.5,vx:-Math.sin(c.angle)*w.speed,vz:-Math.cos(c.angle)*w.speed});
      bag.ammo--;bag.cooldown=w.delay;
    }
    player.fire=()=>shoot(player);
    const halo=new THREE.TorusGeometry(82,9,6,24);
    const pickupColors={pulse:0x45caff,plasma:0xff693f,shield:0x5cf692,spring:0xffdc5c};
    const rings=Object.fromEntries(Object.entries(pickupColors).map(([k,color])=>[k,new THREE.MeshBasicMaterial({color})]));
    function spawn(slot){
      const pod=world.spawnPod(slot.pos,{pulse:1,plasma:2,shield:4,spring:5}[slot.kind]);
      pod.location.y=slot.pos.Y;
      slot.ring.position.copy(pod.location);slot.ring.position.y-=48;slot.ring.visible=true;
      slot.pod=pod;
      pod.onHit=c=>{
        const w=weapons[slot.kind];
        if(w){Object.assign(gear.get(c),{kind:slot.kind,ammo:w.ammo});}
        else if(slot.kind==='shield')c.applyProtection(6);
        else c.addSpring();
        if(c===player)Hover.audio.getSound(pod.sound||'HIT_POD').play();
        slot.pod=null;slot.ring.visible=false;slot.wait=10;
      };
    }
    function add(kind,x,y,z){
      const ring=new THREE.Mesh(halo,rings[kind]);ring.rotation.x=Math.PI/2;game.scene.add(ring);
      const slot={kind,ring,pos:{X:x,Y:y,Z:z},wait:0,pod:null};
      slots.push(slot);spawn(slot);
    }
    // Both ships begin facing a weapon on the lower floor.
    for(const [i,c] of pilots.entries()){
      const x=i?20224:13568,z=16384;
      c.position.set(x,96,z);c.angle=i?Math.PI/2:-Math.PI/2;c.velocity.set(0,0,0);
      add(i?'plasma':'pulse',x+(i?-600:600),96,z);
    }
    for(const [i,p] of [[10240,10240],[23552,23552],[12288,24576],[24576,12288],[6144,16384],[27648,19456],[6144,6144],[27648,27648],[16896,16896]].entries()){
      add(['shield','spring','pulse','plasma'][i%4],p[0],i>=6?1632:96,p[1]);
    }
    let path=[],replan=0,ended=false;
    drone.update=dt=>{
      replan-=dt;
      const bag=gear.get(rival),p=rival.position,q=player.position;
      const visible=bag.ammo&&Math.abs(q.y-p.y)<125&&!world.getCollision(p,q);
      if(!visible&&replan<=0){
        const goals=bag.ammo?[q]:slots.filter(s=>s.pod&&weapons[s.kind]).map(s=>s.pod.location).sort((a,b)=>p.distanceToSquared(a)-p.distanceToSquared(b));
        path=[];for(const goal of goals){const route=world.customNavigation.route(p,goal);if(route){path=route;break;}}
        replan=1.2;
      }
      while(path.length>1&&p.distanceTo(path[0])<250)path.shift();
      const aim=visible?q:path[0];
      if(aim){
        const bearing=Math.atan2(p.x-aim.x,p.z-aim.z);
        const delta=Math.atan2(Math.sin(bearing-rival.angle),Math.cos(bearing-rival.angle));
        const approach=!visible||p.distanceTo(q)>2400;
        rival.update(dt,Math.max(-1,Math.min(1,-2*(delta-rival.turnRate*4))),approach&&Math.abs(delta)<.75&&rival.velocity.length()<850?1:0);
        if(visible&&Math.abs(delta)<.09&&p.distanceTo(q)<5000)shoot(rival);
      }else rival.update(dt,0,0);
      world.checkForPodHits(rival);
    };
    const bars=hud.querySelectorAll('progress'),info=hud.querySelector('span'),home=hud.querySelector('button');
    hud.hidden=false;home.hidden=true;
    const update=game.updatePhysics;
    game.updatePhysics=function(dt){
      if(ended)return;
      for(const bag of gear.values())bag.cooldown=Math.max(0,bag.cooldown-dt);
      for(const slot of slots)if(!slot.pod&&(slot.wait-=dt)<=0)spawn(slot);
      update.call(this,dt);
      for(let i=shots.length-1;i>=0;i--){
        const shot=shots[i],p=shot.mesh.position,q=p.clone();
        q.x+=shot.vx*dt;q.z+=shot.vz*dt;shot.life-=dt;
        const target=shot.target,segment=q.clone().sub(p);
        const fraction=Math.max(0,Math.min(1,target.position.clone().sub(p).dot(segment)/(segment.lengthSq()||1)));
        const near=p.clone().add(segment.multiplyScalar(fraction));
        const hit=Math.hypot(near.x-target.position.x,near.z-target.position.z)<180&&Math.abs(near.y-target.position.y)<92;
        if(hit&&!world.getCollision(p,near)){
          target.applyDamage(shot.w.damage,shot);
          Hover.audio.getSound(target.isProtected()?'SHIELD':'HIT_ROBT').play();
        }
        if(hit||shot.life<=0||world.getCollision(p,q)||world.getGroundHeightBelowPoint(new THREE.Vector3(q.x,p.y+128,q.z))>q.y){
          game.scene.remove(shot.mesh);shots.splice(i,1);
        }else p.copy(q);
      }
      pilots.forEach((c,i)=>bars[i].value=Math.max(0,c.health));
      const bag=gear.get(player);
      info.textContent=bag.ammo?weapons[bag.kind].name+' × '+bag.ammo:t('Waffe einsammeln','Collect a weapon');
      if(player.health<=0||rival.health<=0){
        ended=true;info.textContent=player.health<=0?t('Duell verloren','Duel lost'):t('Duell gewonnen','Duel won');home.hidden=false;
      }
    };
    this.releaseBattle=()=>{
      for(const shot of shots)game.scene.remove(shot.mesh);
      for(const slot of slots)game.scene.remove(slot.ring);
      ball.dispose();halo.dispose();
      for(const m of [...Object.values(materials),...Object.values(rings)])m.dispose();
      hud.remove();
    };
    return result;
  };
  proto.remove=function(){this.releaseBattle?.();return remove.call(this);};
})();
