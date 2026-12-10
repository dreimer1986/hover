/* A short outside line before a bend. Positions are in course coordinates. */
function hoverChargeLane(game, corners, gates) {
  const lanes = gates.map((gate, i) => {
    const next = gates[(i + 1) % gates.length], a = corners[i], b = corners[(i + 1) % corners.length];
    const bend = gate.dx * next.dz - gate.dz * next.dx;
    const length = Math.hypot(b.X - a.X, b.Z - a.Z);
    const offset = Math.sign(bend || 1) * gate.width * .55;
    const halfWidth = Math.min(230, gate.width * .26);
    const halfLength = Math.min(690, length * .13);
    return {
      x: a.X + .7 * (b.X - a.X) + gate.dz * offset,
      z: a.Z + .7 * (b.Z - a.Z) - gate.dx * offset,
      dx: gate.dx, dz: gate.dz, height: gate.height, halfWidth, halfLength,
      score: length * (.3 + Math.abs(bend)) * (i === 0 ? .45 : 1)
    };
  }).sort((a,b) => b.score - a.score);
  function point(lane, along, across) {
    const x = lane.x + along * lane.dx + across * lane.dz;
    const z = lane.z + along * lane.dz - across * lane.dx;
    const floor = game.world.getGroundHeightBelowPoint(new THREE.Vector3(x,lane.height+168,z));
    return new THREE.Vector3(x,floor+5,z);
  }
  // Prefer a supported, unobstructed strip even on player-made courses.
  const lane = lanes.find(l => {
    const samples = [-1,0,1].flatMap(f => [-1,1].map(s => point(l,f*l.halfLength,s*l.halfWidth)));
    if (samples.some(p => !Number.isFinite(p.y) || Math.abs(p.y-l.height)>112)) return false;
    return samples.slice(0,2).every((p,i) => {
      const end=samples[4+i];
      return !game.world.getCollisionXYZ(p.x,p.y+91,p.z,end.x,end.y+91,end.z);
    });
  });
  if (!lane) return null;
  const meshData = new THREE.Geometry(), retro = Hover.retro;
  function paint(coords,color,lift) {
    const start=meshData.vertices.length;
    for(const [x,z] of coords){const p=point(lane,z,x);p.y+=lift;meshData.vertices.push(p);}
    for(let i=1;i<coords.length-1;i++)
      meshData.faces.push(new THREE.Face3(start,start+i,start+i+1,undefined,new THREE.Color(color)));
  }
  const w=lane.halfWidth,h=lane.halfLength;
  for(let i=0;i<8;i++){
    const a=-h+2*h*i/8,b=-h+2*h*(i+1)/8;
    paint([[-w,a],[w,a],[w,b],[-w,b]],retro?0x236f58:0x15404a,0);
    for(const side of [-1,1]){
      paint([[side*w,a],[side*(w-12),a],[side*(w-12),b],[side*w,b]],0x77ffd8,3);
      paint([[side*w*.8,a],[0,a+(b-a)*.52],[0,a+(b-a)*.78],[side*w*.8,a+(b-a)*.26]],retro?0xfae477:0x78ffda,4);
    }
  }
  const material=new THREE.MeshBasicMaterial({vertexColors:THREE.FaceColors,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(meshData,material);mesh.name='Charge lane';game.scene.add(mesh);
  const pilots=new WeakMap();
  function step(craft,dt){
    let state=pilots.get(craft);
    if(!state){state={charge:0,boost:0,used:false};pilots.set(craft,state);}
    const x=craft.position.x-lane.x,z=craft.position.z-lane.z;
    const along=x*lane.dx+z*lane.dz,across=x*lane.dz-z*lane.dx;
    const inside=Math.abs(along)<=h&&Math.abs(across)<=w&&Math.abs(craft.position.y-lane.height-96)<125;
    const forward=craft.velocity.x*lane.dx+craft.velocity.z*lane.dz;
    state.boost=Math.max(0,state.boost-dt);
    if(inside&&forward>0&&!state.used){
      state.charge+=forward*dt;
      if(state.charge>=h*.85){state.used=true;state.boost=1.8;if(craft===game.craft)Hover.audio.getSound('SPEED_EN').play();}
    }
    if(!inside){state.charge=0;state.used=false;}
    return state;
  }
  // Clip the movement segment to the strip, including its deck height.
  function healing(from,to,dt){
    if(!from||dt<=0||Math.hypot(to.x-from.x,to.z-from.z)<.001)return 0;
    function coordinates(p){
      const x=p.x-lane.x,z=p.z-lane.z;
      return [x*lane.dx+z*lane.dz,x*lane.dz-z*lane.dx,p.y-lane.height-96];
    }
    const a=coordinates(from),b=coordinates(to),bounds=[h,w,125];
    let enter=0,exit=1;
    for(let i=0;i<3;i++){
      const delta=b[i]-a[i],limit=bounds[i];
      if(!delta){if(Math.abs(a[i])>limit)return 0;continue;}
      const t1=(-limit-a[i])/delta,t2=(limit-a[i])/delta;
      enter=Math.max(enter,Math.min(t1,t2));exit=Math.min(exit,Math.max(t1,t2));
    }
    return Math.max(0,exit-enter)*dt*75*1920/(2*h);
  }
  return {lane,step,healing,close(){game.scene.remove(mesh);material.dispose();meshData.dispose();}};
}
