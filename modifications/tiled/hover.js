// Tiled extension for the Hover enhanced edition. One Tiled pixel = 16 game units.
(function () {
    const scale = 16;
    const groups = ['Floors','Walls','Spawns','Flags','Pods','Beacons','Route'];

    function readImage(path, base) {
        const name = FileInfo.isAbsolutePath(path) ? path : FileInfo.joinPaths(base,path);
        if (!/\.(png|jpe?g)$/i.test(name)) throw Error('Expected PNG/JPEG: '+name);
        const file = new BinaryFile(name, BinaryFile.ReadOnly);
        try {
            if(file.size > 6*1024*1024) throw Error('Texture exceeds 6 MiB: '+name);
            return 'data:image/'+(/\.png$/i.test(name)?'png':'jpeg')+';base64,'+Base64.encode(file.readAll());
        } finally { file.close(); }
    }

    function read(path) {
        const file=new TextFile(path,TextFile.ReadOnly);
        let raw;
        try {raw=JSON.parse(file.readAll());} finally {file.close();}
        if(raw.format!=='hover-map'||raw.version!==1)throw Error('Expected hover-map v1');
        const map=new TileMap();
        map.setTileSize(16,16);
        const points=raw.maze.Floors.reduce((all,f)=>all.concat(f.Points),[]);
        map.setSize(Math.max(1,Math.ceil(Math.max.apply(null,points.map(p=>p.X))/256)),Math.max(1,Math.ceil(Math.max.apply(null,points.map(p=>p.Z))/256)));
        map.infinite=true;
        for(const key of ['name','author','description'])map.setProperty(key,raw[key]||'');
        // Keep round trips self-contained, including after saving a working .tmj.
        map.setProperty('embeddedTextures',JSON.stringify({assets:raw.assets,retroAssets:raw.retroAssets||{}}));
        for(const group of groups){
            const layer=new ObjectGroup(group);map.addLayer(layer);
            const rows=group==='Route'?raw.route||[]:raw.maze[group]||[];
            rows.forEach((row,index)=>{
                const floor=group==='Floors',wall=group==='Walls';
                const vertices=floor?row.Points.slice(0,-1):wall?[row.A,row.B]:[row];
                const p=vertices[0],obj=new MapObject();
                obj.x=p.X/scale;obj.y=p.Z/scale;
                obj.setProperty('elevation',p.Y);
                if(floor||wall){
                    obj.shape=floor?MapObject.Polygon:MapObject.Polyline;
                    obj.polygon=vertices.map(v=>({x:(v.X-p.X)/scale,y:(v.Z-p.Z)/scale}));
                    if(row.Texture)obj.setProperty('material',row.Texture);
                }else obj.shape=MapObject.Point;
                if(wall){obj.setProperty('top',row.B.Y);obj.setProperty('step',!!row.Step);}
                if(row.Team)obj.setProperty('team',row.Team);
                if(group==='Route'){obj.setProperty('order',index+1);obj.setProperty('halfWidth',row.width||768);}
                layer.addObject(obj);
            });
        }
        return map;
    }

    function write(map,path){
        try {
            const banks=JSON.parse(map.property('embeddedTextures')||'{"assets":{},"retroAssets":{}}');
            for(const [key,value] of Object.entries(map.properties())){
                const match=/^(modern|retro)\.(wall|floor|sky|mat_[a-z0-9]{1,24})$/.exec(key);
                if(match&&value){
                    const base=FileInfo.path(map.fileName||path);
                    const source=typeof value==='string'?value:value.localFile;
                    banks[match[1]==='modern'?'assets':'retroAssets'][match[2]]=readImage(source,base);
                }
            }
            for(const key of ['wall','floor','sky'])if(!banks.assets[key])throw Error('Set map property modern.'+key+' to an image path');
            const out={format:'hover-map',version:1,name:map.property('name')||FileInfo.baseName(path),author:map.property('author')||'Unknown',description:map.property('description')||'',assets:banks.assets,maze:{}};
            if(Object.keys(banks.retroAssets).length)out.retroAssets=banks.retroAssets;
            for(const group of groups){
                const layers=map.layers.filter(layer=>layer.name===group);
                const objects=layers.reduce((all,l)=>all.concat(l.objects||[]),[]);
                if(group==='Route')objects.sort((a,b)=>(a.property('order')||a.id)-(b.property('order')||b.id));
                const rows=[];
                for(const obj of objects){
                    const prop=(key,fallback)=>obj.property(key)===undefined?fallback:obj.property(key);
                    const elevation=Number(prop('elevation',['Spawns','Pods'].includes(group)?96:group==='Flags'?1:0));
                    const angle=obj.rotation*Math.PI/180;
                    const point=(x,y)=>({X:(obj.x+x*Math.cos(angle)-y*Math.sin(angle))*scale,Y:elevation,Z:(obj.y+x*Math.sin(angle)+y*Math.cos(angle))*scale});
                    const material=prop('material','');
                    if(material.startsWith('mat_')&&!banks.assets[material])throw Error('Missing modern.'+material);
                    if(group==='Floors'||group==='Walls'){
                        let local=obj.polygon;
                        if(group==='Floors'&&obj.shape===MapObject.Rectangle)local=[{x:0,y:0},{x:obj.width,y:0},{x:obj.width,y:obj.height},{x:0,y:obj.height}];
                        if(!local||local.length<(group==='Walls'?2:3))throw Error('Invalid shape on '+group);
                        const vertices=local.map(p=>point(p.x,p.y)),surface=material?{Texture:material}:{};
                        if(group==='Floors')rows.push(Object.assign({Points:vertices.concat([vertices[0]])},surface));
                        else for(let j=1;j<vertices.length;j++)rows.push(Object.assign({A:vertices[j-1],B:Object.assign({},vertices[j],{Y:Number(prop('top',elevation+768))}),Step:prop('step',false)},surface));
                    }else{
                        const p=point(0,0);
                        if(group==='Spawns'||group==='Flags')p.Team=String(prop('team','BLUE')).toUpperCase();
                        if(group==='Route')p.width=Number(prop('halfWidth',768));
                        rows.push(p);
                    }
                }
                if(group==='Route'){if(rows.length)out.route=rows;}else out.maze[group]=rows;
            }
            const m=out.maze;
            if(m.Walls.length<4||!m.Floors.length||m.Beacons.length<8)
                throw Error('Use the Walls, Floors and Beacons object layers: at least four walls, one floor and eight beacons.');
            for(const team of ['RED','BLUE']){
                if(m.Flags.filter(p=>p.Team===team).length<6||m.Spawns.filter(p=>p.Team===team).length<(team==='RED'?1:6))
                    throw Error('Add six flags per team, one red spawn and six blue spawns.');
            }
            if(out.route&&out.route.length<3)throw Error('Use at least three ordered points for the racing line.');
            const text=JSON.stringify(out);
            if(text.length>16*1024*1024)throw Error('Map exceeds 16 MiB');
            const file=new TextFile(path,TextFile.WriteOnly);file.write(text);file.commit();
        }catch(error){return String(error);}
    }
    tiled.registerMapFormat('hover-map',{name:'Hover! Map',extension:'hovermap.json',read,write});
})();
