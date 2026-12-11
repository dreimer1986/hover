/* The site builder inserts the three verified 16.16 player blocks here. */
(function(){
  'use strict';
  const blocks=/* retail player blocks */null;
  const keys=['HBegParams','HIntParams','HExpParams'];
  window.hoverDrivingProfile=function(profile,enabled){
    const block=blocks[keys[profile?.id]];
    if(!enabled||!block||profile.modelName!==['Drone_Model_1','Drone_Model_2','Drone_Model_3'][profile.id])return profile;
    return {...profile,retailBlock:block,drag:-block[1],turnDrag:block[6],acceleration:block[0]/65536,maxSpeed:block[2]/65536,
      turnSpeed:block[10]*Math.PI/(65536*256)};
  };
  // Windows velocities are signed 16.16 map units per 50 ms tick.
  const unit=65536, radians=Math.PI/256, tick=.05;
  const mul=(a,b)=>Math.floor(a*b/unit);
  const fixed=value=>Math.round(value*unit);
  const trig=value=>Math.trunc(value*unit);
  function headingAt(angle,steps){
    // Native heading grows from +X towards +Z. Three.js starts at -Z.
    const sector=Math.floor((-angle-Math.PI/2)*steps/(2*Math.PI)+1e-10);
    return -Math.PI/2-sector*2*Math.PI/steps;
  }
  function distance(x,z){
    const a=Math.abs(Math.floor(x/unit)),b=Math.abs(Math.floor(z/unit));
    const estimate=a+b-Math.floor(Math.min(a,b)/2)+1;
    return Math.floor((estimate+Math.floor((a*a+b*b)/estimate))/2);
  }
  window.HoverRetailDriving={
    update(craft,dt,turn,throttle){
      craft.retailTime=(craft.retailTime||0)+dt;
      while(craft.retailTime+1e-9>=tick){
        craft.retailTime-=tick;
        (craft.retailPrevious ||= craft.position.clone()).copy(craft.position);
        craft.retailPreviousAngle=craft.angle;
        const block=craft.profile.retailBlock;
        const previous=craft.angle;
        const limit=fixed(craft.turnSpeed/radians);
        let rate=Math.round(craft.turnRate/radians*unit);
        if(turn) rate=Math.max(-limit,Math.min(limit,rate-Math.round(turn*limit)));
        rate-=mul(rate,block[6]);
        craft.turnRate=rate/unit*radians;
        craft.angle+=craft.turnRate;
        craft.lastTurn=turn;
        if(!craft.isHeld){
          this.altitude(craft);
          craft.retailThrustAngle=previous;
          craft.applyAccel(tick,Number(throttle)||0);
        }
        (craft.retailEnd ||= craft.position.clone()).copy(craft.position);
        craft.retailEndAngle=craft.angle;
      }
    },
    jump(craft){
      craft.retailJumpTop=craft.position.y+256;
      craft.velocity.y=0;
      craft.onGround=false;
    },
    altitude(craft){
      const floor=craft.world.getGroundHeightBelowPoint(craft.position);
      const rest=floor+96; // Model origin in the browser cockpit.
      const jumping=Number.isFinite(craft.retailJumpTop);
      const target=jumping?craft.retailJumpTop:rest;
      const delta=fixed(target-craft.position.y);
      let rise;
      if(Math.abs(delta)<2*unit)rise=delta;
      else if(delta>0)rise=jumping?Math.trunc(delta/3):delta;
      else rise=Math.floor(36*unit*unit/-delta)-12*unit;
      if(jumping&&(!delta||craft.velocity.y<0))delete craft.retailJumpTop;
      const landed=!jumping&&Math.abs(delta)<2*unit;
      if(landed&&!craft.onGround&&craft.player)Hover.audio.getSound('JUMP_EN').play();
      craft.onGround=landed;
      craft.velocity.y=rise/unit/tick;
    },
    velocity(craft,throttle){
      const block=craft.profile.retailBlock;
      const v=craft.velocity;
      let x=fixed(v.x*tick),z=fixed(v.z*tick);
      const thrust=fixed(craft.acceleration*throttle);
      const angle=headingAt(craft.retailThrustAngle,8192);
      let dx=mul(trig(-Math.sin(angle)),thrust);
      let dz=mul(trig(-Math.cos(angle)),thrust);
      if(!dx)dx=mul(x,block[1]);
      if(!dz)dz=mul(z,block[1]);
      if(Math.abs(dx)<655&&Math.abs(dz)<655){dx=-x;dz=-z;}
      x+=dx;z+=dz;
      let speed=distance(x,z);
      const limit=craft.maxSpeed*craft.maxSpeedModifier;
      if(speed>limit){
        const scale=Math.floor(unit*limit/speed);
        x=mul(x,scale);z=mul(z,scale);speed=limit;
      }
      if(speed>4){
        let heading=headingAt(craft.angle,512);
        const facing=Math.atan2(-x,-z);
        const separation=Math.acos(Math.max(-1,Math.min(1,Math.cos(facing-heading))));
        if(separation>3*Math.PI/4)heading+=Math.PI;
        const tx=mul(trig(-Math.sin(heading)),fixed(speed))-x;
        const tz=mul(trig(-Math.cos(heading)),fixed(speed))-z;
        x+=Math.abs(tx)>256?mul(tx,block[9]):tx;
        z+=Math.abs(tz)>256?mul(tz,block[9]):tz;
      }
      v.x=x/unit/tick;v.z=z/unit/tick;
    },
    wall(craft,normal){
      const block=craft.profile.retailBlock;
      const angle=headingAt(craft.angle,512);
      const speed=craft.velocity.dot(normal)*tick;
      const x=fixed(normal.x*speed),z=fixed(normal.z*speed);
      const impulse=mul(x,trig(-Math.cos(angle)))+mul(z,trig(Math.sin(angle)));
      craft.angle-=mul(impulse,block[5])/unit*radians;
      craft.turnRate-=mul(impulse,block[4])/unit*radians;
    }
  };
  const proto=Hover.views.GameView.prototype,init=proto.initGame;
  const ready=proto.onGameReady;
  proto.onGameReady=function(){
    const result=ready.apply(this,arguments),game=this.game,draw=game.draw;
    game.draw=function(dt){
      const craft=game.spectatorCraft||game.craft;
      if(!craft.retailEnd||!craft.position.equals(craft.retailEnd)||craft.angle!==craft.retailEndAngle)
        return draw.call(this,dt);
      // The camera shares the simulation position. Restore it before another
      // controller, network snapshot or physics tick can observe the render pose.
      const alpha=Math.max(0,Math.min(1,craft.retailTime/tick));
      craft.position.copy(craft.retailPrevious).lerp(craft.retailEnd,alpha);
      const delta=craft.retailEndAngle-craft.retailPreviousAngle;
      craft.angle=craft.retailPreviousAngle+alpha*Math.atan2(Math.sin(delta),Math.cos(delta));
      try{return draw.call(this,dt);}
      finally{craft.position.copy(craft.retailEnd);craft.angle=craft.retailEndAngle;}
    };
    return result;
  };
  proto.initGame=function(){
    const opts=this.options;
    opts.retailHandling=opts.gameId?!!window.HoverMultiplayer?.room?.retailHandling:
      (opts.retailHandling??HoverPreferences.values.retailHandling);
    opts.craftProfile=hoverDrivingProfile(opts.craftProfile||Hover.Profiles.Easy,opts.retailHandling);
    return init.apply(this,arguments);
  };
})();
