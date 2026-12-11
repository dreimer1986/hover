/* Extended edition preferences and real single-player pause. */
(function () {
 'use strict';
 const api=HoverEnhanced,de=hoverLocale.lang==='de',t=(a,b)=>de?a:b;
 const layoutDefaults={mobileWide:true,mobileTouch:true,desktopWide:true,desktopTouch:false};
 const device=hoverMobile?'mobile':'desktop';
 const wideKey=device+'Wide',touchKey=device+'Touch';
 const defaults={...layoutDefaults,music:1,engine:1,effects:1,hud:1,camera:430,touchSize:1,touchOpacity:.85,deadzone:.18,sensitivity:1};
 let values;try{values=JSON.parse(localStorage.getItem('hover-preferences')||'{}');}catch(_){values={};}
 const ranges={music:[0,1],engine:[0,1],effects:[0,1],hud:[.65,1.4],camera:[240,900],touchSize:[.7,1.3],touchOpacity:[.25,1],deadzone:[.05,.5],sensitivity:[.5,2]};
 function validate(raw){const result={};for(const [key,value]of Object.entries(defaults)){if(key in layoutDefaults){result[key]=typeof raw?.[key]==='boolean'?raw[key]:value;continue;}const n=Number(raw?.[key]);result[key]=Number.isFinite(n)?Math.max(ranges[key][0],Math.min(ranges[key][1],n)):value;}result.retailHandling=raw?.retailHandling===true;result.retroWindowMode=['classic','drawn','browser'].includes(raw?.retroWindowMode)?raw.retroWindowMode:raw?.retroWindows===true?'browser':null;return result;}
 values=validate(values);
 function retroWindowMode(){return values.retroWindowMode||(new URLSearchParams(location.search).get('desktop')==='window'?'drawn':'classic');}
 const prefs=window.HoverPreferences={get retroWindowMode(){return retroWindowMode();},get values(){return values;},defaults,validate,replace(raw){values=validate(raw);save();render();applyStartLayout();}};
 const dialog=document.createElement('dialog');dialog.id='hover-settings';dialog.className='hover-dialog';
 dialog.innerHTML=`<h2>${t('Pause & Einstellungen','Pause & settings')}</h2><p id="pause-explanation"></p><div class="preference-fields"></div><div class="preference-buttons"><button data-command="resume">OK</button><button data-command="reset">${t('Standardwerte','Restore defaults')}</button><button data-command="home">${t('Partie verlassen','Leave match')}</button></div>`;
 document.body.appendChild(dialog);
 const labels={music:t('Musik','Music'),engine:t('Motor','Engine'),effects:t('Effekte','Effects'),hud:t('HUD-Größe','HUD size'),camera:t('Außenkamera-Abstand','Chase camera distance'),touchSize:t('Touch-Größe','Touch size'),touchOpacity:t('Touch-Deckkraft','Touch opacity'),deadzone:t('Stick-Totzone','Stick dead zone'),sensitivity:t('Stick-Empfindlichkeit','Stick sensitivity')};
 const startLayout=document.createElement('fieldset');
 startLayout.className='start-layout';
 const legend=document.createElement('legend');
 legend.textContent=hoverMobile?t('Beim Start auf diesem Mobilgerät','On startup on this mobile device'):t('Beim Start auf diesem PC','On startup on this computer');
 startLayout.append(legend);
 const drivingLabel=document.createElement('label'),driving=document.createElement('select');
 driving.id='solo-driving';
 driving.add(new Option('Web 2013','web'));driving.add(new Option('Windows 1995','1995'));
 drivingLabel.append(t('Fahrwerte der Originalschiffe · nächste Einzelspielerpartie','Original craft handling · next solo game'),driving);
 driving.onchange=()=>{values.retailHandling=driving.value==='1995';save();window.dispatchEvent(new Event('hover-driving-changed'));};
 startLayout.append(drivingLabel);
 for(const [key,text] of [[wideKey,t('Großansicht','Wide view')],[touchKey,t('Touch-Steuerung','Touch controls')]]){
  const label=document.createElement('label'),input=document.createElement('input');
  input.type='checkbox';input.dataset.startLayout=key;
  input.onchange=()=>{
   values[key]=input.checked;save();
   if(key===touchKey)api.setTouchDefault(input.checked);
  };
  label.append(input,document.createTextNode(text));startLayout.append(label);
 }
 dialog.querySelector('.preference-fields').before(startLayout);
 function wideLocked(){return !hoverMobile && api.menuIsRetro() && retroWindowMode()!=='classic' && !document.documentElement.classList.contains('retro-game-window');}
 function syncWide(){const input=startLayout.querySelector('[data-start-layout="'+wideKey+'"]');input.disabled=wideLocked();input.checked=!input.disabled && values[wideKey];}
 function applyStartLayout(){syncWide();if(!dialog.open)api.setWideDefault(!wideLocked() && values[wideKey]);api.setTouchDefault(values[touchKey]);}
 api.onMenuTheme(applyStartLayout);
 for(const key of Object.keys(ranges)){const label=document.createElement('label');const title=document.createElement('span');title.textContent=labels[key];label.append(title);const input=document.createElement('input');input.type='range';input.min=ranges[key][0];input.max=ranges[key][1];input.step=key==='camera'?10:.01;input.dataset.preference=key;const output=document.createElement('output');input.oninput=()=>{values[key]=Number(input.value);output.value=input.value;save();};label.append(input,output);dialog.querySelector('.preference-fields').append(label);}
 function apply(){const s=document.documentElement.style;s.setProperty('--preference-hud',values.hud);s.setProperty('--touch-size',values.touchSize);s.setProperty('--touch-opacity',values.touchOpacity);window.HoverAudio?.setVolumes?.(values);window.dispatchEvent(new Event('resize'));}
 function save(){localStorage.setItem('hover-preferences',JSON.stringify(values));apply();}
 function render(){const profile=values.retailHandling?'1995':'web';if(driving.value!==profile){driving.value=profile;window.dispatchEvent(new Event('hover-driving-changed'));}for(const input of startLayout.querySelectorAll('input'))input.checked=values[input.dataset.startLayout];syncWide();const mode=document.getElementById('retro-window-mode');if(mode)mode.value=retroWindowMode();dialog.querySelectorAll('[data-preference]').forEach(el=>{el.value=values[el.dataset.preference];el.nextElementSibling.value=el.value;});apply();}
 let pausedView=null,previousFocus=null,openedWide;
 function clearControls(game){for(const c of game?.craftControllers||[]){for(const k of ['forward','reverse','left','right','fire','jump','cloak','placeWall','hudZoomIn','hudZoomOut'])c[k]=false;c.turn=c.engine=0;}}
 function close(){if(!dialog.open)return;dialog.close();if(!Hover.router.currentView?.playing||openedWide!==values[wideKey])applyStartLayout();api.menuOpen=false;document.documentElement.classList.remove('settings-open');if(pausedView?.game){pausedView.game.clock.getDelta();clearControls(pausedView.game);}pausedView=null;api.resetInput?.();window.HoverAudio?.setPaused?.(false);previousFocus?.focus?.();}
 function open(){if(window.HoverWindows?.externalSettings())return;if(dialog.open)return;openedWide=values[wideKey];previousFocus=document.activeElement;const v=Hover.router.currentView;clearControls(v?.game);api.menuOpen=true;pausedView=v?.playing&&!v.options.gameId?v:null;document.getElementById('pause-explanation').textContent=v?.playing?(pausedView?t('Spiel pausiert.','Game paused.'):t('Multiplayer läuft weiter.','Multiplayer continues running.')):t('Einstellungen werden auf diesem Gerät gespeichert.','Settings are saved on this device.');document.documentElement.classList.add('settings-open');HoverAudio?.setPaused?.(!!pausedView);dialog.showModal();dialog.querySelector('[data-command=resume]').focus();}
 api.toggleSettings=()=>dialog.open?close():open();api.isPaused=game=>!!pausedView&&pausedView.game===game;
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 dialog.querySelector('[data-command=resume]').onclick=close;
 dialog.querySelector('[data-command=reset]').onclick=()=>prefs.replace(defaults);
 dialog.querySelector('[data-command=home]').onclick=async()=>{close();if(window.HoverMultiplayer?.room)await HoverMultiplayer.leave();api.showHome();};
 const button=document.createElement('button');button.id='modern-settings';button.textContent=t('Einstellungen','Settings');button.onclick=open;document.getElementById('modern-toolbar').append(button);
 document.getElementById('modern-menu').onclick=open;
 window.addEventListener('keydown',e=>{if(e.code===(window.HoverBindings?.values.keys.pause||'Escape')&&!api.mapOpen&&!document.querySelector('dialog[open]')&&Hover.router.currentView?.playing){e.preventDefault();e.stopImmediatePropagation();open();}},true);
 const ready=Hover.views.GameView.prototype.onSoundAndGameReady;
 Hover.views.GameView.prototype.onSoundAndGameReady=function(){const game=this.game,frame=game.runFrame;game.runFrame=function(){if(api.isPaused(this)){this.clock.getDelta();return;}return frame.call(this);};return ready.call(this);};
 const remove=Hover.views.GameView.prototype.remove;Hover.views.GameView.prototype.remove=function(){close();return remove.call(this);};
 document.addEventListener('visibilitychange',()=>{const v=Hover.router.currentView;if(document.hidden&&!window.HoverWindows?.hasTool&&v?.playing&&!v.options.gameId)open();});
 window.addEventListener('storage',e=>{
  if(e.key==='hover-preferences'){
   try{values=validate(JSON.parse(e.newValue));render();}catch(_){}
  }
 });
 render();applyStartLayout();
})();
