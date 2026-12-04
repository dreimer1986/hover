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
      const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
      const ctx=canvas.getContext('2d');
      ctx.strokeStyle='#'+color.toString(16).padStart(6,'0');
      ctx.fillStyle=ctx.strokeStyle;ctx.globalAlpha=.28;
      ctx.beginPath();ctx.arc(16,16,14,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;ctx.stroke();
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        ctx.beginPath();ctx.moveTo(16,16);
        ctx.lineTo(16+6*Math.cos(a+.4),16+6*Math.sin(a+.4));
        ctx.lineTo(16+13*Math.cos(a),16+13*Math.sin(a));ctx.stroke();
      }
      ctx.fillStyle='white';ctx.fillRect(14,14,4,4);
      const texture=new THREE.Texture(canvas);texture.needsUpdate=true;
      texture.magFilter=THREE.NearestFilter;textures.push(texture);
      const label=new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false});
      materials.push(label);
      const sprite=new THREE.Sprite(label);sprite.scale.set(2,2,1);group.add(sprite);
    }
    shapes[kind]=group;
  }
  return {make(kind,size){const mesh=shapes[kind].clone();mesh.scale.set(size,size,size);return mesh;},
    dispose(){sphere.dispose();lines.dispose();textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());}};
}
