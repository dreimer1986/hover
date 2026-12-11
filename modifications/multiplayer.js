/* Extended edition multiplayer protocol v4. Archived clients remain unchanged. */
(function () {
  'use strict';
  const de=hoverLocale.lang==='de', t=(a,b)=>de?a:b;
  // The archived multiplayer spawn path assumes the modern HUD hook.
  // Retro shares the network engine but has no team-change hook of its own.
  Hover.RetroHud.prototype.onTeamUpdate=function(){
    const hud=this.world.game.getElementById('hud');
    hud.classList.toggle('team-red',this.craft.team==='red');
    hud.classList.toggle('team-blue',this.craft.team==='blue');
  };
  const panel=document.createElement('section');panel.id='mp-panel';panel.hidden=true;
  panel.innerHTML=`<h2>Multiplayer</h2>
    <div id="mp-connect">
      <label>${t('Server-Adresse','Server address')}<input id="mp-server" type="url" spellcheck="false" placeholder="https://hover.dreimer.de"></label>
      <div class="modern-options"><label>${t('Dein Name','Your name')}<input id="mp-name" maxlength="24" autocomplete="nickname" value="Player"></label>
      <label>${t('Spieler maximal','Player limit')}<select id="mp-size"><option>2</option><option>4</option><option>6</option><option>8</option></select></label></div>
      <label>${t('Lobbyname','Lobby name')}<input id="mp-lobby-name" maxlength="40" value="Hover Lobby"></label>
      <label class="mp-checkbox"><input id="mp-public" type="checkbox">${t('Öffentlich in der Lobbyliste anzeigen','Show publicly in the lobby list')}</label>
      <label class="mp-checkbox"><input id="mp-mode-voting" type="checkbox">${t('Nach Spielende über den nächsten Modus abstimmen','Vote on the next mode after a game')}</label>
      <button id="mp-list" type="button">${t('Öffentliche Lobbys suchen','Find public lobbies')}</button><ul id="mp-directory"></ul>
      <button id="mp-create" type="button">${t('Lobby erstellen','Create lobby')}</button>
      <div class="mp-join"><input id="mp-code" maxlength="6" aria-label="${t('Raumcode','Room code')}" placeholder="ABC123" spellcheck="false"><button id="mp-join" type="button">${t('Beitreten','Join')}</button></div>
    </div>
    <div id="mp-lobby" hidden><p id="mp-room"></p><ul id="mp-players"></ul>
      <fieldset id="mp-discipline"><legend>${t('Spielmodus','Game mode')}</legend>
        <button type="button" value="flags">${t('Flaggenjagd','Flag hunt')}</button>
        <button type="button" value="race">${t('Rennen','Race')}</button>
      <button type="button" value="battle">Battle</button></fieldset>
      <div class="modern-options"><label>Team<select id="mp-team"><option value="RED">${t('Rot','Red')}</option><option value="BLUE">${t('Blau','Blue')}</option></select></label>
      <label>Arena<select id="mp-arena"><option value="44">1 · ${t('Stadt','City')}</option><option value="46">2 · ${t('Kanalisation','Sewer')}</option><option value="47">3 · ${t('Burg','Castle')}</option><option value="48">4 · Neon Causeway</option><option value="49">⏱ Switchback Circuit · ${t('Flach','Flat')}</option><option value="50">⏱ Skyline Viaduct · ${t('Treppe','Stairs')}</option></select></label>
      <label>${t('Grafik','Graphics')}<select id="mp-mode"><option value="modern">Modern</option><option value="retro">Retro</option></select></label>
      <label><span id="mp-count-label"></span><select id="mp-flags"><option>3</option><option selected>4</option><option>5</option><option>6</option></select></label></div>
      <label>${t('Fahrwerte der Originalschiffe','Original craft handling')}<select id="mp-driving"><option value="web">Web 2013</option><option value="1995">Windows 1995</option></select></label>
      <p id="mp-settings-owner"  role="note"></p><div id="mp-bots" class="modern-options"><label>${t('Bots · Rot','Bots · Red')}<select id="mp-bots-red">${[0,1,2,3,4].map(n=>`<option>${n}</option>`).join('')}</select></label><label>${t('Bots · Blau','Bots · Blue')}<select id="mp-bots-blue">${[0,1,2,3,4].map(n=>`<option>${n}</option>`).join('')}</select></label><label>${t('KI-Stärke','AI difficulty')}<select id="mp-ai"><option value="easy">${t('Leicht','Easy')}</option><option value="normal" selected>Normal</option><option value="hard">${t('Schwer','Hard')}</option></select></label><button id="mp-bots-apply">${t('Bots / KI übernehmen','Apply bots / AI')}</button></div><p id="mp-bots-help">${t('Bots belegen freie Spielerplätze (höchstens vier je Team) und sind automatisch bereit. Der Gastgeber muss die Partie im Browser geöffnet lassen.','Bots occupy free player slots (at most four per team) and are ready automatically. The host must keep the match open in the browser.')}</p><label>Hovercraft<select id="mp-craft"></select></label>
      <div id="mp-host-settings"><label>${t('Lobbyname','Lobby name')}<input id="mp-edit-name" maxlength="40"></label><label class="mp-checkbox"><input id="mp-edit-public" type="checkbox">${t('Öffentlich','Public')}</label><button id="mp-update-name" type="button">${t('Lobbydaten speichern','Save lobby settings')}</button><button id="mp-share" type="button">${t('Eigene Schiffe teilen / aktualisieren','Share / refresh custom crafts')}</button></div>
      <label>${t('Einladungslink','Invitation link')}<input id="mp-invite" readonly></label>
      <button id="mp-begin" type="button">${t('Runde starten','Start round')}</button>
      <button id="mp-finish" type="button">${t('Lobby beenden · Punkte','End lobby · Scores')}</button>
      <button id="mp-leave" type="button">${t('Lobby verlassen','Leave lobby')}</button>
    </div>
    <section id="mp-scores" hidden><h3>${t('Endergebnis','Final scores')}</h3><p id="mp-team-scores"></p><table><thead><tr><th>${t('Spieler','Player')}</th><th>${t('Flaggenpunkte','Flag points')}</th><th>${t('Siege','Wins')}</th></tr></thead><tbody></tbody></table></section>
    <p id="mp-status" role="status" aria-live="polite"></p>`;
  const $=id=>panel.querySelector('#'+id)||document.getElementById(id)||HoverEnhanced.controls.get(id);
  $('modern-launcher').querySelector('.modern-card').appendChild(panel);
  const comfort=document.createElement('div');comfort.id='mp-comfort';comfort.innerHTML=`<button id="mp-ready">${t('Bereit','Ready')}</button><label>${t('Kartenabstimmung','Map vote')}<select id="mp-vote"><option value="44">1 · ${t('Stadt','City')}</option><option value="46">2 · ${t('Kanalisation','Sewer')}</option><option value="47">3 · ${t('Burg','Castle')}</option><option value="48">4 · Neon Causeway</option><option value="49">⏱ Switchback Circuit · ${t('Flach','Flat')}</option><option value="50">⏱ Skyline Viaduct · ${t('Treppe','Stairs')}</option></select></label><button id="mp-vote-send">${t('Abstimmen','Vote')}</button><label>${t('Kartenrotation (Gastgeber)','Map rotation (host)')}<select id="mp-rotation"><option value="">${t('Aus','Off')}</option><option value="44,46,47,48">1 → 2 → 3 → 4</option><option value="48,47,46,44">4 → 3 → 2 → 1</option></select></label><p id="mp-vote-status"></p>`;
  $('mp-discipline').after(comfort);
  const battleArenas=['Neon Battle Arena',t('Stadt','City'),t('Kanalisation','Sewer'),t('Burg','Castle'),'Neon Causeway'];
  for(const id of ['mp-arena','mp-vote']){battleArenas.forEach((name,i)=>$(id).add(new Option('Battle · '+name,51+i)));$(id).add(new Option('Battle · Skyline Gardens',59));$(id).add(new Option(t('Battle · Rangierbahnhof','Battle · Freight Yard'),61));$(id).add(new Option(t('⏱ Gezeitenkraftwerk','⏱ Tidal Power Station'),60));};
  const items=document.createElement('label');items.className='mp-checkbox';
  items.innerHTML='<input id="mp-items" type="checkbox">'+t('Items und Waffen','Items and weapons');$('mp-mode').parentNode.after(items);
  const lastPulse=document.createElement('label');lastPulse.className='mp-checkbox';
  lastPulse.innerHTML='<input type="checkbox" id="mp-last-pulse" checked> '+t('Letzter Puls ab drei Piloten','Last pulse with three or more pilots');
  items.after(lastPulse);
  const botCount=document.createElement('label');botCount.textContent=t('KI-Gegner','AI opponents');
  const total=document.createElement('select');total.id='mp-opponents';for(let i=0;i<8;i++)total.add(new Option(i,i));botCount.append(total);$('mp-bots').prepend(botCount);
  const arenaPreview=document.createElement('img');arenaPreview.className='mp-arena-preview';
  arenaPreview.alt=t('Vorschau der Battle-Arena','Battle arena preview');arenaPreview.hidden=true;
  $('mp-arena').parentElement.after(arenaPreview);
  const roundReport=document.createElement('section');roundReport.className='round-report';roundReport.id='mp-round-report';
  $('mp-room').after(roundReport);
  $('mp-rotation').add(new Option(t('Rennserie · Switchback → Skyline','Race series · Switchback → Skyline'),'49,50'));
  $('mp-rotation').add(new Option('Horizon Cup','49,50,60'));
  for(const id of ['mp-arena','mp-vote']){
    for(const maze of [62,63,64,65])$(id).add(new Option('⏱ '+HoverResults.arenaName(maze),maze));
  }
  $('mp-rotation').add(new Option('Original Cup','62,63,64,65'));
  let pendingMap=null,sessionMap=null;
  let flagArena=44,raceArena=50,battleArena=51;
  const isBattle=id=>(id>=51&&id<=55)||id===58||id===59||id===61;
  const discipline=id=>isRace(id)?'race':isBattle(id)?'battle':'flags';
  function isRace(id){return id===49||id===50||id===60||(id>=62&&id<=65)||id===57;}
  const chat=document.createElement('div');chat.id='mp-quick';chat.hidden=true;chat.innerHTML=`<span id="mp-ping"></span><select id="mp-message" aria-label="${t('Schnellnachricht','Quick message')}"></select><button id="mp-send">${t('Senden','Send')}</button><span id="mp-chat-log" role="status"></span>`;document.getElementById('modern-toolbar').append(chat);
  const messages={hello:t('Hallo!','Hello!'),ready:t('Bereit!','Ready!'),help:t('Brauche Hilfe!','Need help!'),defend:t('Verteidigen!','Defend!'),attack:t('Angreifen!','Attack!'),thanks:t('Danke!','Thanks!'),gg:t('Gutes Spiel!','Good game!')};
  for(const [value,text]of Object.entries(messages)){const o=document.createElement('option');o.value=value;o.textContent=text;$('mp-message').append(o);}
  const params=new URLSearchParams(location.search);
  const local=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const defaultServer=location.hostname.endsWith('github.io')?'https://hover.dreimer.de':location.origin;
  $('mp-server').value=params.get('server')||localStorage.getItem('hover-mp-server')||defaultServer;
  $('mp-name').value=localStorage.getItem('hover-mp-name')||'Player';
  if(params.has('room')){$('mp-code').value=params.get('room').slice(0,6).toUpperCase();panel.hidden=false;}
  let socket=null,sequence=0,game=null,room=null,playerId=null,intentional=false,busy=false,launchGeneration=0;
  let resumeToken=null,reconnecting=false;
  const downloads=new Map();
  const pending=new Map(),status=text=>{$('mp-status').textContent=text;};
  function endpoint(){
    const url=new URL($('mp-server').value);
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error(t('HTTPS-Serveradresse erforderlich.','An HTTPS server address is required.'));
    const loopback=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname);
    if(url.protocol!=='https:'&&!(local&&loopback&&location.protocol==='http:'))throw Error(t('Bitte den HTTPS-Endpunkt des Reverse Proxys verwenden.','Please use the HTTPS endpoint of the reverse proxy.'));
    url.pathname='/ws';url.search='?handling=1995-v2';url.hash='';url.protocol=url.protocol==='https:'?'wss:':'ws:';return url;
  }
  async function connect(){
    if(socket?.readyState===WebSocket.OPEN&&socket.url===endpoint().href)return;
    if(socket){intentional=true;socket.close();socket=null;}
    intentional=false;const ws=socket=new WebSocket(endpoint());
    ws.onmessage=event=>{
      const message=JSON.parse(event.data);
      if(Object.hasOwn(message,'id')){const request=pending.get(message.id);if(request){clearTimeout(request.timer);pending.delete(message.id);message.error?request.reject(Error(message.error)):request.resolve(message.result);}}
      else dispatch(message.event,message.args||[]).catch(error=>abort(error.message));
    };
    ws.onclose=()=>{
      if(socket!==ws)return;socket=null;
      for(const request of pending.values()){clearTimeout(request.timer);request.reject(Error(t('Verbindung getrennt.','Disconnected.')));}pending.clear();
      if(!intentional&&room&&!reconnecting)reconnect();
    };
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{ws.close();reject(Error(t('Server nicht erreichbar.','Server unavailable.')));},10000);
      ws.onopen=()=>{clearTimeout(timer);resolve();};ws.onerror=()=>{clearTimeout(timer);reject(Error(t('Verbindung fehlgeschlagen. HTTPS-Adresse prüfen.','Connection failed. Check the HTTPS address.')));};
    });
    localStorage.setItem('hover-mp-server',$('mp-server').value);
  }
  async function reconnect(){
    reconnecting=true;const deadline=Date.now()+28000;if(game)game.connected=false;
    status(t('Verbindung unterbrochen. Wiederverbinden …','Connection interrupted. Reconnecting …'));
    while(!intentional&&room&&Date.now()<deadline){
      try{await connect();const restored=await rpc('resume',resumeToken);playerId=restored.id;room=restored.room;
        if(game&&room.phase==='playing'){
          for(const f of restored.flags){const local=game.world.flags.find(x=>x.networkLocation&&Math.hypot(x.networkLocation.X-f.X,x.networkLocation.Z-f.Z)<10);if(local&&local.captured!==f.captured)game[f.captured?'onFlagCaptured':'onFlagUncaptured']({X:f.X,Y:f.Y,Z:f.Z});}
          for(const pod of restored.pods){game.removePod(pod);if(pod.active)game.spawnPod(pod);}
          game.connected=true;game.updateReceived=true;game.clock.getDelta();game.clock2.getDelta();
        }else if(room.phase==='waiting')showLobby(t('Sitzung wiederhergestellt.','Session restored.'));
        else if(room.phase==='loading'){await dispatch('launch',[room]);}
        renderLobby();status(t('Verbindung wiederhergestellt.','Connection restored.'));reconnecting=false;return;
      }catch(_){await new Promise(resolve=>setTimeout(resolve,1000));}
    }
    reconnecting=false;if(!intentional)abort(t('Sitzung abgelaufen. Bitte erneut beitreten.','Session expired. Please rejoin.'));
  }
  function rpc(method,...args){return new Promise((resolve,reject)=>{
    if(socket?.readyState!==WebSocket.OPEN)return reject(Error('Disconnected'));
    const id=++sequence,timer=setTimeout(()=>{pending.delete(id);reject(Error('Server timeout'));},method==='shareMap'||method==='getMap'?90000:10000);
    pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,args,round:room?.round}));
  });}
  const server={};
  for(const method of ['spawnMe','setCraftState','capturedFlag','uncapturedFlag','hitPod','createTempWall','sendCollision','fireBullet','sendMyBulletHitCraft','sendBulletDestroyed'])server[method]=(...args)=>{
    const deferred=jQuery.Deferred();rpc(method,...args).then(v=>{deferred.resolve(v);},e=>{deferred.reject(e);});return deferred.promise();
  };
  jQuery.connection.hoverHub={server};
  function stopScene(){
    ++launchGeneration;
    const view=Hover.router.currentView;
    if(game)game.connected=false;
    if(view?.game&&view.playing)view.stopGame();
    game=null;
  }
  function disconnect(){
    intentional=true;resumeToken=null;stopScene();room=null;playerId=null;
    if(socket)socket.close();renderLobby();
  }
  Hover.signalr={
    // The old GameView calls disconnect on scene removal. A scene is now only
    // one round; explicit Leave/End/pagehide owns the actual lobby connection.
    disconnect(){},stopGame(){},
    attachGameInstance(instance){
      game=instance;
      if(isRace(room?.maze)){
        const update=instance.onPlayerUpdated;
        instance.onPlayerUpdated=function(player){
          const result=update.call(this,player);
          HoverRace.tune(player.craftObj);
          HoverRace.tune(player.controller?.actualCraft);
          return result;
        };
      }
      const spawnPod=instance.spawnPod;
      instance.spawnPod=function(data){spawnPod.call(this,data);this.world.pods[this.world.pods.length-1].location.y=data.Y;};
      const placeFlag=instance.placeFlagAt;
      instance.placeFlagAt=function(data){placeFlag.call(this,data);this.world.flags[this.world.flags.length-1].networkLocation={X:data.X,Y:data.Y,Z:data.Z};};
      instance.onReady.register(()=>{patchWorld(instance);patchBots(instance);});
    }
  };
  function renderLobby(){
    chat.hidden=!room;
    $('mp-connect').hidden=!!room;$('mp-lobby').hidden=!room;
    for(const id of ['mp-create','mp-join'])$(id).disabled=busy;
    $('enhanced-battle').disabled=$('enhanced-race').disabled=$('modern-play').disabled=$('modern-retro').disabled=!!room||busy;
    $('enhanced-single-options').hidden=!!room;
    if(!room){roundReport.hidden=true;return;}
    for(const id of ['mp-arena','mp-vote']){
      const select=$(id);select.querySelector('[data-shared]')?.remove();
      if(room.sharedMap){const option=new Option(room.sharedMap.name,room.sharedMap.id);option.dataset.shared='1';select.add(option);}
    }
    if(flagArena===56&&room.sharedMap?.id!==56)flagArena=44;
    if(raceArena===57&&room.sharedMap?.id!==57)raceArena=50;
    if(battleArena===58&&room.sharedMap?.id!==58)battleArena=51;
    panel.hidden=false;
    roundReport.hidden=!room.report||room.phase!=='waiting';
    if(!roundReport.hidden){
      HoverResults.show(roundReport,room.report.mode,room.report.rows,room.report.series);
      if(room.report.level&&(!window.HoverSeat||room.report.level.pilots.some(p=>p.id===playerId)))HoverResults.ceremony(roundReport,[scoreLevel(room.report.level,room.report.mode==='flags')]);
    }
    $('mp-room').textContent=`${room.name||t('Lobby','Lobby')} · ${room.code} · ${room.players.length}/${room.capacity} · ${t('Runde','Round')} ${room.round+1}`;
    $('mp-players').replaceChildren(...room.players.map(p=>{const li=document.createElement('li');li.textContent=`${p.name}${discipline(room.maze)==='flags'?' · '+(p.team==='RED'?t('Rot','Red'):t('Blau','Blue')):''}${p.bot?t(' · KI',' · AI'):''}${p.id===room.host?' ★':''} · ${p.lobbyReady?'✓':t('nicht bereit','not ready')}${p.connected===false?' · offline':''}`;if(room.host===playerId&&p.id!==playerId){const kick=document.createElement('button');kick.textContent=t('Entfernen','Remove');kick.onclick=()=>guarded(()=>rpc('kick',p.id));li.append(kick);}return li;}));
    const ballot=$('mp-ballot'),series=room.report?.series;
    ballot.hidden=!(room.modeVoting&&room.phase==='waiting'&&room.report&&(!series||series.leg===series.total));
    for(const button of ballot.querySelectorAll('button')){
      button.disabled=!!room.modeDecided||busy;
      const votes=Object.values(room.modeVotes||{});
      button.textContent=button.dataset.label+' ('+votes.filter(v=>v===button.value).length+')';
      button.setAttribute('aria-pressed',String(room.modeVotes?.[playerId]===button.value));
    }
    const waiting=room.phase==='waiting',host=room.host===playerId;
    $('mp-driving').value=room.retailHandling?'1995':'web';
    $('mp-driving').parentElement.hidden=typeof room.retailHandling!=='boolean';
    $('mp-driving').disabled=!host||!waiting||busy;
    const racing=isRace(room.maze);
    const battle=isBattle(room.maze),ffa=racing||battle;
    arenaPreview.hidden=!battle||room.maze===58;
    if(!arenaPreview.hidden)arenaPreview.src=HoverBattle.previewUrl(room.maze,room.retro);
    if(racing)raceArena=room.maze;else if(battle)battleArena=room.maze;else flagArena=room.maze;
    lastPulse.hidden=!battle||!host;lastPulse.firstElementChild.disabled=!waiting||busy;
    $('mp-damage').parentElement.hidden=!racing||!(room.arcadeVersion>=6)||!room.raceItems;
    if(!busy)$('mp-damage').checked=!!room.raceDamage;$('mp-damage').disabled=!host||!waiting||busy;
    items.hidden=!racing||!room.arcadeVersion;if(!busy)$('mp-items').checked=!!room.raceItems;$('mp-items').disabled=!host||!waiting||busy;
    $('mp-team').parentNode.hidden=ffa;$('mp-flags').parentNode.hidden=battle;
    for(const id of ['mp-bots-blue','mp-bots-red'])$(id).parentNode.hidden=ffa;
    botCount.hidden=!ffa;total.disabled=!host||!waiting||busy;total.value=room.players.filter(p=>p.bot).length;
    $('mp-bots-help').hidden=ffa;
    for(const o of total.options)o.disabled=Number(o.value)>room.capacity-room.players.filter(p=>!p.bot).length;
    for(const o of $('mp-vote').options)o.hidden=room.arcadeVersion?discipline(+o.value)!==discipline(room.maze):isBattle(+o.value);
    if($('mp-vote').selectedOptions[0]?.hidden)$('mp-vote').value=room.maze;
    for(const button of $('mp-discipline').querySelectorAll('button')){
      button.hidden=button.value==='battle'&&!room.arcadeVersion;button.disabled=!host||!waiting||busy;
      button.setAttribute('aria-pressed',String(button.value===discipline(room.maze)));
    }
    for(const option of $('mp-arena').options)option.hidden=discipline(+option.value)!==discipline(room.maze);
    if(room.arcadeVersion<3)for(const id of ['mp-arena','mp-vote'])$(id).querySelector('option[value="59"]').hidden=true;
    if((room.arcadeVersion||0)<7)for(const id of ['mp-arena','mp-vote'])for(const o of $(id).options)if(+o.value>=62&&+o.value<=65)o.hidden=true;
    if(room.arcadeVersion<4)for(const id of ['mp-arena','mp-vote'])for(const value of [60,61])$(id).querySelector('option[value="'+value+'"]').hidden=true;
    $('mp-ready').disabled=!waiting||busy;$('mp-ready').setAttribute('aria-pressed',String(!!room.players.find(p=>p.id===playerId)?.lobbyReady));$('mp-ready').textContent=room.players.find(p=>p.id===playerId)?.lobbyReady?t('Nicht mehr bereit','Not ready'):t('Bereit','Ready');
    for(const o of $('mp-rotation').options)o.hidden=!!o.value&&(discipline(Number(o.value.split(',')[0]))!==discipline(room.maze)||racing&&room.arcadeVersion<2||o.value.includes('60')&&room.arcadeVersion<4||o.value.startsWith('62')&&(room.arcadeVersion||0)<7);
    $('mp-rotation').parentNode.hidden=battle;
    $('mp-rotation').disabled=!host||!waiting||busy;$('mp-rotation').value=(room.rotation||[]).join(',');$('mp-vote-send').disabled=$('mp-vote').disabled=!waiting||(racing&&!!room.rotation?.length);
    $('mp-vote-status').textContent=Object.entries(room.votes||{}).map(([id,map])=>(room.players.find(p=>p.id===id)?.name||'?')+': '+(Number(map)===room.sharedMap?.id?room.sharedMap.name:HoverResults.arenaName(map))).join(' · ');
    $('mp-host-settings').hidden=!host;$('mp-bots-apply').hidden=!host;
    for(const id of ['mp-bots-red','mp-bots-blue','mp-ai','mp-bots-apply'])$(id).disabled=!host||!waiting||busy;
    $('mp-bots-red').value=room.players.filter(p=>p.bot&&p.team==='RED').length;
    $('mp-bots-blue').value=room.players.filter(p=>p.bot&&p.team==='BLUE').length;
    $('mp-ai').value=room.aiDifficulty||'normal';
    $('mp-settings-owner').textContent=!host?t('Arena, Grafik, Flaggen- oder Rundenzahl, Bots, KI-Stärke und Rotation legt der Gastgeber fest. Über die Kartenabstimmung kannst du eine Arena vorschlagen.','The host chooses the arena, graphics, flag or lap count, bots, AI difficulty and rotation. Use the map vote to suggest an arena.'):!waiting?t('Die Rundeneinstellungen sind während der Partie gesperrt.','Round settings are locked during the match.'):'';
    for(const id of ['mp-arena','mp-flags','mp-mode','mp-rotation','mp-bots-red','mp-bots-blue','mp-ai'])$(id).setAttribute('aria-describedby','mp-settings-owner');
    $('mp-edit-name').value=room.name||'';$('mp-edit-public').checked=!!room.public;
    $('mp-share').disabled=$('mp-update-name').disabled=!waiting||busy;
    $('mp-team').disabled=!waiting||busy;
    const own=room.players.find(p=>p.id===playerId);if(own)$('mp-team').value=own.team;
    const craftOptions=[[0,t('Chicago (Einfach)','Chicago (Easy)')],[1,'Wizard (Normal)'],[2,t('Bambi (Schwer)','Bambi (Hard)')],...(room.crafts||[]).map(m=>[m.id,m.name])];
    $('mp-craft').replaceChildren(...craftOptions.map(([id,name])=>{const o=document.createElement('option');o.value=id;o.textContent=name;return o;}));
    if(own)$('mp-craft').value=own.profile;$('mp-craft').disabled=!waiting||busy;
    for(const id of ['mp-arena','mp-flags','mp-mode'])$(id).disabled=!host||!waiting||busy;
    $('mp-count-label').textContent=racing?t('Runden','Laps'):t('Flaggen je Team','Flags per team');
    if(racing&&room.raceLaps===undefined){
      $('mp-flags').disabled=true;
      $('mp-count-label').textContent=t('Runden (änderbar ab Server 0.7.6)','Laps (adjustable with server 0.7.6+)');
    }
    $('mp-arena').value=String(room.maze);$('mp-flags').value=String(racing?(room.raceLaps??3):room.flagCount);$('mp-mode').value=room.retro?'retro':'modern';
    $('mp-begin').disabled=!host||!waiting||busy||(battle&&room.players.length<2)||(!ffa&&new Set(room.players.map(p=>p.team)).size!==2)||!room.players.every(p=>p.lobbyReady&&p.connected!==false);
    $('mp-finish').hidden=!host;$('mp-finish').disabled=!waiting||busy;
    const link=new URL(location.href);link.hash='';link.search='';link.searchParams.set('room',room.code);link.searchParams.set('server',$('mp-server').value);$('mp-invite').value=link.href;
  }
  async function guarded(action){if(busy)return;busy=true;renderLobby();try{await action();}catch(error){if(!intentional)status(error.message);if(!room)disconnect();}finally{busy=false;renderLobby();}}
  async function join(code){
    const name=$('mp-name').value.trim();if(!name)throw Error(t('Bitte einen Namen eingeben.','Please enter a name.'));
    await HoverCrafts.ready;const chosen=Hover.Profiles[$('modern-craft').value].id;
    const result=await rpc('join',code,chosen<=2?chosen:0,name);if(!result.token)throw Error(t('Bitte den Multiplayer-Server auf 0.4.0 aktualisieren.','Please update the multiplayer server to 0.4.0.'));playerId=result.id;room=result.room;resumeToken=result.token;
    await syncCrafts(room);if(room.host===playerId)await shareCrafts();
    if((room.crafts||[]).some(c=>c.id===chosen))await rpc('selectCraft',chosen);
    $('mp-scores').hidden=true;localStorage.setItem('hover-mp-name',name);status(t('Bereitschaft bestätigen. Der Gastgeber startet die Runde.','Mark yourself ready. The host starts the round.'));
  }
  $('mp-create').onclick=()=>guarded(async()=>{window.HoverAudio?.unlock();await connect();const code=await rpc('createGame',44,4,Number($('mp-size').value)/2,{name:$('mp-lobby-name').value.trim(),public:$('mp-public').checked,...($('mp-mode-voting').checked?{modeVoting:true}:{})});await join(code);if(pendingMap){const choice=pendingMap;pendingMap=null;await sendMap(...choice);}else if(HoverEnhanced.menuIsRetro()){await rpc('configureRoom',room.maze,room.flagCount,true);}});
  $('mp-join').onclick=()=>guarded(async()=>{pendingMap=null;window.HoverAudio?.unlock();await connect();await join($('mp-code').value.trim().toUpperCase());});
  async function syncCrafts(snapshot){
    await HoverCrafts.ready;
    if((snapshot.crafts||[]).length>8)throw Error('Too many shared crafts');
    for(const offered of snapshot.crafts||[]){
      const cached=HoverCrafts.list().find(e=>e.hash===offered.hash);if(cached){if(cached.id!==offered.id)throw Error('Craft ID mismatch');continue;}
      if(!downloads.has(offered.hash))downloads.set(offered.hash,(async()=>{const raw=await rpc('getCraft',offered.hash);const entry=await HoverCraftFormat.validate(raw);if(entry.hash!==offered.hash||entry.id!==offered.id)throw Error('Craft checksum mismatch');return HoverCrafts.add(raw);})().catch(e=>{downloads.delete(offered.hash);throw e;}));
      await downloads.get(offered.hash);
    }
  }
  async function shareCrafts(){
    const policy=await HoverCraftFormat.policyReady,local=HoverCrafts.list().filter(e=>e.builtin||e.persistent),selected=HoverCrafts.selected();
    if(selected){const i=local.indexOf(selected);if(i>=0)local.splice(i,1);local.unshift(selected);}
    for(const e of local.slice(0,policy.maxShared))if(!(room.crafts||[]).some(m=>m.hash===e.hash))await rpc('shareCraft',e.json);
    if(local.length>policy.maxShared)status(t('Die ersten acht Schiffe wurden geteilt.','The first eight crafts were shared.'));
  }
  $('mp-share').onclick=()=>guarded(shareCrafts);
  $('mp-update-name').onclick=()=>{const values=[$('mp-edit-name').value.trim(),$('mp-edit-public').checked];guarded(()=>rpc('renameLobby',...values));};
  $('mp-craft').onchange=()=>{const id=Number($('mp-craft').value);guarded(async()=>{await rpc('selectCraft',id);const e=HoverCrafts.list().find(e=>e.id===id);$('modern-craft').value=e?'custom_'+e.hash:['Easy','Normal','Hard'][id];$('modern-craft').dispatchEvent(new Event('change'));});};
  $('mp-list').onclick=()=>guarded(async()=>{await connect();const rooms=await rpc('listRooms');$('mp-directory').replaceChildren(...rooms.map(r=>{const li=document.createElement('li'),button=document.createElement('button');button.type='button';button.textContent=`${r.name} · ${r.players}/${r.capacity} · ${r.retro?'Retro':'Modern'} · ${isRace(r.maze)?t('Rennen','Race'):isBattle(r.maze)?'Battle':t('Flaggenjagd','Flag hunt')+' · '+r.flagCount}`;button.onclick=()=>guarded(()=>join(r.code));li.appendChild(button);return li;}));status(rooms.length?t('Lobby zum Beitreten auswählen.','Select a lobby to join.'):t('Keine öffentliche Lobby verfügbar.','No public lobby available.'));});
  $('mp-team').onchange=()=>{const team=$('mp-team').value;guarded(()=>rpc('chooseTeam',team));};
  $('mp-discipline').onclick=event=>{
    const button=event.target.closest('button');
    if(!button||button.disabled||button.getAttribute('aria-pressed')==='true')return;
    const maze=button.value==='race'?raceArena:button.value==='battle'?battleArena:flagArena;
    guarded(()=>rpc('configureRoom',maze,room.flagCount,room.retro));
  };
  const damageLabel=document.createElement('label');damageLabel.className='mp-checkbox';
  damageLabel.innerHTML='<input id="mp-damage" type="checkbox">'+t('Waffenschaden und Reparaturspur','Weapon damage and repair lane');
  items.after(damageLabel);
  const ballot=document.createElement('fieldset');ballot.id='mp-ballot';ballot.hidden=true;
  const legend=document.createElement('legend');legend.textContent=t('Nächster Modus · Mehrheit entscheidet','Next mode · majority wins');ballot.append(legend);
  for(const [mode,label] of [['flags','CTF'],['race',t('Rennen','Race')],['battle','Battle']]){
    const button=document.createElement('button');button.value=mode;button.dataset.label=label;
    button.onclick=()=>guarded(()=>rpc('voteMode',mode));ballot.append(button);
  }
  $('mp-ready').parentElement.after(ballot);
  for(const id of ['mp-arena','mp-flags','mp-mode','mp-items','mp-damage'])$(id).onchange=()=>{
    const count=Number($('mp-flags').value),racing=isRace(room.maze);
    const settings=[Number($('mp-arena').value),racing?room.flagCount:count,$('mp-mode').value==='retro'];
    if(racing&&room.raceLaps!==undefined)settings.push(count);
    if(racing&&room.arcadeVersion)settings.push($('mp-items').checked);
    if(racing&&room.arcadeVersion>=6)settings.push($('mp-items').checked&&$('mp-damage').checked);
    guarded(()=>rpc('configureRoom',...settings));
  };
  $('mp-driving').onchange=()=>{const enabled=$('mp-driving').value==='1995';guarded(()=>rpc('configureHandling',enabled));};
  $('mp-ready').onclick=()=>guarded(()=>rpc('setReady',!room.players.find(p=>p.id===playerId)?.lobbyReady));
  $('mp-vote-send').onclick=()=>guarded(()=>rpc('voteMap',Number($('mp-vote').value)));
  $('mp-rotation').onchange=()=>{const rotation=$('mp-rotation').value.split(',').filter(Boolean).map(Number);guarded(()=>rpc('rotation',rotation));};
  $('mp-send').onclick=()=>rpc('quickMessage',$('mp-message').value).catch(e=>status(e.message));
  setInterval(async()=>{if(!room||reconnecting)return;const start=performance.now();try{await rpc('ping');$('mp-ping').textContent=Math.round(performance.now()-start)+' ms';}catch(_){}},5000);
  $('mp-begin').onclick=()=>guarded(()=>rpc('beginRoom'));
  $('mp-bots-apply').onclick=()=>{const humans=room.players.filter(p=>!p.bot),ffa=discipline(room.maze)!=='flags';
    const red=ffa?Math.min(Math.ceil(+total.value/2),4-humans.filter(p=>p.team==='RED').length):Number($('mp-bots-red').value);
    const blue=ffa?Math.min(+total.value-red,4-humans.filter(p=>p.team==='BLUE').length):Number($('mp-bots-blue').value),difficulty=$('mp-ai').value;
    const redSlots=ffa?+total.value-blue:red;guarded(()=>rpc('configureBots',redSlots,blue,difficulty));};
  $('mp-finish').onclick=()=>guarded(()=>rpc('closeLobby'));
  $('mp-leave').onclick=()=>guarded(async()=>{await rpc('leave');disconnect();status(t('Lobby verlassen.','Left lobby.'));});
  window.addEventListener('pagehide',disconnect);
  function abort(message){disconnect();HoverEnhanced.showHome();panel.hidden=false;HoverEnhanced.revealSection?.('multiplayer');status(message);}
  function scoreLevel(level,teams=false){
    let pilots=level.pilots.map(p=>({...p,ship:HoverResults.profileKey(Hover.Profiles.fromId(p.profile))}));
    if(teams){
      pilots=['RED','BLUE'].map(team=>{
        const members=pilots.filter(p=>p.team===team);
        return {id:team,name:(team==='RED'?t('Rot','Red'):t('Blau','Blue'))+' · '+members.map(p=>p.name).join(', '),
          points:members.reduce((n,p)=>n+p.points,0),ship:(members.find(p=>p.id===playerId)||members[0])?.ship};
      });
    }
    return {...level,pilots};
  }
  function showLobby(message){stopScene();HoverEnhanced.showHome();panel.hidden=false;HoverEnhanced.revealSection?.('multiplayer');renderLobby();status(message);}
  async function dispatch(event,args){
    if(event==='kicked'){abort(t('Der Gastgeber hat dich aus der Lobby entfernt.','The host removed you from the lobby.'));return;}
    if(event==='quickMessage'){$('mp-chat-log').textContent=args[0]+': '+messages[args[1]];return;}
    if(event==='countdown'){status(t('Start in ','Starting in ')+args[0]+' …');return;}
    if(event==='lobby'){room=args[0];renderLobby();await syncCrafts(room);return;}
    if(event==='roundAborted'){room=args[0];showLobby(t('Runde abgebrochen: Ein Spieler hat die Verbindung getrennt. Die Lobby bleibt offen.','Round aborted: a player disconnected. The lobby remains open.'));return;}
    if(event==='launch'){
      room=args[0];renderLobby();const generation=++launchGeneration;
      const snapshot=room;
      await syncCrafts(snapshot);
      let entry=null;
      if(snapshot.sharedMap?.id===snapshot.maze){
        const {id,hash}=snapshot.sharedMap;
        entry=HoverMaps.list().find(m=>m.hash===hash)||(sessionMap?.hash===hash?sessionMap:null);
        if(!entry)entry=await HoverMaps.checked(await rpc('getMap',hash));
        if(entry.hash!==hash)throw Error('Map checksum mismatch');
        if(generation!==launchGeneration||!room)return;
        HoverMaps.prepare(entry,id);sessionMap=entry;
      }
      if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
      Hover.retro=room.retro;window.HoverAudio?.unlock();
      if(window.HoverAudio)await new Promise(resolve=>Hover.audio.loadSounds(resolve));
      if(generation!==launchGeneration||!room)return;
      Hover.router.navigate('multiplayer-room',{trigger:false});
      Hover.router.setCurrentView(new Hover.views.GameView({gameId:room.code,mazeId:room.maze,customMap:entry?.hash,customMapName:entry?.data.name,raceLaps:room.raceLaps??3,raceDamage:isRace(room.maze)&&room.raceDamage,raceItems:isRace(room.maze)&&room.raceItems,retro:room.retro,aiDifficulty:room.aiDifficulty,playerName:$('mp-name').value.trim(),craftProfile:Hover.Profiles.fromId(room.players.find(p=>p.id===playerId).profile)}));
      setTimeout(()=>{if(game&&generation===launchGeneration)game.useMazeId(room.maze);},0);return;
    }
    if(event==='arcadeInput'){HoverArcade.input(...args);return;}
    if(event==='arcadeFrame'){HoverArcade.receive(args[0]);return;}
    if(event==='battleEnded'){room=args[0];showLobby(args[1]+t(' gewinnt das Battle.',' wins the battle.'));return;}
    if(event==='raceLights'){window.HoverRace?.lights(...args);return;}
    if(event==='raceField'){window.HoverRace?.field(...args);return;}
    if(event==='raceGate'){if(args[0]===playerId)window.HoverRace?.advance(args[1],args[2]);return;}
    if(event==='roundEnded'&&args[1]){room=args[0];showLobby(room.report?t('Rennen beendet. Bereit für die nächste Runde?','Race complete. Ready for the next round?'):args[1].map(([name,time],i)=>`${i+1}. ${name} · ${time.toFixed(2)} s`).join('   '));return;}
    if(event==='roundEnded'){
      room=args[0];const winner=room.lastResult==='RED'?t('Rot','Red'):t('Blau','Blue');
      showLobby(t('Runde beendet. Team ','Round finished. Team ')+winner+t(' gewinnt. Nächste Runde wählen oder Lobby beenden.',' wins. Choose the next round or end the lobby.'));return;
    }
    if(event==='lobbyClosed'){
      const result=args[0],levels=(result.levels||[]).map(level=>scoreLevel(level));disconnect();HoverEnhanced.showHome();panel.hidden=false;HoverEnhanced.revealSection?.('multiplayer');$('mp-scores').hidden=false;
      $('mp-team-scores').hidden=!Object.values(result.teamWins).some(Boolean);
      $('mp-team-scores').textContent=`${t('Rundensiege','Round wins')}: ${t('Rot','Red')} ${result.teamWins.RED} · ${t('Blau','Blue')} ${result.teamWins.BLUE}`;
      $('mp-scores').querySelector('tbody').replaceChildren(...result.players.sort((a,b)=>b.flags-a.flags).map(p=>{const tr=document.createElement('tr');for(const value of [p.name,p.flags,p.wins]){const td=document.createElement('td');td.textContent=value;tr.appendChild(td);}return tr;}));
      $('mp-scores').querySelector('.hover-ceremony')?.remove();HoverResults.ceremony($('mp-scores'),levels);
      status(t('Lobby beendet. Danke fürs Spielen!','Lobby ended. Thanks for playing!'));return;
    }
    if(event==='botEvent'&&game&&room?.host===playerId){
      const [id,kind,data]=args,craft=game.players.players[id]?.craftObj;if(!craft?.networkBotId)return;
      if(kind==='awardPod'){const pos=data[0],pod=game.world.pods.find(p=>Math.hypot(p.location.x-pos.X,p.location.y-pos.Y,p.location.z-pos.Z)<10);if(pod){pod.onHit(craft);pod.remove();game.world.pods.splice(game.world.pods.indexOf(pod),1);}}
      else if(kind==='onHit'){const v=data[0].Velocity;craft.velocity.set(v.X,v.Y,v.Z);}
      else if(kind==='hitByBullet'){const bullet=game.world.getBulletById(data[0]);if(bullet?.isAlive()){bullet.onHitCraft(craft);bullet.life=-1;}}
      else if(kind==='bulletDestroyed')game.bulletDestroyed(...data);
      return;
    }
    if(event==='awardPod'&&game){const pos=args[0],world=game.world,pod=world.pods.find(p=>Math.hypot(p.location.x-pos.X,p.location.y-pos.Y,p.location.z-pos.Z)<10);if(pod){pod.onHit(game.craft);pod.remove();world.pods.splice(world.pods.indexOf(pod),1);}return;}
    if(game&&typeof game[event]==='function')game[event](...args);
  }
  function ownedBot(craft){return !!craft.networkBotId&&room?.host===playerId;}
  function patchBots(instance){
    if(room?.host!==playerId||!room.players.some(p=>p.bot))return;
    HoverMaps.collisionIndex(instance.world);if(!instance.world.customNavigation)HoverMapAI.install(instance.world);
    const update=instance.onPlayerUpdated;
    instance.onPlayerUpdated=function(player){
      const bot=room?.players.find(p=>p.id===player.ConnectionId&&p.bot);
      if(!bot)return update.call(this,player);
      if(!player.craftObj.networkBotId){
        update.call(this,player);player.craftObj.networkBotId=bot.id;
        if(isBattle(room.maze)){
          // Bot states can arrive while the host is still building the arena.
          let steer;
          player.controller.update=dt=>{
            if(!this.connected||room?.host!==playerId)return;
            steer??=HoverArcade.driver(player.craftObj,bot.id);
            steer?.(dt);
          };
        }else{
          if(isRace(room.maze))HoverRace.driver(player.controller,room.aiDifficulty);
          else HoverMapAI.drive(this.world,[player.controller],room.aiDifficulty);
          const drive=player.controller.update;
          player.controller.update=dt=>{if(!this.connected||room?.host!==playerId)return;this.world.checkForFlagCaptures(player.craftObj,player.craftObj.team==='red'?'blue':'red');this.world.checkForPodHits(player.craftObj);drive(dt);};
        }
      }
      player.craftObj.setText(player.Name);
    };
    const send=instance.sendUpdate;let pendingBots=false;
    instance.sendUpdate=function(){
      send.call(this);if(pendingBots||!this.connected||room?.host!==playerId)return;
      const batch=Object.values(this.players.players).filter(p=>p.craftObj?.networkBotId).map(p=>({id:p.ConnectionId,state:p.craftObj.getStateUpdate()}));
      if(!batch.length)return;pendingBots=true;rpc('setBotStates',batch).catch(e=>{if(room?.phase==='playing')status(e.message);}).finally(()=>pendingBots=false);
    };
  }
  function patchWorld(instance) {
    const world = instance.world, requests = new Set();
    function request(method, position, craft=instance.craft) {
      const key = (craft.networkBotId||'player') + ':' + method + ':' + position.x + ':' + position.z;
      if (requests.has(key)) return;
      requests.add(key);
      if(ownedBot(craft)){
        const flag=world.flags.find(f=>f.location===position);
        rpc('botAction',craft.networkBotId,method,[flag?.networkLocation||{X:position.x,Y:position.y,Z:position.z}],craft.getStateUpdate()).catch(()=>{}).finally(()=>setTimeout(()=>requests.delete(key),200));return;
      }
      // Send the current position first; collision callbacks may precede the
      // regular 15 Hz update, especially just after a sharp turn/jump.
      rpc('setCraftState', instance.craft.getStateUpdate()).then(() => {
        if (instance !== game || !instance.connected) return;
        const flag = world.flags.find(f => f.location === position);
        return rpc(method, flag?.networkLocation || {X:position.x,Y:position.y,Z:position.z});
      })
        .catch(() => {}).finally(() => { setTimeout(() => requests.delete(key), 200); });
    }
    world.checkForFlagCaptures = (craft, enemyTeam) => {
      if ((!craft.player&&!ownedBot(craft)) || !instance.connected) return;
      const flag = world.findFlag(craft.position, 192, false, enemyTeam);
      if (flag) request('capturedFlag', flag.location, craft);
      const own = world.findFlag(craft.position, 192, false, craft.team);
      if (own && own.location.clone().sub(craft.position).normalize().dot(craft.velocity.clone().normalize())>.5) craft.velocity.multiplyScalar(-.6);
    };
    const checkPods = world.checkForPodHits;
    world.checkForPodHits = function(craft, suppress) {
      if (suppress) return checkPods.call(world, craft, true);
      if ((!craft.player&&!ownedBot(craft)) || !instance.connected) return;
      for (const pod of world.pods) if (pod.location.distanceTo(craft.position)<128) request('hitPod', pod.location, craft);
    };
    // Flag-return pads also affect remote extrapolated crafts in the old engine.
    // Only a local player's pad contact may request a shared flag restoration.
    for (const pad of world.pads) {
      if (!pad.onAbove || !String(pad.onAbove).includes('uncapture')) continue;
      const original = pad.onAbove;
      pad.onAbove = function(craft) {
        if (!craft.player&&!ownedBot(craft)) return;
        const flags = world.flags.filter(f => f.captured && f.team !== craft.team);
        const saved = flags.map(f => f.uncapture);
        flags.forEach(f => { f.uncapture = () => request('uncapturedFlag', f.location, craft); });
        try { original.call(this, craft); } finally { flags.forEach((f,i) => { f.uncapture = saved[i]; }); }
      };
    }
  }
  async function sendMap(entry,id,retro,count,items,damage=false){
    if(room?.host!==playerId||room.phase!=='waiting')throw Error(t('Nur der Gastgeber einer wartenden Lobby kann Karten wählen.','Only the host of a waiting lobby can choose maps.'));
    if(!room.customMapVersion)throw Error(t('Für eigene Karten den NAS-Server auf 0.11.0 aktualisieren.','Update the NAS server to 0.11.0 for custom maps.'));
    if(damage&&room.arcadeVersion<6)throw Error(t('Serverupdate für Waffenschaden erforderlich','Update the server for weapon damage'));
    await rpc('shareMap',entry.json,id,retro,count,items,...(damage?[true]:[]));
  }
  async function selectMap(entry,id,retro,count,items,damage=false){
    if(id===57&&!entry.data.route)throw Error(t('Zuerst eine Rennlinie zeichnen.','Draw a racing line first.'));
    if(room)await sendMap(entry,id,retro,count,items,damage);
    else pendingMap=[entry,id,retro,count,items,damage];
    HoverEnhanced.openSection('multiplayer');
    if(!room)status(t('Lobby erstellen für ','Create a lobby for ')+entry.data.name);
  }
  window.HoverMultiplayer={selectMap,arcade:rpc,resetCheckpoint:()=>rpc('resetCheckpoint'),get room(){return room;},get game(){return game;},get playerId(){return playerId;},disconnect,leave:()=>rpc('leave').finally(disconnect)};
})();
