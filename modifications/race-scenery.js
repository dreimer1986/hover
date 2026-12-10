/* Trackside scenery for the two built-in circuits, batched by material. */
function HoverRaceScenery(game,layout,corners,retro){
  const paint=new THREE.Geometry(),roof=new THREE.Geometry();
  const v=(x,y,z)=>new THREE.Vector3(x,y,z);
  function face(points,color,geometry=paint,uv=null){
    const base=geometry.vertices.length;
    geometry.vertices.push(...points);
    for(let i=1;i<points.length-1;i++){
      geometry.faces.push(new THREE.Face3(base,base+i,base+i+1,undefined,new THREE.Color(color)));
      if(uv)geometry.faceVertexUvs[0].push([uv[0],uv[i],uv[i+1]]);
    }
  }
  // The concrete sill is a visual opening only. The spatial index and craft
  // collisions both reference these wall vectors, including on the raised deck.
  const key=(x,z,u,w)=>[x,z,u,w].join(',');
  const fences=new Set();
  for(const {A:a,B:b} of game.world.map.Walls){
    fences.add(key(a.X,a.Z,b.X,b.Z));fences.add(key(b.X,b.Z,a.X,a.Z));
  }
  for(const [a,b] of game.world.collisionWalls)if(fences.has(key(a.x,a.z,b.x,b.z)))b.y=8192;

  for(const ceiling of layout.tunnels){
    const points=ceiling.map(p=>v(p.X,p.Y,p.Z));
    face(points,retro?0xb5af98:0x9ca9af,roof,points.map(p=>new THREE.Vector2(p.x/512,p.z/512)));
    if(layout.tidal){
      // Turbine housings and vanes hang above the driving clearance.
      const [a,b,c,d]=points,across=b.clone().sub(a).normalize(),along=d.clone().sub(a).normalize();
      for(const f of [.22,.5,.78]){
        const left=a.clone().lerp(d,f),right=b.clone().lerp(c,f),hub=left.lerp(right,.5);
        hub.y-=44;
        const tip=(angle,r)=>v(hub.x+r*(across.x*Math.cos(angle)+along.x*Math.sin(angle)),hub.y,
          hub.z+r*(across.z*Math.cos(angle)+along.z*Math.sin(angle)));
        for(let j=0;j<12;j++){
          const a=j*Math.PI/6,b=(j+1)*Math.PI/6;
          face([tip(a,450),tip(b,450),tip(b,512),tip(a,512)],0x515e69);
          if(j%2===0)face([hub,tip(a,422),tip(b,370)],retro?0xe1b566:0xec9956);
        }
      }
    }
  }
  function clearOfTrack(p,radius){
    return corners.every((a,i)=>{
      const b=corners[(i+1)%corners.length],dx=b.X-a.X,dz=b.Z-a.Z;
      const k=Math.max(0,Math.min(1,((p.x-a.X)*dx+(p.z-a.Z)*dz)/(dx*dx+dz*dz)));
      return Math.hypot(p.x-a.X-k*dx,p.z-a.Z-k*dz)>1600+radius;
    });
  }
  layout.windows.forEach(({start:a,end:b,side,height},bay)=>{
    const length=Math.hypot(b.X-a.X,b.Z-a.Z),dx=(b.X-a.X)/length,dz=(b.Z-a.Z)/length;
    const at=(s,out,y)=>v(a.X+dx*s+side*dz*out,y,a.Z+dz*s-side*dx*out);
    const panel=(s0,s1,out,y0,y1,color)=>face([at(s0,out,y0),at(s1,out,y0),at(s1,out,y1),at(s0,out,y1)],color);
    const ground=retro?0x567c3c:0x202c40;
    face([at(0,0,-12),at(length,0,-12),at(length,6200,-12),at(0,6200,-12)],ground);
    for(const y of [118,225])panel(0,length,0,height+y,height+y+14,retro?0xa9aea0:0x54b8bf);
    const spans=Math.ceil(length/440);
    for(let i=0;i<=spans;i++){
      const s=length*i/spans;panel(s-11,s+11,-2,height+48,height+251,retro?0x646454:0x75889a);
    }
    if(retro){
      for(let s=450;s<length;s+=1280){
        const ridge=at(s+250,4020,360+160*Math.sin(s*.01));
        face([at(s-820,2900,-12),at(s+850,2900,-12),ridge],0x526f37);
        face([at(s+850,2900,-12),at(s+800,5300,-12),ridge],0x3e613b);
      }
    }
    function box(s,out,w,d,base,h,color){
      const f=out-d/2,r=out+d/2,l=s-w/2,u=s+w/2;
      panel(l,u,f,base,base+h,color);
      const shade=new THREE.Color(color).multiplyScalar(.73).getHex();
      for(const x of [l,u])face([at(x,f,base),at(x,r,base),at(x,r,base+h),at(x,f,base+h)],shade);
      panel(l,u,r,base,base+h,shade);
      face([at(l,f,base+h),at(u,f,base+h),at(u,r,base+h),at(l,r,base+h)],color);
    }
    let seed=3391+bay*71;
    if(layout.tidal){
      // Reservoir ripples and spillway machinery seen from the elevated crest.
      face([at(0,0,4),at(length,0,4),at(length,6200,4),at(0,6200,4)],retro?0x327b91:0x256579);
      for(let s=240;s<length-220;s+=920){
        for(let z=340;z<5200;z+=740)
          face([at(s,z,9),at(s+340,z,9),at(s+275,z+26,9),at(s+52,z+24,9)],0x76adad);
        if(!clearOfTrack(at(s,2100,0),530))continue;
        box(s,2100,620,740,0,880,0x737e83);
        const hub=at(s,1715,960);
        for(let blade=0;blade<5;blade++){
          const angle=blade*Math.PI*2/5;
          face([hub,at(s+390*Math.cos(angle),1714,960+390*Math.sin(angle)),
            at(s+320*Math.cos(angle+.48),1714,960+320*Math.sin(angle+.48))],retro?0xe4c579:0xd9a359);
        }
      }
      return;
    }
    function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    for(const row of [0,1]){
      const spacing=retro?780:1150;
      for(let s=spacing*.35+row*220;s<length;s+=spacing){
        const out=700+row*1550+random()*580;
        if(!clearOfTrack(at(s,out,0),retro?240:530))continue;
        if(retro){
          const h=350+random()*510+row*160;
          box(s,out,64,64,0,h*.45,0x765d38);
          for(const tier of [0,1]){
            const radius=h*(tier?.24:.34),base=h*(tier?.56:.26);
            const peak=at(s,out,h*(tier?1.12:.88));
            for(let j=0;j<6;j++){
              const end=k=>at(s+radius*Math.cos(k*Math.PI/3),out+radius*Math.sin(k*Math.PI/3),base);
              face([end(j),end(j+1),peak],[0x427b44,0x50894b,0x3e713a,0x346139,0x436d3f,0x598750][j]);
            }
          }
        }else{
          const width=460+random()*490,depth=420+random()*280,h=780+random()*2100+row*800;
          box(s,out,width,depth,0,h,[0x26374d,0x34445b,0x372f49][Math.floor(random()*3)]);
          box(s+width*.09,out,width*.58,depth*.62,h,200+random()*380,0x48576a);
          const front=out-depth/2-3,neon=[0x52d3df,0xe372aa,0xf3bd75][Math.floor(random()*3)];
          for(let y=120;y<h-50;y+=136){
            for(let x=-width*.38;x<width*.34;x+=125)if(random()>.25)panel(s+x,s+x+67,front,y,y+36,neon);
          }
          panel(s-width*.45,s+width*.45,front,h-62,h-40,neon);
        }
      }
    }
  });
  const meshes=[];
  for(const [geometry,map] of [[paint,null],[roof,Hover.Editor.schemeLoader.getTexture('CBASE_01')]]){
    const material=new THREE.MeshBasicMaterial({map,vertexColors:THREE.FaceColors,side:THREE.DoubleSide});
    const mesh=new THREE.Mesh(geometry,material);mesh.name='Race scenery';game.scene.add(mesh);meshes.push(mesh);
  }
  let active=true,sky=null;
  if(!retro&&game.bg){
    const backdrop=game.bg;
    sky=THREE.ImageUtils.loadTexture('maps/assets/city-panorama.png',undefined,()=>{
      if(!active)return;
      sky.generateMipmaps=false;sky.minFilter=THREE.LinearFilter;
      backdrop.material.map=sky;backdrop.material.needsUpdate=true;
      backdrop.scale.y=2.4;
      backdrop.rotation.z=0;
    });
  }
  return ()=>{active=false;sky?.dispose();for(const mesh of meshes){game.scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();}};
}
