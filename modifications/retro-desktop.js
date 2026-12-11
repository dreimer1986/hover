/* The detached Retro desktop borrows its artwork from the archived game. */
(function(){
  'use strict';
  const t=(de,en)=>hoverLocale.lang==='de'?de:en;
  const titles={
    original:'Hover! Theme',arena:'Intergalactic Odyssey',castle:'Hot Roadway (Remake)',
    freight:'Biological Weapon',gardens:'Acción (Merodeador Nocturno)',menu:'Circuit Punk Game Menu',
    'menu-retro':'Grid Select',neon:'Neon Sign Circuit',sewer:'Darkness Road (Remake)',
    skyline:'Sky Blue Street',switchback:'Fever Stadium',tidal:'Strange Factory'
  };
  function share(doc,service){
    const wrapper=document.createElement('template');wrapper.innerHTML=Hover.templates.retroHud({});
    const wizard=doc.importNode(wrapper.content.querySelector('#socialWizard'),true);
    doc.body.className='retro desktop-social';doc.body.append(wizard);
    const input=wizard.querySelector('textarea');input.setAttribute('aria-label',t('Nachricht','Message'));
    function step(n){wizard.className=service+' step'+n;if(n===2)input.focus();}
    step(1);
    function control(name,label,action){
      const el=doc.getElementById('socialWizardButton'+name);
      el.setAttribute('role','button');el.setAttribute('aria-label',label);
      el.onclick=action;el.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();el.click();}};
    }
    const close=()=>doc.defaultView.close();
    control('Cancel',t('Abbrechen','Cancel'),close);
    control('Back',t('Zurück','Back'),()=>wizard.classList.contains('step2')?step(1):close());
    control('Next',t('Weiter','Next'),()=>step(2));
    control('Finish',t('Teilen','Share'),()=>{
      const url=new URL(service==='twitter'?'https://twitter.com/intent/tweet':'https://www.facebook.com/sharer/sharer.php');
      const site='https://dreimer1986.github.io/hover/';
      url.searchParams.set(service==='twitter'?'url':'u',site);
      url.searchParams.set(service==='twitter'?'text':'quote',input.value);
      // The service opens its own composer. Only the player submits the post.
      const link=doc.createElement('a');link.href=url.href;link.rel='noreferrer';doc.defaultView.opener=null;link.click();
    });
  }
  async function explore(doc,restart,canRestart){
    doc.body.className='retro-explorer';
    function element(tag,text){const el=doc.createElement(tag);if(text!=null)el.textContent=text;return el;}
    const files=[],urls=[];
    let closed=false;
    doc.defaultView.addEventListener('pagehide',()=>{closed=true;urls.forEach(url=>URL.revokeObjectURL(url));});
    const toolbar=element('header'),filter=element('select'),icons=element('button',t('Symbole','Icons')),details=element('button',t('Details','Details'));
    filter.setAttribute('aria-label',t('Dateityp','File type'));
    toolbar.append(element('b','HOVER (D:)'),filter,icons,details);
    const main=element('main'),status=element('footer',t('Lese Laufwerk …','Reading drive …'));
    doc.body.append(toolbar,main,status);
    const types={app:t('Anwendung','Application'),music:t('Musik','Music'),craft:t('Schiff','Craft'),geometry:t('Geometrie','Geometry'),
      credits:t('Textdatei','Text file'),map:t('Karte','Map'),ghost:t('Geisterfahrt','Ghost run'),config:t('Sicherung','Backup'),addon:'Tiled Add-on'};
    files.push({name:'hover.exe',type:'app',size:null});
    const response=await fetch('desktop-files.json');
    if(!response.ok)throw Error('HOVER (D:) · '+response.status);
    const manifest=await response.json();
    for(const [path,size] of Object.entries(manifest)){
      let name=path.split('/').pop(),type='map';
      if(name.endsWith('.m4a')){
        const key=path.startsWith('../')?'original':name.slice(0,-4),final=key.endsWith('-final');
        name=titles[final?key.slice(0,-6):key]+(final?' – Final Lap':'')+'.m4a';type='music';
      }else if(path.startsWith('tiled/'))type='addon';
      else if(name==='Music credits.txt')type='credits';
      files.push({name,type,size,href:new URL(path,location.href).href});
    }
    await Promise.all([HoverCrafts.ready,HoverMaps.ready]);
    const ghosts=await HoverGhosts.list().catch(()=>[]);
    if(closed)return;
    function local(name,type,content){
      const blob=new Blob([content],{type:'application/json'});
      const href=URL.createObjectURL(blob);urls.push(href);files.push({name,type,size:blob.size,href});
    }
    for(const e of HoverCrafts.list()){
      local(e.name+'.hovercraft.json','craft',e.json);
      local(e.name+'.js','geometry',JSON.stringify(e.data.geometry));
    }
    for(const e of HoverMaps.list())local(e.data.name+'.hovermap.json','map',e.json);
    for(const {data:r,key} of ghosts)local(key.replace(/[\\/:*?"<>|]/g,'-')+'.ghost.json','ghost',JSON.stringify(r));
    local('Hover-library.json','config',JSON.stringify(HoverEnhanced.libraryBackup()));
    const collator=new Intl.Collator(hoverLocale.lang,{numeric:true});
    files.sort((a,b)=>collator.compare(types[a.type],types[b.type])||collator.compare(a.name,b.name));
    for(const [key,name] of [['',t('Alle Dateien','All files')],...Object.entries(types)]){
      const opt=element('option',name);opt.value=key;filter.append(opt);
    }
    let detailed=false;
    function draw(){
      main.replaceChildren();const visible=files.filter(f=>!filter.value||f.type===filter.value);
      icons.setAttribute('aria-pressed',String(!detailed));details.setAttribute('aria-pressed',String(detailed));
      const list=element(detailed?'table':'div');list.className=detailed?'file-details':'file-icons';main.append(list);
      if(detailed){const head=list.createTHead().insertRow();for(const title of ['Name',t('Größe','Size'),t('Geändert','Modified'),t('Typ','Type')])head.append(element('th',title));}
      const rows=detailed?list.createTBody():null;
      for(const file of visible){
        const link=element('a'),icon=element('i',({app:'',credits:'',music:'♫',craft:'▲',map:'▦',geometry:'◇',ghost:'◷',config:'⚙',addon:'+'})[file.type]);
        icon.className=file.type;icon.setAttribute('aria-hidden','true');
        link.append(icon,element('span',file.name));link.title=file.name;
        if(file.type==='app'){
          link.href='#hover';link.setAttribute('aria-disabled',String(!canRestart));
          link.onclick=e=>{e.preventDefault();if(canRestart)restart();};
          if(!canRestart)link.title=t('Neustart im Einzelspieler','Restart in single player');
        }else{link.download=file.name;link.href=file.href;}
        if(detailed){
          const row=rows.insertRow();row.insertCell().append(link);
          row.insertCell().textContent=file.size==null?'—':file.size.toLocaleString(hoverLocale.lang)+' B';
          row.insertCell().textContent=t('24.08.1995','Aug 24, 1995');row.insertCell().textContent=types[file.type];
        }else list.append(link);
      }
      status.textContent=visible.length+' '+t('Dateien','files');
    }
    icons.onclick=()=>{detailed=false;draw();};details.onclick=()=>{detailed=true;draw();};filter.onchange=draw;draw();
  }
  window.HoverDesktopFiles={explore,share};
})();
