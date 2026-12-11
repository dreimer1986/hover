/* Remapping and DOM menu navigation, limited to the extended edition. */
(function(){
 'use strict';
 const api=HoverEnhanced,de=hoverLocale.lang==='de',t=(a,b)=>de?a:b;
 const {keys,buttons,validate,load,allowed}=HoverInputProfiles;
 const labels={mirror:t('Rückspiegel','Rear-view mirror'),recover:t('Rennen: zum Checkpoint','Race: reset to checkpoint'),forward:t('Vorwärts','Forward'),reverse:t('Rückwärts','Reverse'),left:t('Links','Left'),right:t('Rechts','Right'),jump:t('Sprung','Jump'),placeWall:t('Wand','Wall'),cloak:t('Tarnung','Cloak'),fire:t('Feuern','Fire'),map:t('Karte','Map'),pause:t('Pause / Menü','Pause / menu'),wide:t('Großansicht','Wide view'),chase:t('Außenansicht','Chase view'),fullscreen:t('Vollbild','Fullscreen')};
 let profiles=load(),activePilot=window.HoverSeat?.sharedKeyboard?1+HoverSeat.index:0,editing=activePilot;
 const profile=i=>i===1?profiles.sharedLeft:i===2?profiles.player2:profiles;
 let bindings=profile(activePilot);
 let capture=null,previous=[],lastNav=0,held=new Set();
 const section=document.createElement('details');section.id='hover-bindings';section.innerHTML=`<summary>${t('Tastenbelegung & Controller','Bindings & controller')}</summary><p>${t('Menüs: Steuerkreuz oder linker Stick · A bestätigen · B zurück. Bei Auswahllisten links/rechts ändern.','Menus: D-pad or left stick · A confirm · B back. Use left/right to change selections.')}</p><div class="binding-grid"></div><button type="button">${t('Belegung zurücksetzen','Reset bindings')}</button>`;
 document.querySelector('#hover-settings .preference-fields').after(section);
 const grid=section.querySelector('.binding-grid');
 const pilot=document.createElement('select'),preset=document.createElement('button'),padStatus=document.createElement('p');
 pilot.setAttribute('aria-label',t('Belegung bearbeiten','Edit pilot bindings'));
 [t('Einzelne Tastatur / Controller','Single keyboard / controller'),t('Gemeinsame Tastatur · Spieler 1','Shared keyboard · pilot 1'),t('Gemeinsame Tastatur · Spieler 2','Shared keyboard · pilot 2')].forEach((label,i)=>pilot.add(new Option(label,i)));
 pilot.value=editing;pilot.onchange=()=>{editing=Number(pilot.value);capture=null;render();};
 preset.type='button';preset.textContent='WASD';
 preset.onclick=()=>{const layout=profile(editing).keys;
   for(const [action,code] of Object.entries({forward:'KeyW',reverse:'KeyS',left:'KeyA',right:'KeyD'})){
     const other=Object.keys(layout).find(k=>layout[k]===code);
     if(other)layout[other]=layout[action];layout[action]=code;
   }
   save();
 };
 grid.before(pilot,preset,padStatus);

 function save(){localStorage.setItem('hover-bindings',JSON.stringify(profiles));render();}
 function assign(kind,action,value){const bindings=profile(editing);const other=Object.keys(bindings[kind]).find(k=>bindings[kind][k]===value);if(other)bindings[kind][other]=bindings[kind][action];bindings[kind][action]=value;capture=null;save();}
 function render(){const bindings=profile(editing);grid.replaceChildren();for(const action of Object.keys(keys)){const label=document.createElement('span');label.textContent=labels[action];grid.append(label);for(const kind of ['keys','buttons']){if(kind==='buttons'&&(editing!==0||!(action in buttons))){grid.append(document.createElement('span'));continue;}const b=document.createElement('button');b.textContent=(kind==='buttons'?'🎮 ':'')+bindings[kind][action];b.onclick=()=>{capture={kind,action};b.textContent=t('Taste drücken …','Press a button …');};grid.append(b);}}}
 section.querySelector(':scope > button:last-child').onclick=()=>{const fresh=validate({});if(editing===2)profiles.player2=fresh.player2;else if(editing===1)profiles.sharedLeft=fresh.sharedLeft;else Object.assign(profiles,{keys:fresh.keys,buttons:fresh.buttons});bindings=profile(activePilot);save();};
 window.HoverBindings={get values(){return bindings;},get all(){return profiles;},validate,replace(raw){profiles=validate(raw);bindings=profile(activePilot);save();},button(action){return bindings.buttons[action];}};
 const diagonalKeys={Home:['forward','left'],PageUp:['forward','right'],End:['reverse','left'],PageDown:['reverse','right']};
 const diagonals=new Set();
 function captureKey(e){
   if(capture?.kind!=='keys')return false;
   e.preventDefault();e.stopImmediatePropagation();
   if(allowed.test(e.code))assign('keys',capture.action,e.code);
   return true;
 }
 HoverBindings.mountEditor=form=>{
   const marker=document.createComment('pilot bindings');section.before(marker);
   form.append(section);
   const win=form.ownerDocument.defaultView;
   win.addEventListener('keydown',captureKey,true);
   win.addEventListener('pagehide',()=>{capture=null;marker.replaceWith(section);render();},{once:true});
 };
 window.addEventListener('keydown',e=>{
  if(captureKey(e))return;
  if(window.HoverSeat&&HoverSeat.input!=='keyboard'&&Hover.router.currentView?.playing)return;
  const view=Hover.router.currentView;
  if(e.code==='F3'&&view?.playing&&view.options?.retailHandling&&!view.options.gameId&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
    e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)api.toggleSettings();return;
  }
  if(e.altKey||e.ctrlKey||e.metaKey||!view?.playing||api.menuOpen||e.target.matches('input,select,textarea,button'))return;
  if(view.options?.retailHandling&&diagonalKeys[e.code]&&!window.HoverSeat){
    e.preventDefault();e.stopImmediatePropagation();diagonals.add(e.code);return;
  }
  const action=Object.keys(bindings.keys).find(k=>bindings.keys[k]===e.code);if(!action||(action==='recover'&&!view.el.classList.contains('race-view')))return;
  e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
  if(action==='mirror'){api.showMirror?.();return;}
  if(action==='recover'){window.HoverRace?.recover();return;}
  const viewButton={wide:'modern-wide',chase:'modern-camera',fullscreen:'modern-full'}[action];if(viewButton){document.getElementById(viewButton)?.click();return;}if(action==='map'){api.toggleMap();return;}if(action==='pause'){api.toggleSettings();return;}
  if(!api.mapOpen)held.add(action);
 },true);
 window.addEventListener('keyup',e=>{diagonals.delete(e.code);for(const k of Object.keys(bindings.keys))if(bindings.keys[k]===e.code)held.delete(k);},true);
 window.addEventListener('blur',()=>{held.clear();diagonals.clear();});
 const update=api.updateInput;
 api.updateInput=function(game,view){
  if(api.menuOpen||api.mapOpen||!view?.playing){held.clear();diagonals.clear();}
  for(const c of game?.craftControllers||[]){if(typeof c.onKey!=='function'||c.remapped)continue;c.remapped=true;c.onKey=function(){};const base=c.update;c.update=function(dt,passive){for(const k of Object.keys(keys))if(!['map','pause','wide','chase','fullscreen','recover','mirror'].includes(k))this[k]=held.has(k);for(const code of diagonals)for(const action of diagonalKeys[code])this[action]=true;const result=base.call(this,dt,passive);for(const k of ['jump','placeWall','cloak'])held.delete(k);return result;};}
  return update(game,view);
 };
 const keyboard=document.createElement('dialog');keyboard.className='hover-dialog';keyboard.id='controller-keyboard';keyboard.innerHTML='<output></output><div class="controller-keyboard-grid"></div>';document.body.append(keyboard);let target=null;
 function openKeyboard(input){target=input;keyboard.querySelector('output').textContent=input.value;keyboard.showModal();keyboard.querySelector('button').focus();}
 for(const char of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -_:/.' .split('').concat(['⌫','✓'])){const button=document.createElement('button');button.textContent=char===' '?t('Leer','Space'):char;button.onclick=()=>{if(char==='✓'){target.dispatchEvent(new Event('input',{bubbles:true}));target.dispatchEvent(new Event('change',{bubbles:true}));keyboard.close();target.focus();return;}target.value=char==='⌫'?target.value.slice(0,-1):(target.value+char).slice(0,target.maxLength>0?target.maxLength:200);keyboard.querySelector('output').textContent=target.value;};keyboard.querySelector('div').append(button);}
 api.navigateController=function(pad,view){
  const now=performance.now(),down=i=>!!pad.buttons[i]?.pressed,edge=i=>down(i)&&!previous[i];
  if(capture?.kind==='buttons')return true;
  if(api.mapOpen&&edge(1)){api.toggleMap();previous=pad.buttons.map(b=>b.pressed);return true;}
  const menu=api.menuOpen||!!document.querySelector('dialog[open]')||!view?.playing;
  if(menu){
   const scope=keyboard.open?keyboard:document.querySelector('dialog[open]')||document;
   const elements=[...scope.querySelectorAll('button,input,select,summary,a[href]')].filter(e=>!e.disabled&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
   let index=elements.indexOf(document.activeElement),vertical=down(13)||pad.axes[1]>.55?1:down(12)||pad.axes[1]<-.55?-1:0;
   const horizontal=down(15)||pad.axes[0]>.55?1:down(14)||pad.axes[0]<-.55?-1:0;
   if(now-lastNav>180&&(vertical||horizontal)){lastNav=now;const focused=elements[index];if(horizontal&&focused?.tagName==='SELECT'){focused.selectedIndex=Math.max(0,Math.min(focused.options.length-1,focused.selectedIndex+horizontal));focused.dispatchEvent(new Event('change'));}else if(horizontal&&focused?.type==='range'){horizontal>0?focused.stepUp():focused.stepDown();focused.dispatchEvent(new Event('input'));}else{index=(index+(vertical||horizontal)+elements.length)%elements.length;elements[index]?.focus();elements[index]?.scrollIntoView({block:'nearest'});}}
   if(edge(0)){const focused=document.activeElement;if(focused?.tagName==='SUMMARY')focused.parentElement.open=!focused.parentElement.open;else if(focused?.tagName==='SELECT'){focused.selectedIndex=(focused.selectedIndex+1)%focused.options.length;focused.dispatchEvent(new Event('change'));}else if(focused?.tagName==='INPUT'&&['text','url','number'].includes(focused.type)){openKeyboard(focused);}else focused?.click?.();}
   if(edge(1)){if(keyboard.open)keyboard.close();else if(api.menuOpen)api.toggleSettings();else if(api.sectionOpen)api.closeSection();}
  }else if(edge(bindings.buttons.mirror))api.showMirror?.();else if(edge(bindings.buttons.recover))window.HoverRace?.recover();else if(edge(bindings.buttons.pause))api.toggleSettings();
  previous=pad.buttons.map(b=>b.pressed);return menu;
 };
 // Capture from the physical pad used for this assignment, including a second pad.
 let edges=new Map();
 function listenPads(){
   if(!section.open||section.closest('dialog')?.open===false){edges.clear();return;}
   const pads=Array.from(section.ownerDocument.defaultView.navigator.getGamepads?.()||[]).filter(p=>p?.connected);
   const names=pads.map(p=>p.id).join(' · ');
   const status=names||t('Zum Erkennen eine Taste am Controller drücken.','Press a controller button to detect it.');
   if(padStatus.textContent!==status)padStatus.textContent=status;
   for(const pad of pads){
     const down=pad.buttons.map(b=>b.pressed),last=edges.get(pad.index)||[];
     const i=down.findIndex((v,i)=>v&&!last[i]);edges.set(pad.index,down);
     if(capture?.kind==='buttons'&&i>=0&&i<=16)assign('buttons',capture.action,i);
   }
 }
 setInterval(listenPads,80);
 window.addEventListener('storage',e=>{if(e.key==='hover-bindings'){profiles=load();bindings=profile(activePilot);held.clear();render();}});
 document.getElementById('hover-settings').addEventListener('close',()=>{capture=null;render();});
 render();
})();
