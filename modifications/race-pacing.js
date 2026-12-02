/* Race distance is unwrapped across laps. Only the two legs between the
   last accepted gate and the next gate can contribute to the current sector. */
(function(root){
  function create(corners){
    const n=corners.length;
    const midpoint=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const gates=corners.map((a,i)=>midpoint(a,corners[(i+1)%n]));
    const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    const offsets=[0];
    const sectors=gates.map((a,i)=>{
      const b=corners[(i+1)%n],c=gates[(i+1)%n];
      offsets.push(offsets[i]+length(a,b)+length(b,c));
      return [a,b,c];
    });
    function project(a,b,x,z){
      const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      const distance=Math.max(0,Math.min(len,((x-a[0])*dx+(z-a[1])*dz)/len));
      return {distance,error:Math.hypot(x-a[0]-distance*dx/len,z-a[1]-distance*dz/len)};
    }
    function progress({count,x,z}){
      const i=(count-1)%n,[a,b,c]=sectors[i];
      const first=project(a,b,x,z),second=project(b,c,x,z);
      return Math.floor((count-1)/n)*offsets[n]+offsets[i]+
        (first.error<=second.error?first.distance:length(a,b)+second.distance);
    }
    function factors(racers){
      const started=racers.filter(r=>r.count>0&&!r.finished);
      if(started.length<2)return new Map();
      const standings=started.map(r=>({id:r.id,d:progress(r)})).sort((a,b)=>a.d-b.d);
      const middle=Math.floor(standings.length/2);
      const center=(standings[middle].d+standings[Math.floor((standings.length-1)/2)].d)/2;
      return new Map(standings.map(({id,d})=>{
        const gap=center-d;
        const strength=Math.max(0,Math.min(1,(Math.abs(gap)-offsets[n]*.0125)/(offsets[n]*.075)));
        return [id,1+strength*(gap>0?.08:-.04)];
      }));
    }
    return {factors,progress};
  }
  if(typeof module==='object')module.exports=create;else root.HoverRacePacing=create;
})(globalThis);
