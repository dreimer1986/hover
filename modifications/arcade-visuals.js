/* Shared geometry for the small projectile and its larger pickup. */
function hoverItemModels(colors){
  const sphere=new THREE.SphereGeometry(1,14,10),lines=new THREE.Geometry();
  for(let i=0;i<16;i++){
    const y=1-2*(i+.5)/16,phi=i*2.39996,r=Math.sqrt(1-y*y);
    const dir=new THREE.Vector3(r*Math.cos(phi),y,r*Math.sin(phi));
    const side=new THREE.Vector3(-Math.sin(phi),0,Math.cos(phi));
    let last=dir.clone().multiplyScalar(.16);
    for(let n=1;n<=5;n++){
      const v=dir.clone().multiplyScalar(.16+n*.165).add(side.clone().multiplyScalar(Math.sin(n*2+i)*.12));
      lines.vertices.push(last,v);
      if(n===4)lines.vertices.push(v,dir.clone().multiplyScalar(.96).add(side.clone().multiplyScalar(-.22)));
      last=v;
    }
  }
  const materials=[],shapes={},textures=[];
  for(const [kind,color] of Object.entries(colors)){
    const group=new THREE.Object3D();
    if(!Hover.retro){
      const material=new THREE.MeshBasicMaterial({color});
      materials.push(material);
      const core=new THREE.Mesh(sphere,material);core.scale.set(.24,.24,.24);group.add(core);
      const shell=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.18,depthWrite:false});
      const arc=new THREE.LineBasicMaterial({color:new THREE.Color(color).lerp(new THREE.Color(0xffffff),.42)});
      materials.push(shell,arc);group.add(new THREE.Mesh(sphere,shell));group.add(new THREE.Line(lines,arc,THREE.LinePieces));
    }else{
      // A world-space mesh follows the parent scale in the archived Three.js renderer.
      const canvas=document.createElement('canvas');canvas.width=64;canvas.height=32;
      const ctx=canvas.getContext('2d'),tint='#'+color.toString(16).padStart(6,'0');
      ctx.fillStyle=tint;ctx.globalAlpha=.16;ctx.fillRect(0,0,64,32);ctx.globalAlpha=1;
      for(let x=0;x<64;x+=16){
        for(const sign of [-1,1]){
          ctx.strokeStyle=tint;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+8,16);
          ctx.lineTo(x+3,16+sign*5);ctx.lineTo(x+10,16+sign*9);ctx.lineTo(x+8,16+sign*15);ctx.stroke();
        }
        ctx.fillStyle='white';ctx.fillRect(x+6,14,4,4);
      }
      const texture=new THREE.Texture(canvas);texture.needsUpdate=true;
      texture.magFilter=THREE.NearestFilter;textures.push(texture);
      const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});
      materials.push(material);group.add(new THREE.Mesh(sphere,material));
    }
    shapes[kind]=group;
  }
  return {make(kind,size){const mesh=shapes[kind].clone();mesh.scale.set(size,size,size);return mesh;},
    dispose(){sphere.dispose();lines.dispose();textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());}};
}

// Three silhouettes made from the same scrap set in both render styles.
function hoverWreck(game,position,index){
  const root=new THREE.Object3D(),parts=[];
  const shape=new THREE.CubeGeometry(1,1,1),retro=Hover.retro;
  const metal=new THREE.MeshBasicMaterial({color:retro?0x686563:0x515663});
  root.position.set(position[0],position[1]-85,position[2]);
  root.rotation.y=(index%3)*1.9;
  for(let i=0;i<8;i++){
    const angle=i*2.39+index%3,radius=23*(i%4);
    const shard=new THREE.Mesh(shape,metal);
    shard.position.set(Math.sin(angle)*radius,14+i%3*8,Math.cos(angle)*radius);
    shard.scale.set(33+i%4*10,12+i%2*13,50+i%3*17);
    shard.rotation.set(.2*i,angle,.25*(i%3));root.add(shard);
  }
  const fire=new THREE.MeshBasicMaterial({color:retro?0xffba39:0xff833d,transparent:true});
  const geo=new THREE.OctahedronGeometry(1,retro?0:1);
  for(let i=0;i<9;i++){
    const spark=new THREE.Mesh(geo,fire);root.add(spark);parts.push(spark);
  }
  game.scene.add(root);
  const started=performance.now();let frame;
  function animate(){
    const t=(performance.now()-started)/720;
    fire.opacity=Math.max(0,1-t);
    for(const [i,p] of parts.entries()){
      const a=i*2.4,r=t*(65+13*i);
      p.position.set(Math.sin(a)*r,40+Math.sin(Math.min(1,t)*Math.PI*.75)*(55+9*i),Math.cos(a)*r);
      const size=Math.max(1,(1-t)*(85-5*i));p.scale.set(size,size,size);p.visible=t<1;
    }
    if(t<1)frame=requestAnimationFrame(animate);
  }
  animate();
  return {close(){cancelAnimationFrame(frame);game.scene.remove(root);shape.dispose();geo.dispose();metal.dispose();fire.dispose();}};
}
