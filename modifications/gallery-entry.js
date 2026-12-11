/* A separate visit leaves the current menu, ship and campaign in place. */
(()=>{
  const sequence='ibmab';
  let matched=0,dialog;
  function reset(){matched=0;}
  addEventListener('blur',reset);
  addEventListener('keyup',event=>{if(!event.ctrlKey)reset();},true);
  addEventListener('keydown',event=>{
    if(dialog||event.repeat)return;
    if(!event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||
       Hover.router?.currentView?.id!=='homeView'||HoverEnhanced.sectionOpen||
       window.HoverWindows?.desktopActive||document.querySelector('dialog[open]')||
       event.target.closest?.('input,textarea,select,[contenteditable=true]')){
      reset();return;
    }
    const key=event.key.toLowerCase();
    if(key!==sequence[matched])matched=0;
    if(key!==sequence[matched])return;
    event.preventDefault();event.stopImmediatePropagation();
    if(++matched!==sequence.length)return;
    reset();
    const previous=document.activeElement;
    dialog=document.createElement('dialog');dialog.id='credits-visit';
    const frame=document.createElement('iframe');frame.title='Hover! · Credits';
    frame.src='gallery/?mode='+(HoverEnhanced.menuIsRetro()?'retro':'modern');dialog.append(frame);document.body.append(dialog);
    dialog.onclose=()=>{dialog.remove();dialog=null;previous?.focus();};
    frame.onload=()=>frame.contentWindow.focus();
    dialog.showModal();
  },true);
})();
