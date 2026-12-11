/* Desktop window ownership for the extended Retro edition. */
(function(){
  'use strict';
  const api=HoverEnhanced, root=document.documentElement;
  const t=(de,en)=>hoverLocale.lang==='de'?de:en;
  const get=id=>document.getElementById(id)||api.controls.get(id);
  const popup=new URLSearchParams(location.search).has('retro-window') && !!window.opener;
  // An explicit choice link also works for players migrating the old popup checkbox.
  const entry=new URL(location.href);
  if(!popup&&!hoverMobile&&entry.searchParams.get('desktop')==='drawn'){
    HoverPreferences.replace({...HoverPreferences.values,retroWindowMode:'drawn'});
    entry.searchParams.set('desktop','window');
    history.replaceState(history.state,'',entry);
  }
  let gameWindow=null,tool=null,pending=null;
  const label=document.createElement('label'),modeSelect=document.createElement('select');
  modeSelect.id='retro-window-mode';
  for(const [value,title] of [
    ['classic',t('Klassisch · im Retro-Desktop gezeichnet','Classic · drawn on the Retro desktop')],
    ['drawn',t('Verschiebbares Fenster im Retro-Desktop','Movable window on the Retro desktop')],
    ['browser',window.hoverNativeDesktop?t('Eigenes Desktopfenster','Native desktop window'):t('Separates Browserfenster mit Browserleiste','Separate window with browser bar')]
  ])modeSelect.add(new Option(title,value));
  modeSelect.value=HoverPreferences.retroWindowMode;
  modeSelect.onchange=()=>HoverPreferences.replace({...HoverPreferences.values,retroWindowMode:modeSelect.value});
  label.append(t('Spielfenster','Game window'),modeSelect);
  get('hover-settings').querySelector('.start-layout').append(label);
  const downloads=document.createElement('details');
  const summary=document.createElement('summary');
  summary.textContent=t('Desktop-App ohne Browserleiste herunterladen','Download desktop app without browser bar');
  downloads.append(summary);
  const release='https://github.com/dreimer1986/hover/releases/download/multiplayer-v0.18.4/HoverDesktop-';
  for(const [name,file,instruction] of [
    ['Windows (x64)','Windows-x64.zip',t('ZIP entpacken und HoverDesktop.exe öffnen.','Extract the ZIP and open HoverDesktop.exe.')],
    ['Linux','Linux.zip',t('ZIP entpacken, im Ordner sh install-linux.sh ausführen und Hover Desktop im Anwendungsmenü öffnen.',
      'Extract the ZIP, run sh install-linux.sh in that folder and open Hover Desktop from the applications menu.')]
  ]){
    const row=document.createElement('p'),link=document.createElement('a');
    link.href=release+file;link.textContent=name;row.append(link,' · '+instruction);downloads.append(row);
  }
  const online=document.createElement('p');
  online.textContent=t('Beide starten hover.dreimer.de mit Online-Multiplayer.','Both open hover.dreimer.de with online multiplayer.');
  downloads.append(online);label.after(downloads);
  api.onMenuTheme(retro=>{label.hidden=!retro||hoverMobile||popup;downloads.hidden=label.hidden||!!window.hoverNativeDesktop;});
  function openWindow(url,features){
    try{return window.open(url,'_blank','popup=yes,resizable=yes,scrollbars=yes,'+features);}catch(_){return null;}
  }
  function message(text){
    const box=document.createElement('dialog');box.className='retro-alert';box.setAttribute('role','alertdialog');
    const title=document.createElement('strong'),p=document.createElement('p'),ok=document.createElement('button');
    title.textContent='Hover!';box.setAttribute('aria-label','Hover!');
    p.textContent=text;ok.textContent='OK';ok.onclick=()=>box.close();
    box.append(title,p,ok);document.body.append(box);box.onclose=()=>box.remove();box.showModal();ok.focus();
  }
  function blocked(){
    message(t('Der Browser hat das Pop-up blockiert. Erlaube Pop-ups für diese Seite über die Adressleiste oder die Website-Einstellungen und versuche es erneut.',
      'Your browser blocked the pop-up. Allow pop-ups for this site in the address bar or site settings, then try again.'));
  }
  const desktop=document.createElement('div');desktop.id='hover-window-desktop';desktop.hidden=true;
  const accessories=new Map();
  function shortcut(name,title,action){
    const button=document.createElement('button');button.className='desktop-shortcut '+name;
    button.textContent=title;button.onclick=action;desktop.append(button);return button;
  }
  const computer=t('Arbeitsplatz','My Computer');
  function mainMenu(){
    if(gameWindow&&!gameWindow.closed){gameWindow.close();restore();return;}
    get('hover-menu-items').querySelector('[data-game-home]').click();
  }
  const task=shortcut('hover',computer,mainMenu);
  function restart(){
    if(gameWindow&&!gameWindow.closed){
      const url=new URL(location.href);url.search='?retro-window=1';url.hash='';
      gameWindow.location.replace(url.href);gameWindow.focus();return;
    }
    const view=Hover.router.currentView;
    if(!view?.game||view.options.gameId)return;
    const options={...view.options};if(options.raceSeries)options.raceSeries=[];
    embedded?.close();
    Hover.router.setCurrentView(new Hover.views.GameView(options));
  }
  function accessory(kind,title){
    const prior=accessories.get(kind);
    if(prior&&!prior.closed){prior.focus();return;}
    const social=kind!=='drive';
    const win=openWindow('about:blank',social?'width=441,height=304':'width=760,height=510');
    if(!win){blocked();return;}
    accessories.set(kind,win);
    win.addEventListener('pagehide',()=>{if(accessories.get(kind)===win)accessories.delete(kind);});
    const doc=win.document;doc.title=title;doc.documentElement.lang=hoverLocale.lang;
    for(const source of document.querySelectorAll('link[rel=stylesheet]')){
      if(!social&&!source.href.includes('modern.css'))continue;
      const link=doc.createElement('link');link.rel='stylesheet';link.href=source.href;doc.head.append(link);
    }
    if(social)HoverDesktopFiles.share(doc,kind);
    else HoverDesktopFiles.explore(doc,restart,!!gameWindow || !Hover.router.currentView?.options?.gameId).catch(error=>{if(!win.closed)doc.body.append(error.message);});
  }
  shortcut('tweet','tweet.exe',()=>accessory('twitter','tweet.exe'));
  shortcut('share','share_fb.exe',()=>accessory('fb','share_fb.exe'));
  shortcut('drive','HOVER (D:)',()=>accessory('drive','HOVER (D:)'));
  document.body.append(desktop);
  let embedded=null;
  function openDrive(){
    if(popup){window.opener.HoverWindows.openDrive();return;}
    if(gameWindow&&!gameWindow.closed){accessory('drive','HOVER (D:)');return;}
    embeddedAccessory('drive','HOVER (D:)');
  }
  function embeddedAccessory(kind,name){
    if(embedded)return;
    const box=document.createElement('dialog'),title=document.createElement('header');
    const close=document.createElement('button'),frame=document.createElement('iframe');
    box.className='embedded-drive';box.setAttribute('aria-label',name);
    if(kind!=='drive')box.classList.add('embedded-social');
    close.textContent='×';close.setAttribute('aria-label',t('Schließen','Close'));
    close.onclick=()=>box.close();title.append(name,close);
    frame.title=name;box.append(title,frame);document.body.append(box);embedded=box;
    box.onclose=()=>{box.remove();embedded=null;};
    box.showModal();
    const doc=frame.contentDocument;
    for(const source of document.querySelectorAll('link[rel=stylesheet]')){
      if(kind==='drive'&&!source.href.includes('modern.css'))continue;
      const css=doc.createElement('link');css.rel='stylesheet';css.href=source.href;doc.head.append(css);
    }
    doc.documentElement.lang=hoverLocale.lang;
    doc.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();box.close();}});
    if(kind==='drive')HoverDesktopFiles.explore(doc,restart,!Hover.router.currentView?.options?.gameId).catch(error=>{if(box.open)doc.body.append(error.message);});
    else HoverDesktopFiles.share(doc,kind,()=>box.close());
    close.focus();
  }
  // The archived HUD inserts desktop shortcuts after loading the game.
  const retroHud=Hover.templates.retroHud;
  Hover.templates.retroHud=function(...args){
    const html=retroHud.apply(this,args);
    return html.replace(/<a\b[^>]*id="logo"[^>]*><\/a>/,'<a href="#hover-home" class="embedded-computer">'+computer+'</a>').replace(/<a\b[^>]*id="funstuff"[^>]*><\/a>/,
      '<a id="funstuff" href="#hover-drive" class="embedded-drive-icon">HOVER (D:)</a>');
  };
  document.addEventListener('click',e=>{
    const icon=e.target.closest('.embedded-drive-icon,.embedded-computer,.view-retro #header #twitter,.view-retro #header #facebook');
    if(!icon)return;
    e.preventDefault();e.stopPropagation();
    if(icon.matches('.embedded-computer'))mainMenu();
    else if(icon.matches('.embedded-drive-icon'))openDrive();
    else if(icon.id==='twitter')embeddedAccessory('twitter','tweet.exe');
    else embeddedAccessory('fb','share_fb.exe');
  },true);
  function closeAccessories(){for(const win of accessories.values())win.close();accessories.clear();}
  function restore(){
    closeAccessories();pending=null;gameWindow=null;desktop.hidden=true;
    HoverAudio.score.update(Hover.router.currentView);
    window.focus();
  }
  const fields=['#modern-craft','#modern-ai','#modern-arena','#modern-flags','#solo-bots','#battle-bots','#battle-last-pulse',
    '#race-picker .race-track','#race-laps','#race-cup','#race-bots','.race-items','.race-damage'];
  const find=s=>document.querySelector(s)||(s.startsWith('#')&&api.controls.get(s.slice(1)));
  function launch(mode,arena){
    if(popup||hoverMobile||HoverPreferences.retroWindowMode!=='browser'||!api.menuIsRetro()||window.HoverSeat)return false;
    if(gameWindow&&!gameWindow.closed){gameWindow.focus();return true;}
    const url=new URL(location.href);url.hash='';url.search='?retro-window=1';
    const win=openWindow(url,'width=816,height=650');
    if(!win){blocked();return true;}
    gameWindow=win;
    pending={mode,arena,fields:fields.map(selector=>{
      const el=find(selector);return el?.type==='checkbox'?el.checked:el?.value;
    })};
    desktop.hidden=false;HoverAudio.score.update(Hover.router.currentView);task.focus();win.focus();
    const timer=setInterval(()=>{if(win.closed){clearInterval(timer);if(gameWindow===win)restore();}},250);
    return true;
  }
  function closeTool(){if(tool&&!tool.closed)tool.close();tool=null;}
  function externalSettings(){
    if(!popup||!Hover.router.currentView?.game)return false;
    if(tool&&!tool.closed){tool.focus();return true;}
    tool=openWindow('about:blank','width=440,height=500');
    if(!tool){blocked();return true;}
    const doc=tool.document;
    doc.title=t('Hover! – Einstellungen','Hover! – Settings');
    const css=doc.createElement('link');css.rel='stylesheet';css.href=new URL('modern.css',location.href).href;
    doc.head.append(css);doc.body.className='retro-tool';
    const form=doc.createElement('main');
    for(const input of get('hover-settings').querySelectorAll('[data-preference]')){
      const row=doc.createElement('label'),range=input.cloneNode(),value=doc.createElement('output');
      range.value=input.value;value.textContent=range.value;
      range.oninput=()=>{input.value=range.value;input.dispatchEvent(new Event('input'));value.textContent=range.value;};
      row.append(input.parentElement.querySelector('span').textContent,range,value);form.append(row);
    }
    const driving=get('solo-driving');
    const drivingLabel=doc.importNode(driving.parentElement,true),select=drivingLabel.querySelector('select');
    select.value=driving.value;select.onchange=()=>{driving.value=select.value;driving.dispatchEvent(new Event('change'));};
    form.append(drivingLabel);
    HoverBindings.mountEditor(form);
    const ok=doc.createElement('button');ok.textContent='OK';ok.onclick=closeTool;
    form.append(ok);doc.body.append(form);ok.focus();
    tool.addEventListener('pagehide',()=>{tool=null;window.focus();});
    return true;
  }
  window.HoverWindows={launch,externalSettings,openDrive,get desktopActive(){return !!gameWindow&&!gameWindow.closed;},
    get hasTool(){return !!tool&&!tool.closed;},
    take(win){return win===gameWindow?pending:null;}};
  window.addEventListener('pagehide',()=>{closeAccessories();closeTool();gameWindow?.close();});
  const bar=document.createElement('nav');bar.className='retro-game-menu';
  function menu(title,actions){
    const details=document.createElement('details'),head=document.createElement('summary'),list=document.createElement('div');
    head.textContent=title;details.append(head,list);bar.append(details);
    details.ontoggle=()=>{if(details.open)for(const d of bar.children)if(d!==details)d.open=false;};
    for(const [text,run] of actions){
      const b=document.createElement('button');b.textContent=text;b.onclick=()=>{details.open=false;run();};list.append(b);
    }
  }
  menu(t('Spiel','Game'),[['HOVER (D:)',openDrive],[t('Hauptmenü','Main menu'),()=>get('hover-menu-items').querySelector('[data-game-home]').click()]]);
  menu(t('Ansicht','View'),[[t('Großansicht','Wide view'),()=>get('modern-wide').click()],[t('Vollbild','Full screen'),()=>get('modern-full').click()],[t('Karte','Map'),()=>get('modern-map').click()],[t('Außenansicht','Chase camera'),()=>get('modern-camera').click()]]);
  menu(t('Optionen','Options'),[[t('Stumm an/aus','Toggle mute'),()=>get('modern-sound').click()],[t('Einstellungen …','Settings …'),()=>get('modern-settings').click()]]);
  if(popup){
    const inputs=get('modern-input-mode');
    menu(t('Eingabe','Input'),[...inputs.options].map(opt=>[
      opt.value==='off'?t('Tastatur','Keyboard'):opt.textContent,
      ()=>{inputs.value=opt.value;inputs.dispatchEvent(new Event('change'));}
    ]));
  }
  document.addEventListener('pointerdown',e=>{if(!bar.contains(e.target))for(const d of bar.children)d.open=false;});
  bar.addEventListener('keydown',e=>{if(e.key==='Escape'){for(const d of bar.children)d.open=false;e.stopPropagation();}});
  // Opt-in trial on the drawn desktop. The canvas and HUD share one transform.
  function installDrawnFrame(view){
    const frame=view.el.querySelector('#gameContainer');
    const title=document.createElement('div'),grip=document.createElement('div');
    title.className='drawn-title';grip.className='drawn-grip';
    title.title=t('Verschieben · Doppelklick für Großansicht','Move · double-click for wide view');
    grip.title=t('Fenstergröße ändern','Resize window');
    frame.append(title,grip);
    let width,height;
    let layout=null,drag=null;
    function fit(){
      if(!layout)return;
      const scale=Math.min(layout.scale,innerWidth/width,innerHeight/height);
      layout={scale,x:Math.max(0,Math.min(layout.x,innerWidth-width*scale)),
        y:Math.max(0,Math.min(layout.y,innerHeight-height*scale))};
      frame.style.setProperty('--drawn-x',layout.x+'px');
      frame.style.setProperty('--drawn-y',layout.y+'px');
      frame.style.setProperty('--drawn-scale',scale);
      frame.classList.add('drawn-position');
    }
    function measure(){
      const rect=frame.getBoundingClientRect();
      width=frame.offsetWidth;height=frame.offsetHeight;
      // The archived HUD also owns the desktop icons and social windows.
      // Keep those on the desktop when transforming the cockpit.
      const desktop=frame.querySelector('#retroDesktop');
      if(desktop){const layer=document.createElement('div');layer.className='retro';view.el.prepend(layer);layer.append(desktop);}
      layout={x:rect.left,y:rect.top,scale:rect.width/width};
    }
    function onResize(){
      if(root.classList.contains('modern-wide')||!frame.isConnected)return;
      if(!layout){
        if(!frame.querySelector('#retroDesktop')||(frame.offsetWidth<=innerWidth&&frame.offsetHeight<=innerHeight))return;
        measure();
      }
      fit();
    }
    function start(e){
      if(e.button!==0||!view.playing)return;
      measure();
      drag={...layout,startX:e.clientX,startY:e.clientY,id:e.pointerId};
      e.currentTarget.setPointerCapture(e.pointerId);e.preventDefault();
    }
    function move(e){
      if(!drag||drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.startX,dy=e.clientY-drag.startY;
      if(e.currentTarget===title){layout.x=drag.x+dx;layout.y=drag.y+dy;}
      else{
        const delta=(dx*width+dy*height)/(width*width+height*height);
        layout.scale=Math.min(Math.max(.4,drag.scale+delta),(innerWidth-drag.x)/width,(innerHeight-drag.y)/height);
      }
      fit();
    }
    for(const handle of [title,grip]){
      handle.onpointerdown=start;handle.onpointermove=move;
      handle.onlostpointercapture=()=>{drag=null;};
    }
    title.ondblclick=()=>get('modern-wide').click();
    view.fitDrawn=onResize;
    window.addEventListener('resize',onResize);
    view.releaseDrawn=()=>window.removeEventListener('resize',onResize);
  }
  const proto=Hover.views.GameView.prototype,render=proto.render;
  proto.render=function(){
    const result=render.apply(this,arguments);
    if(this.options.retro&&!hoverMobile)(popup ? this.el : this.el.querySelector('#gameContainer'))?.append(bar);
    if(HoverPreferences.retroWindowMode==='drawn'&&!popup&&!window.HoverSeat&&!hoverMobile&&this.options.retro){api.setWideDefault(false);installDrawnFrame(this);}
    return result;
  };
  const readyGame=proto.onSoundAndGameReady;
  proto.onSoundAndGameReady=function(){
    const result=readyGame.apply(this,arguments);this.fitDrawn?.();return result;
  };
  const remove=proto.remove;
  proto.remove=function(){this.releaseDrawn?.();embedded?.close();return remove.apply(this,arguments);};
  if(!popup)return;
  async function begin(){
    let data;
    try{data=window.opener.HoverWindows.take(window);}catch(_){}
    if(!data){window.close();return;}
    root.classList.add('retro-game-window');
    document.title='Hover!';
    await HoverCrafts.ready;
    if(!api.menuIsRetro())get('modern-retro').click();
    if(data.mode==='race')api.startRace();
    fields.forEach((s,i)=>{const el=find(s),v=data.fields[i];if(el&&v!=null){if(el.type==='checkbox')el.checked=v;else el.value=v;}});
    api.setWideDefault(false);
    if(data.mode==='credits')return HoverCredits.start(true);
    if(data.mode==='battle')await HoverMaps.startBattle(true,data.arena);
    else if(data.mode==='race')get('race-launch').click();
    else await api.start(true);
  }
  const home=api.showHome;api.showHome=()=>{if(window.opener){window.close();return;}home();};
  function resize(){root.style.setProperty('--window-scale',Math.min(innerWidth/800,Math.max(1,innerHeight-23)/600));}
  resize();addEventListener('resize',resize);
  function ready(){if(!get('homeView')){setTimeout(ready,25);return;}begin().catch(e=>{message(e.message);});}
  ready();
})();
