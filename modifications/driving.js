/* The site builder inserts the three verified 16.16 player blocks here. */
(function(){
  'use strict';
  const blocks=/* retail player blocks */null;
  const keys=['HBegParams','HIntParams','HExpParams'];
  window.hoverDrivingProfile=function(profile,enabled){
    const block=blocks[keys[profile?.id]];
    if(!enabled||!block||profile.modelName!==['Drone_Model_1','Drone_Model_2','Drone_Model_3'][profile.id])return profile;
    return {...profile,acceleration:block[0]/65536,maxSpeed:block[2]/65536,
      turnSpeed:block[10]*Math.PI/(65536*256)};
  };
  const proto=Hover.views.GameView.prototype,init=proto.initGame;
  proto.initGame=function(){
    const opts=this.options;
    opts.retailHandling=opts.gameId?!!window.HoverMultiplayer?.room?.retailHandling:
      (opts.retailHandling??HoverPreferences.values.retailHandling);
    opts.craftProfile=hoverDrivingProfile(opts.craftProfile||Hover.Profiles.Easy,opts.retailHandling);
    return init.apply(this,arguments);
  };
})();
