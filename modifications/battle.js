/* Extended edition. A local duel on the archived open Neon Causeway layout. */
(function(){
  'use strict';
  const de=hoverLocale.lang==='de',t=(a,b)=>de?a:b;
  const panel=document.createElement('label');
  panel.innerHTML=`${t('Battle-Arena','Battle arena')} <select><option value="51">Neon Battle Arena</option><option value="52">${t('Stadt','City')}</option><option value="53">${t('Kanalisation','Sewer')}</option><option value="54">${t('Burg','Castle')}</option><option value="55">Neon Causeway</option></select>`;
  HoverEnhanced.controls.get('solo-options').querySelector('div').append(panel);
  HoverEnhanced.registerHomeMode('enhanced-battle',panel);
  HoverEnhanced.startBattle=()=>HoverMaps.startBattle(HoverEnhanced.controls.get('solo-retro').checked,Number(panel.querySelector('select').value));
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
      if(!bag?.health||!enemy){rival.update(dt,0,0);return;}
      const q=enemy.craft.position;
      const visible=bag.ammo&&Math.abs(q.y-p.y)<125&&!world.getCollision(p,q);
      if(replan<=0){
        const goals=bag.ammo?[q]:slots.filter((_,i)=>weapons[state.kinds[i]]).map(s=>s.location).sort((a,b)=>p.distanceToSquared(a)-p.distanceToSquared(b));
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
      if(bag.utility==='wall'&&firing)use(id,'wall');
      if(bag.utility==='spring'&&stalled>1)use(id,'jump');
    };
  }
  window.HoverBattle={drive,weapons};
})();
