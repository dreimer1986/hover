(async()=>{
  'use strict';
  const de=parent.hoverLocale.lang==='de',t=(en,ger)=>de?ger:en;
  document.documentElement.lang=de?'de':'en';
  const modern=new URLSearchParams(location.search).get('mode')==='modern';
  document.body.classList.toggle('modern',modern);
  const status=document.querySelector('#status'),exit=()=>frameElement.closest('dialog').close();
  document.querySelector('#close').onclick=exit;
  document.querySelector('#close').ariaLabel=t('Return to menu','Zurück zum Menü');
  const held=new Set(),movement=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'];
  const touch=new Map();
  function clear(){held.clear();touch.clear();}
  addEventListener('blur',clear);
  document.addEventListener('visibilitychange',clear);
  addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();exit();return;}
    if(movement.includes(e.key)){e.preventDefault();held.add(e.key);}
  });
  addEventListener('keyup',e=>held.delete(e.key));
  for(const button of document.querySelectorAll('[data-key]')){
    const key=button.dataset.key;
    button.ariaLabel=({ArrowUp:t('Forward','Vorwärts'),ArrowDown:t('Reverse','Rückwärts'),
      ArrowLeft:t('Turn left','Links drehen'),ArrowRight:t('Turn right','Rechts drehen')})[key];
    button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);touch.set(e.pointerId,key);};
    button.onlostpointercapture=e=>touch.delete(e.pointerId);
  }
  async function texture(name){
    const image=new Image();image.src=name+'.png';await image.decode();
    const tmp=document.createElement('canvas');tmp.width=256;tmp.height=256;
    const ctx=tmp.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(image,0,0,256,256);
    return new Uint32Array(ctx.getImageData(0,0,256,256).data.buffer);
  }
  status.textContent=t('Loading…','Laden …');
  try{
    const response=await fetch('room.json');if(!response.ok)throw Error(response.status);
    const room=await response.json(),textures={};
    await Promise.all(['CBASE','BACKGRND','FBASE',...new Set(room.portraits.map(p=>p.texture))].map(async name=>{textures[name]=await texture(name);}));
    const [startX,startZ,heading,eye]=room.start;
    let x=startX,z=startZ,angle=heading*Math.PI/256,speed=0,last;
    const segments=room.walls.map(w=>({...w,solid:true}));
    for(const p of room.portraits)segments.push({segment:p.segment,front:p.texture,back:p.texture,bottom:0,top:256});
    for(const s of segments){
      const [ax,az,bx,bz]=s.segment;
      Object.assign(s,{ax,az,dx:bx-ax,dz:bz-az,length:Math.hypot(bx-ax,bz-az)});
    }
    const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
    if(modern){canvas.width=640;canvas.height=360;}
    const mirror=document.querySelector('#mirror').getContext('2d');
    const radar=document.querySelector('#radar').getContext('2d');
    function drawRadar(){
      radar.fillStyle=modern?'#110e24':'#12cacc';radar.fillRect(0,0,100,80);
      radar.strokeStyle=modern?'#74d9ff':'#fff';radar.beginPath();
      const xx=v=>50+(v-7680)*.011,yy=v=>40+(v-7452)*.011;
      for(const s of segments){radar.moveTo(xx(s.ax),yy(s.az));radar.lineTo(xx(s.ax+s.dx),yy(s.az+s.dz));}
      radar.stroke();radar.fillStyle=modern?'#ffbf6a':'#b30000';radar.fillRect(xx(x)-1,yy(z)-1,3,3);
      radar.beginPath();radar.moveTo(xx(x),yy(z));radar.lineTo(xx(x)+5*Math.cos(angle),yy(z)+5*Math.sin(angle));radar.stroke();
    }
    // Distance shading uses the same decoded material at all distances in Retro.
    const lighting={};
    for(const [name,source] of Object.entries(textures)){
      lighting[name]=[source];
      if(!modern)continue;
      for(let level=1;level<16;level++){
        const f=1-level*.035;
        lighting[name].push(source.map(pixel=>pixel>>>24===0?0:0xff000000|
          ((pixel&255)*f+level*.9)|((((pixel>>>8)&255)*f+level*.8)<<8)|((((pixel>>>16)&255)*f+level*1.9)<<16)));
      }
    }
    const lit=(name,dist)=>lighting[name][modern?Math.min(15,Math.floor(Math.abs(dist)/210)):0];
    const frame=ctx.createImageData(canvas.width,canvas.height),pixels=new Uint32Array(frame.data.buffer);
    function free(px,pz){
      return segments.every(s=>{
        if(!s.solid)return true;
        const u=Math.max(0,Math.min(1,((px-s.ax)*s.dx+(pz-s.az)*s.dz)/(s.length*s.length)));
        return Math.hypot(px-s.ax-u*s.dx,pz-s.az-u*s.dz)>48;
      });
    }
    function render(left,top,width,height,direction,mirror){
      const cos=Math.cos(direction),sin=Math.sin(direction),focal=width*.66,mid=height/2;
      for(let row=0;row<height;row++){
        const dy=row+.5-mid,d=focal*(dy>0?eye:eye-512)/dy;
        const plane=lit(dy>0?'FBASE':'CBASE',d);
        for(let col=0;col<width;col++){
          const side=(col+.5-width/2)/focal*(mirror?-1:1);
          const wx=x+d*(cos-side*sin),wz=z+d*(sin+side*cos);
          pixels[(row+top)*canvas.width+left+col]=plane[((Math.floor(wz)&255)<<8)+(Math.floor(wx)&255)];
        }
      }
      for(let col=0;col<width;col++){
        const side=(col+.5-width/2)/focal*(mirror?-1:1),rx=cos-side*sin,rz=sin+side*cos;
        const hits=[];
        for(const s of segments){
          const cross=rx*s.dz-rz*s.dx;
          if(Math.abs(cross)<.00001)continue;
          const ox=s.ax-x,oz=s.az-z,d=(ox*s.dz-oz*s.dx)/cross,u=(ox*rz-oz*rx)/cross;
          if(d>1&&u>=0&&u<=1)hits.push({s,d,u,cross});
        }
        hits.sort((a,b)=>b.d-a.d);
        for(const {s,d,u,cross} of hits){
          const img=lit(cross>0?s.front:s.back,d),first=Math.max(0,Math.ceil(mid-(s.top-eye)*focal/d));
          const end=Math.min(height,Math.ceil(mid-(s.bottom-eye)*focal/d));
          const tx=Math.min(255,Math.floor((cross<0?1-u:u)*s.length)&255);
          for(let row=first;row<end;row++){
            const ty=Math.floor(s.top-eye+(row+.5-mid)*d/focal)&255;
            const pixel=img[ty*256+tx];
            if(pixel>>>24)pixels[(row+top)*canvas.width+left+col]=pixel;
          }
        }
      }
    }
    let previousPose;
    function tick(now){
      const dt=Math.min(.04,(now-(last??now))/1000);last=now;
      const active=new Set([...held,...touch.values()]);
      const any=(...keys)=>Number(keys.some(k=>active.has(k)));
      angle+=dt*2*(any('ArrowRight','PageUp','PageDown')-any('ArrowLeft','Home','End'));
      const thrust=any('ArrowUp','Home','PageUp')-any('ArrowDown','End','PageDown');
      speed+=(thrust*1400-speed)*Math.min(1,dt*4);
      const nx=x+speed*dt*Math.cos(angle),nz=z+speed*dt*Math.sin(angle);
      if(free(nx,z))x=nx;
      if(free(x,nz))z=nz;
      if(previousPose&&Math.abs(x-previousPose.x)+Math.abs(z-previousPose.z)+Math.abs(angle-previousPose.angle)<.00001){
        requestAnimationFrame(tick);return;
      }
      previousPose={x,z,angle};
      render(0,0,canvas.width,canvas.height,angle,false);
      ctx.putImageData(frame,0,0);
      if(!modern){
        render(0,0,174,51,angle+Math.PI,true);
        mirror.putImageData(frame,0,0,0,0,174,51);
      }
      drawRadar();
      requestAnimationFrame(tick);
    }
    status.textContent=t('Arrow keys to drive · Esc to return','Pfeiltasten zum Fahren · Esc zum Zurückkehren');
    requestAnimationFrame(tick);
  }catch(error){status.textContent=t('Could not load the gallery','Galerie konnte nicht geladen werden')+' ('+error.message+')';}
})();
