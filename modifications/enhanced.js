/* Extended edition integration. Preserved release scripts are never rewritten. */
(function () {
  'use strict';
  const de = hoverLocale.lang === 'de', t = (a,b) => de ? a : b;
  const api = window.HoverEnhanced = {levelUnlocked:sessionStorage.getItem('hover-levels')==='1'};
  const $ = id => document.getElementById(id) || (api.controls && api.controls.get(id));
  api.showHome = () => { Hover.router.navigate('',{trigger:false}); if(Hover.router.currentView?.id!=='homeView')Hover.router.home(); };
  let launching=false;
  api.launchSolo=async mode=>{
    if(launching||window.HoverMultiplayer?.room)return;
    launching=true;
    try{await (mode==='race'?api.startRace():api.startBattle());}
    catch(error){$('enhanced-unlock-message').textContent=error.message;}
    finally{launching=false;}
  };
  // Keep the original selectors alive when Backbone replaces the home view.
  const modeControls=new Map();
  api.registerHomeMode=(buttonId,map,items)=>{
    const select=map.querySelector('select'),key='hover-solo-map-'+buttonId;
    const saved=sessionStorage.getItem(key);
    if([...select.options].some(option=>option.value===saved))select.value=saved;
    select.addEventListener('change',()=>sessionStorage.setItem(key,select.value));
    modeControls.set(buttonId,{map,items});
    layoutModes();
  };
  function layoutModes(buttons=document.getElementById('homeButtons')){
    const options=$('solo-options');
    if(!buttons||!options)return;
    for(const [id,{map,items}] of modeControls){
      const button=$(id);
      if(!buttons.contains(button))continue;
      let group=button.parentElement;
      if(group===buttons){
        group=document.createElement('div');group.className='solo-mode';
        button.before(group);group.append(button);
      }
      if(items){group.append(items);const cup=items.querySelector('#race-cup');if(cup)cup.parentElement.hidden=api.levelUnlocked;}
      if(api.levelUnlocked)group.append(map);
      else if(id!=='modern-play')options.querySelector('div').append(map);
      map.hidden=!api.levelUnlocked;
    }
  }
  async function unlock() {
    api.levelUnlocked = !api.levelUnlocked;
    const enabled=api.levelUnlocked;sessionStorage.setItem('hover-levels',enabled?'1':'0');
    $('enhanced-level-control').hidden = !enabled;
    layoutModes();
    $('enhanced-unlock-message').textContent = enabled?t('Levelauswahl freigeschaltet!','Level select unlocked!'):t('Levelauswahl gesperrt. Start bei Karte 1.','Level select locked. Start on map 1.');
    if (window.HoverAudio) {
      HoverAudio.unlock();
      Hover.retro = false;
      await new Promise(resolve => Hover.audio.loadSounds(resolve));
      Hover.audio.getSound(enabled?'GAMEOVR':'WINLEVEL').stop();
      HoverAudio.playCue(enabled?'WINLEVEL':'GAMEOVR');
    }
  }
  const home = Hover.views.HomeView.prototype, render = home.render, remove = home.remove;
  home.render = function () {
    render.call(this);
    const content=this.el.querySelector('#homeContent'), title=this.el.querySelector('#homeTitle');
    const hole=document.createElement('button');hole.id='enhanced-unlock';hole.type='button';
    hole.setAttribute('aria-label','Hover!');
    hole.addEventListener('click',unlock);title.appendChild(hole);
    const buttons=this.el.querySelector('#homeButtons');buttons.replaceChildren();
    for(const id of ['modern-play','enhanced-race','enhanced-battle','enhanced-multiplayer','modern-retro'])buttons.appendChild($(id));
    $('enhanced-battle').onclick=()=>api.launchSolo('battle');
    $('enhanced-race').onclick=()=>api.launchSolo('race');
    content.appendChild($('modern-launcher'));
    api.installPreview?.();
    $('modern-launcher').hidden=false;
    if(!modeControls.has('modern-play'))api.registerHomeMode('modern-play',$('enhanced-level-control'));
    $('enhanced-level-control').hidden=!api.levelUnlocked;
    this.el.querySelector('#homeIE').setAttribute('aria-hidden','true');
    $('enhanced-multiplayer').onclick=()=>{
      const panel=$('mp-panel'); panel.hidden=!panel.hidden;
      if(!panel.hidden){panel.open=true;panel.scrollIntoView({block:'nearest'});}
    };
    content.addEventListener('touchmove',e=>e.stopPropagation(),{passive:true});
    content.addEventListener('keydown', e=>{if(e.target.matches('input,select'))e.stopPropagation();});
    if (new URLSearchParams(location.search).has('room') || window.HoverMultiplayer?.room) {
      const panel=$('mp-panel');if(panel){panel.hidden=false;panel.open=true;}
    }
    api.installHome?.(this.el);
    layoutModes(buttons);
    return this;
  };
  home.remove=function(){
    for(const [id,{map,items}] of modeControls){
      if(this.el.contains(map))(id==='modern-play'?$('enhanced-single-options'):$('solo-options').querySelector('div')).append(map);
      if(items&&this.el.contains(items))$('solo-options').append(items);
    }
    // Keep reusable controls alive when the archived router removes this view.
    for(const id of ['modern-play','enhanced-race','enhanced-battle','enhanced-multiplayer','modern-retro','modern-launcher']) {
      const el=$(id); if(el&&this.el.contains(el))api.ui.appendChild(el);
    }
    return remove.call(this);
  };
  // Preserve the original secret keyboard entry as an alternative to the button.
  Hover.Router.prototype.retro=function(){api.start(true);};
  const view=Hover.views.GameView.prototype, ready=view.onSoundAndGameReady, dispose=view.remove;
  const initialize=view.initialize;
  view.initialize=function(){
    const result=initialize.call(this);
    if(!this.options.gameId&&this.options.soloBots===false)this.game.spawnDrones=()=>{};
    return result;
  };
  view.onSoundAndGameReady=function(){
    if(!this.options.gameId&&!this.enhancedFlagsPrepared){
      this.enhancedFlagsPrepared=true;
      const count=Math.max(3,Math.min(6,Number(this.options.flagCount)||3)),world=this.game.world;
      for(const flag of world.flags)flag.remove();world.flags=[];
      HoverFlagPlacement.select(world.getFlagLocations(),count).forEach(f=>world.spawnFlag(f));
    }
    ready.call(this);
  };
  function flagResult(view){
    const flags=view.game.world.flags;
    if(!flags.length||view.el.querySelector('.flag-result'))return;
    const el=document.createElement('p');el.className='flag-result';
    el.textContent=['red','blue'].map(enemy=>{
      const targets=flags.filter(f=>f.team===enemy);
      const team=enemy==='blue'?t('Rot','Red'):t('Blau','Blue');
      return team+' '+targets.filter(f=>f.captured).length+'/'+targets.length;
    }).join(' · ');
    view.el.querySelector('#hud').append(el);
  }
  view.onGameWon=function(){
    if(this.options.gameId)return; // The server owns multiplayer round outcomes.
    this.stopGame();
    flagResult(this);
    const next=this.mazeIndex+1, last=next>=this.mazeIds.length;
    const flagSeries=[...(this.options.flagSeries||[]),HoverResults.flagsLevel(this)];
    if(last){this.gameMessageView.showMessage(this.gameMessageView.messageTypes.GAME_WON,()=>{});
      HoverResults.flagFinal(this,flagSeries);return;}
    let advanced=false;
    const advance=()=>{
      if(advanced||Hover.router.currentView!==this)return;advanced=true;clearTimeout(this.enhancedAdvance);
      Hover.router.setCurrentView(new Hover.views.GameView({...this.options,mazeId:this.mazeIds[next],flagSeries}));
    };
    this.gameMessageView.showMessage(this.gameMessageView.messageTypes.LEVEL_WON,advance);
    const hint=document.createElement('p');hint.className='enhanced-next';hint.textContent=t('Nächste Karte startet in 4 Sekunden …','Next map starts in 4 seconds …');this.el.appendChild(hint);
    this.enhancedAdvance=setTimeout(advance,4000);
  };
  view.onGameLost=function(){
    if(this.options.gameId)return;
    flagResult(this);
    this.stopGame();
    this.gameMessageView.showMessage(this.gameMessageView.messageTypes.LEVEL_LOST,()=>{});
    HoverResults.flagFinal(this,[...(this.options.flagSeries||[]),HoverResults.flagsLevel(this)],
      ()=>Hover.router.setCurrentView(new Hover.views.GameView(Object.assign({},this.options))));
  };
  view.remove=function(){clearTimeout(this.enhancedAdvance);return dispose.call(this);};
  api.fitRetroFlags=function(game,wide){
    if(!Hover.retro||!game.craft?.hud||!game.world.flags.length)return;
    const hud=game.craft.hud,canvas=hud.flagCounts;if(!canvas)return;
    const count=Math.max(...['red','blue'].map(team=>game.world.flags.filter(f=>f.team===team).length));
    if(!hud.enhancedFlagDraw){
      hud.enhancedFlagDraw=true;
      canvas.closest('#hud').dataset.flagTitle=t('Flaggenjagd','Flag hunt');
      hud.drawFlags=function(color,captured,total){
        const tex=Hover.Editor.schemeLoader.getTexture('flags').image,ctx=canvas.getContext('2d');
        const pos={redfalse:.75,redtrue:0,bluefalse:.5,bluetrue:.25},w=25,h=25;
        for(let i=0;i<total;i++)ctx.drawImage(tex,pos[color+(i<captured)]*tex.width,0,tex.width/4,tex.height,i*w,color==='blue'?0:h,w,h);
      };
    }
    if(canvas.width!==count*25||canvas.height!==50){canvas.width=count*25;canvas.height=50;}
    canvas.style.setProperty('width',count*25+'px','important');canvas.style.setProperty('height','50px','important');
  };
})();
