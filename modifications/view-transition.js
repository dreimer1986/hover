/* Each game owns the engine's shared WebGL buffers until its view is removed. */
(()=>{
  const proto=Hover.views.GameView.prototype,initialize=proto.initialize;
  proto.initialize=function(){
    const old=Hover.router.currentView;
    if(old instanceof Hover.views.GameView){
      old.$el.stop(true);
      old.remove();
      Hover.router.currentView=null;
    }
    // The engine appends Retro drone sprites and Modern glow textures on
    // every load. Each world must start with its own list.
    Hover.Editor.schemeLoader.extras.length=0;
    return initialize.apply(this,arguments);
  };
  const manager=Hover.transitionManager,transition=manager.transition;
  manager.transition=function(old,next){
    // Leaving for the menu must finish cleanup before a quick relaunch.
    // The router has already installed next as current at this point.
    if(old instanceof Hover.views.GameView){
      old.$el.stop(true);
      old.remove();
      old=null;
    }
    document.body.classList.toggle('view-retro',!!next.options?.retro&&next instanceof Hover.views.GameView);
    return transition.call(this,old,next);
  };
})();
