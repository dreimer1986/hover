/* Results only change on a finish, elimination or lobby update. Keep focus
   on the spectator selector when a new pilot crosses the line. */
(function(){
  const t=(de,en)=>hoverLocale.lang==='de'?de:en;
  const labels={rank:'#',name:t('Pilot','Pilot'),time:t('Zeit','Time'),team:'Team',flags:t('Flaggen','Flags'),
    hits:t('Treffer','Hits'),damage:t('Schaden','Damage'),kills:t('Abschüsse','Knockouts'),
    by:t('Ausgeschaltet von','Knocked out by'),points:t('Punkte','Points')};
  function show(container,mode,rows,series){
    const signature=JSON.stringify([mode,rows,series]);
    if(container.dataset.report===signature)return;
    container.dataset.report=signature;
    const columns={race:['rank','name','time'],battle:['rank','name','damage','hits','kills','by'],flags:['name','team','flags']};
    function table(keys,data){
      const el=document.createElement('table'),header=el.createTHead().insertRow();
      for(const key of keys){const th=document.createElement('th');th.textContent=labels[key];header.append(th);}
      const body=el.createTBody();
      for(const row of data){
        const tr=body.insertRow();
        for(const key of keys){
          let value=row[key];
          if(key==='time')value=row.dnf?t('Ausgeschieden','DNF'):row.stopped?t('Rennen beendet','Race ended'):Number.isFinite(value)?value.toFixed(2)+' s':t('Unterwegs','Racing');
          if(key==='team')value=value==='RED'?t('Rot','Red'):t('Blau','Blue');
          if(key==='damage')value=Math.round(value||0);
          tr.insertCell().textContent=value??'–';
        }
      }
      return el;
    }
    const result=table(columns[mode],rows);
    result.createCaption().textContent=mode==='race'&&rows.some(r=>r.time==null&&!r.dnf&&!r.stopped)?t('Zieleinlauf','Finishers'):t('Rundenergebnis','Round results');
    container.replaceChildren(result);
    if(series){
      const title=document.createElement('strong');
      title.textContent=t('Rennserie','Race series')+' · '+series.leg+'/'+series.total;
      container.append(title,table(['rank','name','points'],series.rows));
    }
  }
  function watch(game,parent){
    const label=document.createElement('label'),select=document.createElement('select');
    label.textContent=t('Zuschauen ','Spectate ');label.append(select);label.hidden=true;parent.append(label);
    let list=[],signature='';
    const choose=()=>{game.spectatorCraft=list.find(p=>p.id===select.value)?.craft||null;};
    select.onchange=choose;
    return pilots=>{
      list=pilots;
      const key=JSON.stringify(list.map(p=>[p.id,p.name]));
      if(key!==signature){
        const previous=select.value;
        select.replaceChildren(...list.map(p=>new Option(p.name,p.id)));
        if(list.some(p=>p.id===previous))select.value=previous;
        label.hidden=!list.length;signature=key;
      }
      choose();
    };
  }
  function arenaName(id){
    return ({44:t('Stadt','City'),46:t('Kanalisation','Sewer'),47:t('Burg','Castle'),48:'Neon Causeway',
      49:'Switchback Circuit',50:'Skyline Viaduct',51:'Neon Battle Arena',52:t('Stadt','City'),
      53:t('Kanalisation','Sewer'),54:t('Burg','Castle'),55:'Neon Causeway',62:t('Stadt · Stadtrennen','City Run'),63:t('Kanalisation · Kanalsprint','Sewer Sprint'),64:t('Burg · Burgrundkurs','Castle Circuit'),65:t('Neon Causeway · Neonviertel','Neon District'),59:'Skyline Gardens',60:t('Gezeitenkraftwerk','Tidal Power Station'),61:t('Rangierbahnhof','Freight Yard')})[id]||t('Eigene Karte','Custom map');
  }
  function ceremony(container,levels){
    if(!levels?.length)return;
    const signature=JSON.stringify(levels);
    const room=window.HoverMultiplayer?.room;
    const deviceKey=room?[room.code,room.round,container.id].join('|'):container.id+'|'+signature;
    if(window.HoverSeat&&parent.hasPodium?.(deviceKey))return;
    if(container.querySelector('.hover-ceremony')?.dataset.levels===signature)return;
    container.querySelector('.hover-ceremony')?.remove();
    const card=document.createElement('section'),title=document.createElement('h3'),stage=document.createElement('div');
    const retro=levels.at(-1).retro??Hover.retro;
    card.className='hover-ceremony'+(retro?' podium-retro':'');card.dataset.levels=signature;stage.className='hover-podium';
    title.textContent=t('Endstand','Final standings');card.append(title,stage);
    const totals=new Map();
    for(const level of levels)for(const pilot of level.pilots){
      const entry=totals.get(pilot.id)||{...pilot,points:0};
      entry.points+=pilot.points;entry.ship=pilot.ship;entry.name=pilot.name;totals.set(pilot.id,entry);
    }
    const ordered=[...totals.values()].sort((a,b)=>b.points-a.points);
    for(const place of [2,1,3]){
      const pilot=ordered[place-1],step=document.createElement('div'),label=document.createElement('strong'),plinth=document.createElement('b');
      step.className='place-'+place;
      if(pilot){
        label.textContent=pilot.name+' · '+pilot.points;
        const ship=document.createElement('img');ship.alt='';step.append(label,ship);
        HoverEnhanced.shipPortrait(pilot.ship||'Easy',retro).then(url=>{if(url)ship.src=url;}).catch(()=>{});
      }else{
        const vase=document.createElement('span');vase.className='podium-vase';vase.textContent=place===3?(retro?'✿':'💐'):'';vase.setAttribute('aria-label',t('Unbesetzt','Unoccupied'));step.append(vase);
      }
      plinth.textContent=pilot?String(1+ordered.filter(p=>p.points>pilot.points).length):'–';step.append(plinth);stage.append(step);
    }
    const table=document.createElement('table'),header=table.createTHead().insertRow();
    for(const value of [t('Karte','Map'),t('Teilnehmer','Entrants'),t('Punkte','Points')]){const th=document.createElement('th');th.textContent=value;header.append(th);}
    const body=table.createTBody();
    for(const level of levels)for(const [i,p] of level.pilots.entries()){
      const tr=body.insertRow();if(!i){const cell=tr.insertCell();cell.textContent=level.name||arenaName(level.maze);cell.rowSpan=level.pilots.length;}
      tr.insertCell().textContent=p.name;tr.insertCell().textContent=String(p.points);
    }
    if(levels.length>1){
      const footer=table.createTFoot();
      ordered.forEach((p,i)=>{
        const tr=footer.insertRow();if(!i){const cell=tr.insertCell();cell.textContent=t('Gesamt','Total');cell.rowSpan=ordered.length;}
        tr.insertCell().textContent=p.name;tr.insertCell().textContent=String(p.points);
      });
    }
    card.append(table);
    if(window.HoverSeat&&parent.devicePodium){
      parent.devicePodium(card,deviceKey);
    }else container.append(card);
  }
  function profileKey(profile){
    if(!profile?.modelName)return 'Easy';
    return Object.keys(Hover.Profiles).find(k=>Hover.Profiles[k]?.modelName===profile?.modelName)||'Easy';
  }
  function flagsLevel(view){
    const game=view.game,flags=game.world.flags;
    const pilots=[{name:t('Du','You'),craft:game.craft},...game.world.drones.map((d,i)=>({name:'Bot '+(i+1),craft:d.craft}))];
    return {maze:view.options.mazeId,name:view.options.customMapName,pilots:['red','blue'].map(team=>({
      id:team,name:[team==='red'?t('Team Rot','Red team'):t('Team Blau','Blue team'),...pilots.filter(p=>p.craft.team===team).map(p=>p.name)].join(' · '),
      points:flags.filter(f=>f.team!==team&&f.captured).length,
      ship:profileKey(team===game.craft.team?game.craftProfile:game.world.drones[0]?.craft.profile)
    })).sort((a,b)=>b.points-a.points)};
  }
  function flagFinal(view,levels,retry){
    const dialog=document.createElement('dialog');dialog.className='flag-ceremony';view.el.querySelector('#gameContainer').append(dialog);ceremony(dialog,levels);
    if(retry){const again=document.createElement('button');again.textContent=t('Erneut versuchen','Retry');again.onclick=retry;dialog.append(again);}
    const back=document.createElement('button');back.textContent=t('Hauptmenü','Home');back.onclick=()=>HoverEnhanced.showHome();
    dialog.append(back);dialog.show();back.focus();dialog.oncancel=e=>{e.preventDefault();back.click();};
  }
  window.HoverResults={show,watch,ceremony,flagsLevel,flagFinal,profileKey,arenaName};
})();
