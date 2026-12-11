'use strict';
const t = (de, en) => (navigator.language.toLowerCase().startsWith('de') ? de : en);
const seats = document.querySelector('#seats'),
  screens = document.querySelector('#screens'),
  dialog = document.querySelector('dialog');
document.documentElement.lang = t('de', 'en');
const inputs = [
  ['keyboard', t('Tastatur', 'Keyboard')],
  ['touch', 'Touch'],

];
for (let i = 0; i < 2; i++) {
  const field = document.createElement('fieldset'),
    legend = document.createElement('legend'),
    name = document.createElement('input'),
    device = document.createElement('select');
  legend.textContent = t('Pilot ', 'Pilot ') + (i + 1);
  name.maxLength = 24;
  name.required = true;
  name.value = legend.textContent;
  name.setAttribute('aria-label', t('Name', 'Name'));
  for (const [key, label] of inputs) device.add(new Option(label, key));
  device.value = i ? 'keyboard' : matchMedia('(pointer:coarse)').matches ? 'touch' : 'keyboard';
  device.setAttribute('aria-label', t('Eingabegerät', 'Input device'));
  field.append(legend, name, device);
  seats.append(field);
}
const devices = document.createElement('p');
seats.after(devices);
function describePads() {
  const pads = Array.from(navigator.getGamepads?.() || []).filter(
    (p) => p?.connected && p.mapping === 'standard',
  );
  const selectors=Array.from(seats.querySelectorAll('select'));
  for(const [i,select] of selectors.entries()){
    for(const option of [...select.options]){
      if(/^\d+$/.test(option.value)&&!pads.some(p=>String(p.index)===option.value))option.remove();
    }
    for(const pad of pads){
      if(![...select.options].some(o=>o.value===String(pad.index)))select.add(new Option('Controller '+(pad.index+1)+' · '+pad.id,pad.index));
    }
    if(!select.dataset.initialized&&i===1&&pads.length)select.value=String(pads[0].index);
    select.dataset.initialized='1';
  }
  const label = pads.length
    ? pads.map((p) => 'Controller ' + (p.index + 1) + ' · ' + p.id).join(' / ')
    : t(
        'Controller verbinden und eine Taste darauf drücken.',
        'Connect a controller and press a button on it.',
      );
  if (devices.textContent !== label) devices.textContent = label;
}
seats.addEventListener('change',event=>{
  const selected=event.target;
  if(selected.tagName==='SELECT'&&/^\d+$/.test(selected.value)){
    for(const other of seats.querySelectorAll('select'))
      if(other!==selected&&other.value===selected.value)other.value='keyboard';
  }
  describePads();
});
describePads();
setInterval(describePads, 650);
document.querySelector('#start').textContent = t('Zur Lobby', 'Open lobby');
dialog.querySelector('button').textContent = t('Weiter', 'Continue');
dialog.querySelector('button').onclick = () => dialog.close();
dialog.addEventListener('close', () => {
  const i = window.splitAssignments.findIndex((p) => p.input === 'keyboard');
  if (i >= 0) frames[i]?.focus();
});
const shown = new Set();
window.hasPodium = (key) => shown.has(key);
window.devicePodium = (card, key) => {
  if (shown.has(key)) return;
  shown.add(key);
  dialog.querySelector('div').replaceChildren(card);
  if (!dialog.open) dialog.showModal();
};
window.splitAssignments = [];
document.querySelector('form').onsubmit = (e) => {
  e.preventDefault();
  const people = Array.from(seats.children, (f) => ({
    name: f.querySelector('input').value.trim(),
    input: f.querySelector('select').value,
  }));
  if (people.some((p) => !p.name) || (people[0].input === people[1].input && !['touch','keyboard'].includes(people[0].input))) {
    document.querySelector('output').textContent = t(
      'Zwei Namen und getrennte Eingabegeräte wählen.',
      'Choose two names and separate input devices.',
    );
    return;
  }
  if(people.every(p=>p.input==='keyboard')){
    people.forEach(p=>p.sharedKeyboard=true);
    const {sharedLeft,player2}=HoverInputProfiles.load(),overlap=Object.values(sharedLeft.keys).filter(k=>Object.values(player2.keys).includes(k));
    if(overlap.length){
      document.querySelector('output').textContent=t('Doppelt belegte Tasten in den Einstellungen ändern: ','Change overlapping bindings in Settings: ')+overlap.join(', ');
      return;
    }
  }
  window.splitAssignments = people;
  document.querySelector('main').hidden = true;
  screens.hidden = false;
  for (const [i, p] of people.entries()) {
    const frame = document.createElement('iframe'),
      url = new URL('./', location.href);
    url.search = location.search;
    url.searchParams.set('seat', i);
    frame.src = url;
    frame.title = p.name;
    frame.allow = 'gamepad; autoplay; fullscreen';
    screens.append(frame);
  }
  // Each pane has its own game and socket. Mirror the first seat's room code
  // only after it has joined successfully, including when joining a remote host.
  let attempted = '';
  setInterval(() => {
    const [a, b] = Array.from(screens.children, (f) => f.contentWindow),
      room = a.HoverMultiplayer?.room;
    if (!room) {
      attempted = '';
      return;
    }
    if (!b.HoverMultiplayer || b.HoverMultiplayer.room || attempted === room.code) return;
    const join = b.document.getElementById('mp-join');
    if (!join || join.disabled) return;
    b.document.getElementById('mp-server').value = a.document.getElementById('mp-server').value;
    b.document.getElementById('mp-code').value = room.code;
    attempted = room.code;
    join.click();
  }, 300);
};
window.routeSplitKey=function(event,source){
  if(dialog.open||screens.hidden||event.target.matches?.('input,select,textarea')||source?.document.querySelector('dialog[open]'))return;
  for(const [i,pilot] of splitAssignments.entries()){
    if(pilot.input!=='keyboard')continue;
    const w=frames[i];
    if(!w?.Hover?.router.currentView?.playing||!Object.values(w.HoverBindings.values.keys).includes(event.code))continue;
    if(w===source)return;
    const key=new w.KeyboardEvent(event.type,{code:event.code,key:event.key,repeat:event.repeat,bubbles:true,cancelable:true});
    event.preventDefault();event.stopImmediatePropagation();w.document.body.dispatchEvent(key);return;
  }
};
for(const type of ['keydown','keyup'])window.addEventListener(type,e=>routeSplitKey(e,null),true);
