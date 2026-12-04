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
          if(key==='time')value=Number.isFinite(value)?value.toFixed(2)+' s':t('Unterwegs','Racing');
          if(key==='team')value=value==='RED'?t('Rot','Red'):t('Blau','Blue');
          if(key==='damage')value=Math.round(value||0);
          tr.insertCell().textContent=value??'–';
        }
      }
      return el;
    }
    const result=table(columns[mode],rows);
    result.createCaption().textContent=mode==='race'&&rows.some(r=>r.time==null)?t('Zieleinlauf','Finishers'):t('Rundenergebnis','Round results');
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
  window.HoverResults={show,watch};
})();
