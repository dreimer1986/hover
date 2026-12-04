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
  const materials=[],shapes={};
  const minerals={boost:4,slow:3,wall:4,shield:8,spring:3};
  const icons={};
  for(const [kind,color] of Object.entries(colors)){
    const group=new THREE.Object3D();
    const material=new THREE.MeshBasicMaterial({color});
    materials.push(material);
    if(kind==='pulse'||kind==='plasma'){
      const core=new THREE.Mesh(sphere,material);core.scale.set(.24,.24,.24);group.add(core);
      const shell=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.18,depthWrite:false});
      const arc=new THREE.LineBasicMaterial({color:new THREE.Color(color).lerp(new THREE.Color(0xffffff),.42)});
      materials.push(shell,arc);group.add(new THREE.Mesh(sphere,shell));group.add(new THREE.Line(lines,arc,THREE.LinePieces));
    }else{
      const geometry=new THREE.CylinderGeometry(kind==='boost'?0:.55,1,1.3,minerals[kind]);
      icons[kind]=geometry;group.add(new THREE.Mesh(geometry,material));
      // Mark utility pickups by symbol as well as silhouette and colour.
      const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
      const ctx=canvas.getContext('2d');ctx.fillStyle='#111827';ctx.fillRect(0,0,64,64);ctx.fillStyle='#fff';
      ctx.font='bold 48px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText({boost:'»',slow:'−',wall:'▥',shield:'◇',spring:'↑'}[kind],32,32);
      const texture=new THREE.Texture(canvas);texture.needsUpdate=true;
      const label=new THREE.SpriteMaterial({map:texture});materials.push(label);
      const sprite=new THREE.Sprite(label);sprite.scale.set(1,1,1);sprite.position.y=.95;group.add(sprite);
    }
    shapes[kind]=group;
  }
  return {make(kind,size){const mesh=shapes[kind].clone();mesh.scale.set(size,size,size);return mesh;},
    dispose(){sphere.dispose();lines.dispose();Object.values(icons).forEach(g=>g.dispose());materials.forEach(m=>{m.map?.dispose();m.dispose();});}};
}
