/* Local pilots have independent keyboard and controller assignments. */
(function(){
 'use strict';
 const keys={forward:'ArrowUp',reverse:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',jump:'KeyA',placeWall:'KeyS',cloak:'KeyD',fire:'Space',map:'KeyM',pause:'Escape',wide:'KeyV',chase:'KeyC',fullscreen:'KeyF',recover:'KeyR'};
 const buttons={forward:12,reverse:13,left:14,right:15,jump:0,placeWall:2,cloak:1,fire:7,map:8,pause:9,recover:10};
 const keypad={forward:'Numpad8',reverse:'Numpad5',left:'Numpad4',right:'Numpad6',jump:'Numpad7',placeWall:'Numpad9',cloak:'Numpad1',fire:'Numpad0',map:'Numpad2',pause:'NumpadEnter',wide:'NumpadSubtract',chase:'NumpadAdd',fullscreen:'NumpadMultiply',recover:'Numpad3'};
 const allowed=/^(Key[A-Z]|Digit[0-9]|Numpad([0-9]|Enter|Add|Subtract|Multiply|Divide|Decimal)|Arrow(Up|Down|Left|Right)|Space|Escape|Tab|Enter|ShiftLeft|ShiftRight|ControlLeft)$/;
 function profile(raw,keys){const result={keys:{...keys},buttons:{...buttons}};for(const k of Object.keys(keys)){if(typeof raw?.keys?.[k]==='string'&&allowed.test(raw.keys[k]))result.keys[k]=raw.keys[k];if(k in buttons&&Number.isInteger(raw?.buttons?.[k])&&raw.buttons[k]>=0&&raw.buttons[k]<=16)result.buttons[k]=raw.buttons[k];}/* Older backups may already use the new default keys. Preserve existing assignments. */for(const action of ['wide','chase','fullscreen','recover'])if(!raw?.keys?.[action]&&Object.entries(result.keys).some(([k,v])=>k!==action&&v===result.keys[action]))result.keys[action]=Array.from('VCFGHJKLBNOPQRTUWXYZ',c=>'Key'+c).find(code=>!Object.values(result.keys).includes(code));if(raw?.buttons?.recover==null&&Object.entries(result.buttons).some(([k,v])=>k!=='recover'&&v===10))result.buttons.recover=Array.from({length:17},(_,i)=>i).find(i=>!Object.values(result.buttons).includes(i));if(new Set(Object.values(result.keys)).size!==Object.keys(keys).length||new Set(Object.values(result.buttons)).size!==Object.keys(buttons).length)throw Error(navigator.language.startsWith('de')?'Jede Taste darf nur einmal belegt sein.':'Each binding must be unique.');return result;}
 function validate(raw){return {...profile(raw,keys),player2:profile(raw?.player2,keypad)};}
 function load(){try{return validate(JSON.parse(localStorage.getItem('hover-bindings')));}catch(_){return validate({});}}
 window.HoverInputProfiles={keys,buttons,allowed,validate,load};
})();
