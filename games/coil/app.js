'use strict';
const $=id=>document.getElementById(id);
const app=$('app'),bar=$('bar'),modal=$('modal');
const colors=['Red','Blue','Jade','Violet'],levels=['Easy','Normal','Hard','Expert'];
const describe=id=>({c4:'Armored body with two heads',a15:'Armored junction',h15:'Four heads'})[id]||labels[id[0]];
const labels={b:'Body',h:'Head',i:'Injury',a:'Armor',c:'Body + head',t:'Todd',s:'Starter'};
const difficulty=['Plays by instinct and leaves openings.','Looks for points and steals.','Plans for your reply and competes for space.','Weighs threats, steals and follow-up moves.'];
const data=(key,def)=>{try{return JSON.parse(Rooms.read(key))??def}catch{return def}};
let prefs={format:0,swap:0,strays:true,sound:true,hints:true,motion:true,haptics:true,level:1,first:0,side:0,...data('prefs',{})};
let mode='home',state=null,log=[],worker=null,cpuTimer,thinking=false,busy=false,selection=null,dialogAction='',saved=data('local',null),seat=0,notice='',toastId,sound;
let invalid=null,swapSlots=[],joinTeam=-1,waitingState=null;
const paths={
 book:'M12 6C9 4 5 3.5 2 4v15c3-.5 7 0 10 2 3-2 7-2.5 10-2V4c-3-.5-7 0-10 2v15',
 back:'M20 12H4m7-7-7 7 7 7',next:'m9 5 7 7-7 7',help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 4 2.8q-1 .4-1 2.2m0 3v.1',
 gear:'M10 2h4l.7 2.5 2 .9 2.4-1.2 2.4 3.6-1.9 2.1v4l1.9 2.1-2.4 3.6-2.4-1.1-2 .9L14 22h-4l-.7-2.6-2-.9-2.4 1.1L2.5 16l1.9-2.1v-4L2.5 7.8l2.4-3.6 2.4 1.2 2-.9ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z',
 bot:'M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2ZM12 7V3M10 3h4M8 12v2m8-2v2m-6 3h4M1 12v3m22-3v3',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2Q3 12 12 22Q21 12 12 2Z',
 local:'M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 20q0-5.5 7-5.5t7 5.5M16 4a4 4 0 0 1 0 8m2 3q4 1 4 5',
 close:'M6 6l12 12M18 6 6 18',play:'M6 4v16l14-8z',undo:'M9 5 3 11l6 6M4 11h11q6 0 6 6v2',
 flip:'M2 7h19l-4-4m5 14H3l4 4',copy:'M9 8h12v13H9zM5 16H3V3h12v2',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',refresh:'M21 11a9 9 0 1 0-2 7M21 4v7h-7',
 check:'m4 12 5 5L20 6',share:'M12 3v12M7 8l5-5 5 5M4 12v9h16v-9',exit:'M11 3H3v18h8m4-14 5 5-5 5M8 12h12'
};
const ico=name=>`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
const iconButton=(action,id,label)=>`<button class="icon" data-act="${action}" title="${label}" aria-label="${label}">${ico(id)}</button>`;
function banner(){
 const home=mode==='home';
 bar.innerHTML=`${home?`<a href="${location.protocol==='file:'?'https://cgreeff.github.io/classic-arcade/':'../../'}">${ico('back')} Arcade</a>`:`<button data-act="menu">${ico('back')} Menu</button>`}
   <nav><button class="rules" data-act="help">${ico('help')} How to play</button>${iconButton('settings','gear','Settings')}</nav>`;
}
function toast(message){
 const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastId);toastId=setTimeout(()=>el.classList.remove('show'),3000);
}
function preferences(){
 document.body.classList.toggle('still',!prefs.motion);
 Rooms.save('prefs',JSON.stringify(prefs));
}
function ping(type='click'){
 if(!prefs.sound)return;
 try{
   sound??=new (window.AudioContext||window.webkitAudioContext)();
   if(sound.state==='suspended')sound.resume().catch(()=>{});
   const t=sound.currentTime,o=sound.createOscillator(),g=sound.createGain();
   const start={click:570,move:250,prize:1100,win:750}[type]||440;
   o.type=type==='move'?'triangle':'sine';
   o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(start*(type==='win'?2.1:.66),t+.1);
   const d=type==='win'?.52:type==='click'?.055:.2;
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.085,t+.007);g.gain.exponentialRampToValueAtTime(.0001,t+d);
   o.connect(g).connect(sound.destination);o.start(t);o.stop(t+d+.01);
 }catch{}
}
function show(title,html,action=''){
 dialogAction=action;
 modal.classList.toggle('countEditor',action==='counts');
 modal.dataset.page=action;
 modal.innerHTML=`<div class="title"><h2 id="modal-title">${title}</h2>${iconButton('dismiss','close','Close')}</div><div class="stack">${html}</div>`;
 if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function close(){modal.close();modal.replaceChildren();delete modal.dataset.page;modal.classList.remove('countEditor');dialogAction='';draft=null}
function warn(msg){
 const el=modal.open?modal.querySelector('.error'):$('error');
 if(el){el.textContent=msg;el.scrollIntoView({block:'nearest'})}else if(modal.open){const p=document.createElement('p');p.className='error';p.textContent=msg;modal.append(p)}else toast(msg);
}
function cancelBot(){worker?.terminate();worker=null;clearTimeout(cpuTimer);thinking=false}
function home(){
 close();cancelBot();Rooms.stop();mode='home';state=null;log=[];busy=false;notice='';banner();app.className='';
 if(location.hash)history.replaceState(null,'',location.pathname+location.search);
 const action=(a,icon,t,desc,cls='')=>`<button class="${cls}" data-act="${a}"><i>${ico(icon)}</i><span>${t}<small>${desc}</small></span>${ico('next')}</button>`;
 app.innerHTML=`<div class="home">
  <div class="hero"><img src="crest.svg" alt="" class="crest" width="640" height="410" style="height:auto"><h1>Snakes <span>of</span> Wrath</h1><div class="ornament kicker">Unofficial fan edition</div></div>
  <div class="menu"><div class="kicker">Choose your match</div>
   ${Rooms.read('room')?action('resumeOnline','refresh','Rejoin room','Continue your online match','resume'):''}
   ${saved? action('resume','refresh','Continue game','Turn '+(saved.state.ply+1)+' · '+(saved.mode==='local'?'Pass & play':levels[saved.level]+' computer'),'resume'):''}
   ${action('solo','bot','Play computer','Four levels · Duel, teams or free-for-all','primary')}
   ${action('online','globe','Play online','Invite friends or find a room')}
   ${action('local','local','Pass & play','2–4 players on one screen')}
  </div></div>`;
 window.scrollTo(0,0);
}

let guide=null,lessonIndex=0,covered=false,options=[],slot=-1,orient=0,preview='',message='',scale=1,panX=0,panY=0,pendingRoom=null;
const buttons=(key,a,v)=>`<div class="pills">${a.map((label,i)=>`<button data-act="set" data-key="${key}" data-val="${i}" aria-pressed="${v===i}">${label}</button>`).join('')}</div>`;
const check=(name,text)=>`<label class="toggle"><input data-pref="${name}" type="checkbox" ${prefs[name]?'checked':''}>${text}</label>`;

const formats=Object.keys(Coil.formats),formatLabels=['Duel','2v2','3 FFA','4 FFA'];
const formatNames={duel:'Duel',teams:'2v2 teams',trio:'3-player free-for-all',royale:'4-player free-for-all'};
const formatNotes={
 duel:'Two players, two colors. Build, steal and close your snakes.',
 teams:'Four players, two teams. Share your color, score and rack. Red 1 → Blue 1 → Red 2 → Blue 2.',
 trio:'Free-for-all with three private racks. One bridge can steal from both rivals.',
 royale:'Free-for-all with four private racks. Connect several rival snakes in one steal.'
};
const trades=['blocked','any','four'],tradeLabels=['When stuck','Any turn','Pick four'];
const format=()=>formats[prefs.format]||'duel';
const goalLabel=o=>o.target?'First to '+o.target:'High score';
const goalGroup=f=>['trio','royale'].includes(f)?'ffaGoal':'goal';
const rulesForNew=()=>{
 const f=format(),group=goalGroup(f);
 const o={format:f,hand:prefs.hand??7,trade:trades[prefs.swap]||'blocked',pass:prefs.pass??false,free:prefs.free??false,bridge:prefs.bridge??false,oneWound:prefs.oneWound??false,target:prefs[group]??(group==='ffaGoal'?9:13)};
 return Coil.ruleError(o)?{...Coil.standard,format:f}:o;
};
const seatName=(f,i)=>f==='teams'?colors[i%2]+' '+(i<2?1:2):colors[i];
const player=(s,i)=>seatName(Coil.settings(s).format,i);
const seatLabels=()=>Array.from({length:Coil.formats[format()]},(_,i)=>seatName(format(),i));
const firstOptions=()=>{
 const options=[...seatLabels(),'Random'];
 return '<div class="field">First turn<div class="pills">'+options.map((text,i)=>{
   const v=text==='Random'?2:i<2?i:i+1;
   return '<button data-act="set" data-key="first" data-val="'+v+'" aria-pressed="'+(prefs.first===v)+'">'+text+'</button>';
 }).join('')+'</div></div>';
};
const swapOptions=()=>`<div class="field">Swap rule${buttons('swap',tradeLabels,prefs.swap)}<small class="note" data-trade>${tradeText(rulesForNew())}</small></div>`;
function tradeText(o){
 return o.trade==='four'?'Choose four tiles to swap on any turn.':o.trade==='any'?'Swap your full rack on any turn.':'Swap your full rack only when no tile fits.';
}
function summary(o){
 return o.hand+' tiles · '+goalLabel(o)+' · '+(o.trade==='four'?'Swap 4':o.trade==='any'?'Swap anytime':'Swap if stuck');
}
function formatChoice(){
 return `<div class="field formats">Game mode${buttons('format',formatLabels,formats.indexOf(format()))}
   <span class="note">${formatNotes[format()]}</span></div>`;
}
function tableButton(back,s=null){
 const o=s?Coil.settings(s):rulesForNew();
 return `<button class="tileChoice ruleChoice" data-act="table" data-back="${back}"><span>Table rules<b data-options>${summary(o)}</b></span>${ico('next')}</button>`;
}
function setup(which){
 const cpu=which==='solo';
 return `${formatChoice()}
 ${cpu?`<div class="field">Difficulty${buttons('level',levels,prefs.level)}<p class="note" id="difficulty">${difficulty[prefs.level]}</p></div>
 <div class="field">Your seat${buttons('side',seatLabels(),prefs.side)}</div>`:''}
 ${firstOptions()}${swapOptions()}${tableButton(which)}`;
}
function updateSetup(){
 const container=$('setup');
 if(container)container.innerHTML=setup(container.dataset.mode);
}
function startOptions(which){
 const cpu=which==='solo';
 show(cpu?'Play computer':'Pass & play',`
   ${cpu?'':'<p class="note">Pass the screen before revealing each rack.</p>'}
   <div class="stack" id="setup" data-mode="${which}">${setup(which)}</div>${tileChoice(which)}
   ${saved?'<p class="note">Starting a match replaces your saved local game.</p>':''}
   <p class="error" role="alert"></p>
   <button class="primary startMatch" data-act="begin" data-mode="${which}">${ico('play')} Start match</button>`,'setup');
}
function settings(){
 const s=currentDeal();
 show('Settings',`${s?`<p class="note">${formatNames[Coil.settings(s).format]}${Rooms.current?(Rooms.current.seat===0?' · You host this room':' · The host sets the rules'):''}</p>`:formatChoice()}
 ${tableButton('settings',s)}
 ${mode==='solo'?`<div class="field">Computer difficulty${buttons('level',levels,prefs.level)}<p class="note" id="difficulty">${difficulty[prefs.level]}</p></div>`:''}
 ${check('sound','Tile sounds')}${check('motion','Animations')}${check('haptics','Vibrate on supported devices')}${check('hints','Highlight legal spaces')}${check('strays','Show unclaimed bodies in gray')}
 ${tileChoice('settings')}
 ${s?'<p class="note">Editing tile counts affects future games. See Match inventory for the tiles in play.</p>':''}
 <button data-act="tutorial">${ico('play')} Play tutorial</button>
 <button data-act="help">${ico('book')} Rulebook &amp; controls</button>
 <button data-act="inventory">${s?'Match inventory':'Tile inventory'}</button><p class="note">Snakes of Wrath by Young Jerks. Unofficial fan adaptation of the 2023 booklet. The default 90-tile mix is estimated because the booklet omits individual counts.</p>`,'settings');
}
let ruleDraft=null,tableBack='',savingRules=false;
function tableEditor(back){
 const s=currentDeal(),r=Rooms.current;
 const guest=r&&r.seat!==0,old=r&&!s.rules,done=s&&Coil.finish(s);
 const locked=guest||old||done;
 tableBack=back;ruleDraft={...(s?Coil.settings(s):rulesForNew())};
 const o=ruleDraft;
 const lockText=done?'This match is over.':old?'This older room keeps its original rules.':guest?'The host controls these rules. Your personal presets stay saved.':'';
 const row=(label,key,values,names,disabled=false)=>`<div class="field">${label}<div class="pills" role="group" aria-label="${label}">${values.map((value,i)=>`<button data-act="rulePick" data-rule="${key}" data-value="${value}" aria-pressed="${o[key]===value}" ${locked||disabled?'disabled':''}>${names[i]}</button>`).join('')}</div></div>`;
 const note=locked?lockText:s?'Applies to everyone now and on rematches. Your new-game defaults stay saved.':'Saved for games you start or host on this device.';
 show('Table rules',`<div class="ruleScroll"><p class="note"><b>${formatNames[o.format]}</b> · ${note}</p>
  ${locked||s?.ply?'':`<div class="presets"><button data-act="preset" data-kind="classic">2023 classic</button><button data-act="preset" data-kind="later">8-tile edition</button></div>`}
  ${row(o.format==='teams'?'Tiles per team':'Tiles per hand','hand',[7,8],['7 tiles','8 tiles'])}
  <p class="note ruleNote" id="handNote"></p>
  ${row('Swap rule','trade',trades,tradeLabels)}
  <p class="note ruleNote" id="tradeNote"></p>
  ${row('Passing','pass',[false,true],['Only if stuck','Any turn'])}
  ${row('Winning score','target',[9,13,17,21,0],['9','13','17','21','High'])}
  <p class="note ruleNote" id="targetNote"></p>
  ${row('Opening move','free',[false,true],['From center','Free start'],!!s?.ply)}
  <p class="note ruleNote" id="openingNote"></p>
  ${row('Claiming a stray','bridge',[false,true],['Head only','Head or bridge'])}
  <p class="note ruleNote">A bridge connects your own snake directly to the stray.</p>
  ${row('Injuries per snake','oneWound',[false,true],['Multiple','One at a time'])}
  <p class="note ruleNote">Existing wounds stay in play. Each body can only be injured once.</p>
  </div><p class="error" role="alert"></p>
  <div class="tableFoot"><button data-act="ruleBack">${locked?'Back':'Cancel'}</button>
  ${locked?'':`<button class="primary" data-act="applyRules">${s?'Apply to table':'Save rules'}</button>`}</div>`,'rules');
 refreshRules();
 const scroller=modal.querySelector('.ruleScroll');
 const showMore=()=>modal.classList.toggle('moreRules',scroller.scrollHeight-scroller.scrollTop>scroller.clientHeight+5);
 scroller.addEventListener('scroll',showMore);showMore();
}
function refreshRules(){
 const o=ruleDraft,s=currentDeal();
 for(const el of modal.querySelectorAll('[data-rule]'))el.setAttribute('aria-pressed',String(String(o[el.dataset.rule])===el.dataset.value));
 $('tradeNote').textContent=tradeText(o)+' A swap uses your turn.';
 $('handNote').textContent=s&&o.hand!==Coil.settings(s).hand?(o.hand===8?'Each rack draws up to eight now.':'Keep your tiles. Draw again when below seven.'):'';
 $('targetNote').textContent=o.target?'The first side to reach '+o.target+' wins.':'Play until the tiles run out or all sides pass in a row.';
 $('openingNote').textContent=(s?.ply?'Locked after the first turn. ':'')+(o.free?'Start anywhere a normal move fits.':'Each side starts at the center.'+(Coil.sides(o)>2?' If boxed out, play normally.':''));
}
function ruleBack(){
 ruleDraft=null;
 if(tableBack==='settings')settings();
 else if(['solo','local'].includes(tableBack))startOptions(tableBack);
 else {close();updateSetup()}
}
async function applyRules(){
 if(savingRules||!ruleDraft)return;
 const s=currentDeal(),o={...ruleDraft};
 try{
   savingRules=true;
   if(s){
     if(Rooms.current){
       const btn=modal.querySelector('[data-act="applyRules"]');btn.disabled=true;
       await Rooms.act('rules',o);
     }else{
       const next=Coil.revise(s,o);
       cancelBot();state=next;log=[];clearMove();saveLocal();render();
       if(mode==='solo'&&!mine())bot();
     }
     close();ruleDraft=null;toast('Table rules updated · '+summary(o));
   }else{
     const bad=Coil.ruleError(o);if(bad)throw Error(bad);
     Object.assign(prefs,{hand:o.hand,pass:o.pass,swap:trades.indexOf(o.trade),free:o.free,bridge:o.bridge,oneWound:o.oneWound,[goalGroup(o.format)]:o.target});
     preferences();updateSetup();ruleBack();
   }
 }catch(e){
   if(e.closed)return connectionError(e);
   warn(e.message);
   const btn=modal.querySelector('[data-act="applyRules"]');if(btn)btn.disabled=false;
 }finally{savingRules=false}
}
// Settings are personal. Only a new deal takes a snapshot of these counts.
const groups=[['b','Bodies'],['a','Armor'],['i','Injuries'],['h','Heads'],['c','Mixed'],['t','Special']];
const shape={10:'Across',5:'Vertical',3:'Up + right',6:'Down + right',7:'Right fork',11:'Top fork',15:'Four ways'};
function caption(id){
 const {b,h}=Coil.face(id);
 return ({c1:'Lower bend',c2:'Upper bend',c3:'One head',c4:'Two heads',t:'Todd',start:'Starter'})[id]||shape[b||h];
}
function storedTiles(){
 const counts=data('tileCounts',null);
 return Coil.checkCounts(counts).error?Coil.defaults:counts;
}
let personalTiles=storedTiles(),draft=null;
const currentDeal=()=>mode==='waiting'?Rooms.current?.state:state;
function countText(counts){
 const {total,custom}=Coil.checkCounts(counts);
 return (custom?'Custom':'Default')+' · '+total+' tiles';
}
function tileChoice(back){
 return `<button class="tileChoice" data-act="counts" data-back="${back}"><span>Tile counts</span><b data-personal>${countText(personalTiles)}</b>${ico('next')}</button>`;
}
function refreshTileChoice(){
 for(const el of document.querySelectorAll('[data-personal]'))el.textContent=countText(personalTiles);
}
addEventListener('storage',event=>{
 if(event.key==='cc.tileCounts'||event.key===null){personalTiles=storedTiles();refreshTileChoice()}
});
function editCounts(back=''){
 draft={counts:{...personalTiles},back,group:'b'};
 const info=currentDeal()?'For future games only. This match and its rematches keep their tiles.':
   back==='lobby'?'Everyone in your new room will play with these counts.':'For games you start or host. One starter stays in the center.';
 show('Tile counts',`<div class="countInfo">
   <div class="countSum" aria-live="polite"><b id="countTotal"></b><span id="countBadge"></span></div>
   <p class="note">${info}</p></div>
   <div class="countTabs" role="group" aria-label="Tile category">${groups.map(([tag,name])=>`<button data-act="category" data-group="${tag}" aria-pressed="${tag==='b'}">${name}<b></b></button>`).join('')}</div>
   <div class="countRows" id="countRows" role="group" aria-label="Tile quantities"></div>
   <div class="countFoot"><p id="countError" role="status"></p><div>
   <button data-act="resetCounts">Restore defaults</button><button class="primary" data-act="saveCounts">Save counts</button>
   </div></div>`,'counts');
 drawCountRows();
}
function drawCountRows(){
 const tag=draft.group,name=groups.find(([g])=>g===tag)[1];
 const ids=Object.keys(Coil.defaults).filter(id=>id[0]===tag);
 for(const el of modal.querySelectorAll('[data-group]'))el.setAttribute('aria-pressed',String(el.dataset.group===tag));
 const rows=$('countRows');
 rows.innerHTML=ids.map(id=>{
   const label=name+' · '+caption(id),n=draft.counts[id];
   return `<div class="countRow" data-row="${id}">
     ${Art.face(id,0,tag==='i'?1:0)}
     <label for="qty-${id}">${caption(id)}<small>Default ${Coil.defaults[id]}</small></label>
     <div class="stepper">
     <button data-act="changeCount" data-id="${id}" data-add="-1" aria-label="Decrease ${label}">−</button>
     <input id="qty-${id}" data-count="${id}" aria-describedby="countError" aria-label="${label}" type="text" inputmode="numeric" autocomplete="off" value="${n??''}">
     <button data-act="changeCount" data-id="${id}" data-add="1" aria-label="Increase ${label}">+</button>
     </div></div>`;
 }).join('')+(tag==='t'?`<div class="countRow fixed">${Art.face('start',0,0)}<p>Starter<small>Required at the center</small></p><b>1 fixed</b></div>`:'');
 rows.scrollTop=0;updateCounts();
}
function updateCounts(){
 const counts=draft.counts,{total,custom,error}=Coil.checkCounts(counts);
 $('countTotal').textContent=total==null?'Check quantities':total+' tiles';
 $('countBadge').textContent=total==null?'':(custom?'Custom':'Default')+' · '+(total-1)+' to draw';
 for(const el of modal.querySelectorAll('[data-group]')){
   const tag=el.dataset.group,ids=Object.keys(counts).filter(id=>id[0]===tag);
   el.querySelector('b').textContent=ids.some(id=>counts[id]===null)?'!':ids.reduce((n,id)=>n+counts[id],tag==='t'?1:0);
 }
 for(const row of modal.querySelectorAll('[data-row]')){
   const id=row.dataset.row,n=counts[id];
   row.classList.toggle('changed',n!==Coil.defaults[id]);
   row.querySelector('input').setAttribute('aria-invalid',String(n===null));
   row.querySelector('[data-add="-1"]').disabled=n===0;
   row.querySelector('[data-add="1"]').disabled=n===Coil.maxTiles-1;
 }
 const note=$('countError');
 note.classList.toggle('invalid',!!error);
 note.textContent=error||'For '+formatNames[format()]+', use at least '+Coil.required(rulesForNew())+' tiles. Set any shape to 0 to omit it.';
 modal.querySelector('[data-act="saveCounts"]').disabled=!!error;
}
function finishCounts(save){
 if(!draft)return;
 const {counts,back}=draft;
 if(save){
   const check=Coil.checkCounts(counts);if(check.error)return;
   personalTiles=check.custom?{...counts}:Coil.defaults;
   const json=check.custom?JSON.stringify(personalTiles):null;
   Rooms.save('tileCounts',json);refreshTileChoice();
   toast(Rooms.read('tileCounts')===json?'Saved for new games · '+check.total+' tiles':'Saved for this tab. Browser storage unavailable.');
 }
 draft=null;
 if(back==='settings')settings();
 else if(back==='solo'||back==='local')startOptions(back);
 else if(back==='inventory')inventory();
 else close();
}
modal.addEventListener('input',e=>{
 const id=e.target.dataset.count;
 if(dialogAction!=='counts'||!id)return;
 const v=e.target.value.trim(),n=Number(v);
 draft.counts[id]=/^[0-9]+$/.test(v)&&n<Coil.maxTiles?n:null;
 updateCounts();
});
modal.addEventListener('focusin',e=>{if(e.target.dataset.count)e.target.select()});
function inventory(){
 const match=currentDeal(),counts=match?.tileCounts||personalTiles;
 const deck=match?Coil.deck(match):Coil.deck({tileCounts:counts}),old=match&&!match.setVersion;
 const custom=Coil.checkCounts(match&&!match.tileCounts?Coil.defaults:counts).custom;
 const groups=[['b','Bodies'],['a','Armored bodies'],['i','Injuries'],['h','Heads'],['c','Bodies with heads'],['st','Starter & Todd']];
 const count=id=>deck.filter(t=>t===id).length;
 const sections=groups.map(([tags,name])=>{
   const ids=[...new Set(deck.filter(id=>tags.includes(id[0])))];
   if(!ids.length)return '';
   return `<section class="tileGroup"><h3>${name} <b>${ids.reduce((n,id)=>n+count(id),0)}</b></h3>
     <div>${ids.map(id=>`<figure data-shape="${id}">${Art.face(id,0,id[0]==='i'?1:0)}
      <figcaption>${caption(id)} <b>×${count(id)}</b></figcaption></figure>`).join('')}</div></section>`;
 }).join('');
 show('Tile inventory',`<div class="tileIntro"><b>${deck.length} tiles · 1 starter + ${deck.length-1} to draw</b>
 <p class="note">${old?'This match uses the previous deal.':custom?match?'This table uses custom counts. Everyone shares this set.':'These are your saved counts for new games and rooms you host.':'Default set. Individual quantities are estimates based on the booklet and photos.'}</p></div>
 ${match?'':'<button data-act="counts" data-back="inventory">Edit tile counts</button>'}
 ${sections}
 <p class="note">Each picture shows one shape. Colors mark ownership. Turn a tile halfway around to reverse it.</p>
 <button data-act="compare">What differs from the box?</button>
 <button data-act="tileKey">Tile guide</button>`);
}
function compare(){
 show('Table rules',`<div class="stack help">
 <p><strong>Which box?</strong> This edition follows the 2023 Weast Coast booklet. Both players start from the center, keep seven tiles and race to 13. The later Op version uses eight, allows passing by choice and swaps four at a time.</p>
 <p><strong>Tile mix.</strong> One starter is confirmed. The other 89 slots are a reconstruction. The booklet has no breakdown by shape. Draw odds can differ, including how often you can repair a wound.</p>
 <p><strong>Custom sets.</strong> Open Settings and choose Tile counts. Change any drawable shape, then save. The host’s counts apply to everyone in the room, including rematches. A set needs one starter and enough tiles to fill every rack. Center openings need a healthy body per color. On small deals without enough for a full swap, each rack gets an opening body.</p>
 <p><strong>What the photos show.</strong> In a single game photo, three four-way bodies appear together. A second shot shows two four-head pieces alongside the starter. A product photo shows a straight body with two independent heads. These examples give us lower bounds.</p>
 <p><strong>Estimates.</strong> The default set deals three four-way bodies, two four-head pieces, two straight bodies with two heads and one Todd. The armored and injured top forks are inferred. The two-head corners and single-head straight body are unconfirmed. They start at zero copies, and you can enable them in Tile counts.</p>
 <p><strong>Rack swaps.</strong> The booklet offers a pass or a complete swap when stuck. “Any turn” also allows a swap with moves available, following the publisher’s clarification. A swap spends the turn. We draw the whole rack before returning the old pieces, so the bag must have enough left.</p>
 <p><strong>Optional play.</strong> The eight-tile preset allows voluntary passes, chosen four-tile trades and a free opening. We still draw replacements before returning discards. You can adjust these options separately. The alternate goals, one-wound limit, team rotation, shared team racks and free-for-all rules are arcade variations. You can also allow the community option to claim a stray by bridging from your own snake.</p>
 <p><strong>Strays and heads.</strong> A loose body needs a head played directly onto it before it can grow. A head and the body printed beside it work independently. Two heads can’t face each other across a seam. Rotations are half turns only.</p>
 <p><strong>Injuries.</strong> We treat sealed paths as safe from further attacks, even while waiting for a final repair. Separate exposed bodies on an open snake can each be injured once. A matching armored body can heal a wound.</p>
 <p><strong>Stalemate.</strong> If all colors pass in a row, high score wins even if someone could swap. Tied leaders share the result. The booklet gives no procedure for a deadlock or a tie.</p>
 <p class="note">These rules apply to new matches. A game saved before this update keeps its previous deal and rules.</p>
 <a class="subtle" href="https://www.rulespal.com/snakes-of-wrath/faq/healthy-tile-on-headless-rogue-snake" target="_blank" rel="noopener noreferrer">Community discussion of strays ↗</a>
 <a class="subtle" href="https://weastcoast.games/products/snakes-of-wrath" target="_blank" rel="noopener noreferrer">Weast Coast booklet and photos ↗</a>
 <a class="subtle" href="https://www.youtube.com/watch?v=jr4SK_g0TZ8" target="_blank" rel="noopener noreferrer">Designer’s demonstration and rulings ↗</a>
 <a class="subtle" href="https://www.meeplemountain.com/reviews/snakes-of-wrath/" target="_blank" rel="noopener noreferrer">Photos of the four-way tiles ↗</a>
 <a class="subtle" href="https://www.dropbox.com/scl/fi/4e5cz4l56pg0kpa3op8vp/SoW_Rules_041423.pdf?dl=0&amp;rlkey=9pgikic971wd1aa052uzflw17" target="_blank" rel="noopener noreferrer">Original seven-tile booklet ↗</a>
 <a class="subtle" href="https://cdn.shopify.com/s/files/1/0611/3958/3198/files/SnakesOfWrath_2025_RuleBook_pages-1.pdf?v=1785959290" target="_blank" rel="noopener noreferrer">The Op’s eight-tile rules ↗</a></div>
 <button data-act="inventory">View tile inventory</button>`);
}
function tileKey(){
 const types=[
   ['start','Starter','Start from one of the four black heads. Each color begins here under the center rule.'],
   ['b10','Body','Match a path in your color. A loose body without a head can be claimed by either player.'],
   ['h11','Head','Cap a path. Any unused head is a new starting point for either player.'],
   ['a6','Armor','The black band protects this body from injuries.'],
   ['i6','Injury','Match the exact shape of an open rival body. A wound freezes its snake.'],
   ['b6','Repair','Cover a wound with a matching body. A green cross marks a permanently protected repair.'],
   ['c1','Body + head','The black head stays neutral. The colored body has armor.'],
   ['c4','Body + two heads','The vertical path has armor. Each side head can start a separate snake for either player.'],
   ['a15','Four-way body','All four arms join one armored snake. Every branch must close before you score.'],
   ['h15','Four heads','Four independent heads. This piece can be drawn and has no starter markings.'],
   ['t','Todd','Play along a blank edge without cutting off a path. Worth one point immediately.']
 ];
 show('Tile guide',`<button data-act="inventory">View tile inventory</button><div class="guideList">${types.map(([id,title,text],i)=>`<div><div>${Art.face(id,0,i===4||i===5?1:0,i===5)}</div><p><b>${title}</b> ${text}</p></div>`).join('')}</div>
 <p class="note">A gold dot marks a scored body. Tap any body on the table to inspect that snake.</p>
 <button data-act="help">How to play</button>`);
}

const ruleNames={turn:'Taking a turn',opening:'Opening move',adjacent:'Touch the table',edges:'Match every edge',heads:'Heads meet bodies',stack:'Covering tiles',
  attack:'Injuring a snake',armor:'Protection',heal:'Repairing wounds',stray:'Claiming a stray',steal:'Stealing a snake',close:'Closing a snake',swap:'Swaps and passes',goal:'Winning',seats:'Seats and teams'};
function bookSections(o){
 const multi=Coil.sides(o)>2;
 const partner=o.format==='teams';
 return [
 ['seats','start',formatNotes[o.format]+(partner?' Teammates see the same tiles and build the same snakes. Only the active teammate can move.':multi?' Each color keeps its own points and injuries. Play follows the score cards in order.':' Players alternate after every placement, trade or pass.'),'Table format'],
 ['turn','b6','Choose one of your '+o.hand+' tiles, tap the table to preview, then confirm. Tap the same tile again to turn it 180°. Tiles always lie horizontally. Draw back up to '+o.hand+' while the bag lasts.','How to play · p. 3'],
 ['opening','start',o.free?'Free start is on. You can play any normal legal move from the first turn, including a rogue tile.':'The first tile for each '+(partner?'team':'color')+' must be a healthy body connected to one of the four center heads. Armor counts. Passing or swapping does not use that first placement.'+(multi?' In free-for-all, if nothing in your rack fits the center, play a normal move instead.':''),o.free?'Table option':'Setup · p. 2'],
 ['adjacent','t','Every new tile must share a full edge with another tile. A corner alone leaves a gap. A rogue tile can touch blank sides without joining a snake. Todd scores one immediately wherever all touching sides are blank.','Go rogue · p. 3'],
 ['edges','b7','Check every neighbor, even one that belongs to a different snake. Blank sides can only touch blank sides. Never cover an open head or body with a blank edge or point a path into a blank wall.','Build · p. 3'],
 ['heads','c4','A black head must meet a body, never another head. A free head can start any color. On a mixed tile, each black head is separate from the colored body, even when that body has scored.','Tiles · p. 2'],
 ['stack','i6','Most moves use empty spaces. Only a matching injury or a matching healthy repair goes on an occupied space. Match the actual openings after rotation. You cannot replace a tile just to redirect a path.','Injure or heal · p. 3'],
 ['attack','i10','Cover an open rival body with an injury of exactly the same shape. '+(o.oneWound?'This table allows only one injury at a time on each snake.':'Choose a different unprotected body to wound the same snake again.')+' An injury stays with a stolen snake. This table treats sealed paths as safe.','Injure or heal · p. 3'],
 ['armor','a6','A black band protects an armored body, including the body on a mixed tile. A green cross marks a body that has already healed. You cannot injure either. Try a different ordinary body in that snake.','Tiles · pp. 2–3'],
 ['heal','b10','Place a healthy body of the same shape over your own wound. A matching armored body also works. Heal every wound before growing, capping or scoring this snake. A sealed snake scores when its last wound heals.','Injure or heal · p. 3'],
 ['stray','b3','A loose path without a head is a stray. By default, these bodies turn gray on the board. Any side may claim it by connecting a head directly to it. '+(o.bridge?'This table also lets you claim it by bridging from one of your established snakes.':'Adding a body alone does not claim it.'),'Go rogue · p. 3'],
 ['steal','b11','You cannot simply extend or cap a rival’s path. Use a body to bridge it to one of your healthy snakes or to an open head already on the board. The connected rival bodies change color together. Wounds transfer too.'+(multi?' You can take several colors at once, but joining two rivals without an anchor is invalid.':''),'Stealing · p. 4'],
 ['close','h10','Cap or loop every end, including the arms of a fork. You must have at least two bodies to seal a snake. Once healthy and sealed it awards one point per body. Heads score zero. A gold dot marks each scored body.','Closing · p. 4'],
 ['swap','h5',tradeText(o)+' '+(o.trade==='four'?'Select exactly four. You keep the others. ':'')+'Draw before returning tiles, so the bag must hold enough replacements. '+(o.pass?'You may also pass by choice.':'You may pass only if you have no legal placement.')+' Either action ends your turn.','Current table rules'],
 ['goal','t',(o.target?'Reach '+o.target+' points to win immediately. ':'High score is on. ' )+'If all racks are empty or every '+(partner?'team':'color')+' passes in succession, highest score wins. Equal leaders share the result.','Scoring · p. 4']
 ];
}
function help(anchor=''){
 const s=currentDeal(),o=s?Coil.settings(s):rulesForNew();
 show('Rulebook',`<div class="bookScroll" tabindex="0">
 <p class="kicker">${formatNames[o.format]}</p><p class="note">${summary(o)}</p>
 <div class="bookTools"><button class="primary" data-act="tutorial">${ico('play')} Tutorial</button><button data-act="tileKey">Tile guide</button></div>
 <button data-act="inventory">${s?'Match inventory':'Tile inventory'}</button>
 <div class="chapters">${bookSections(o).map(([key,id,body,ref])=>`<section data-chapter="${key}" class="${anchor===key?'focusRule':''}">
   <div>${Art.face(id,0,id[0]==='i'?1:0)}<div><small>${ref}</small><h3>${ruleNames[key]}</h3></div></div>
   <p>${body}</p></section>`).join('')}</div>
 <div class="stack help"><p><strong>Controls.</strong> Drag to pan. Pinch or use + and − to zoom. Fit recenters. Use 1–8, R and Enter on a keyboard. On a controller, use the D-pad to browse, ✕ to choose, L1 / R1 for tiles, △ to turn, □ to place and Options for settings. Create opens the rules. Click the right stick to fit.</p>
 <p class="note">References use the PDF page numbers of the 2023 booklet. The explanations include the current table options and arcade rulings.</p>
 <button data-act="compare">What differs from the box?</button>
 <a class="subtle" href="https://board-game-rules.com/boardgames/snakes-of-wrath/#official-rules" target="_blank" rel="noopener noreferrer">Illustrated rules ↗</a></div></div>`,'book');
 const scroll=modal.querySelector('.bookScroll'),section=scroll.querySelector('.focusRule');
 if(section){
   const align=()=>{if(scroll.isConnected)scroll.scrollTop+=section.getBoundingClientRect().top-scroll.getBoundingClientRect().top-5};
   align();requestAnimationFrame(align);
 }
}
function chooseFirst(){
 const max=Coil.formats[format()];
 return prefs.first===2?Math.floor(Math.random()*max):Math.min(max-1,prefs.first>2?prefs.first-1:prefs.first);
}
function clearMove(fit=false){
 preview='';selection=null;slot=-1;orient=0;message='';invalid=null;
 if(fit){panX=panY=0;scale=1}
}
function begin(which,first=chooseFirst(),o=rulesForNew(),counts=personalTiles,chair=prefs.side){
 const problem=Coil.dealError(counts,o);if(problem){warn(problem);return}
 close();cancelBot();mode=which;seat=mode==='solo'?Math.min(chair,Coil.formats[o.format]-1):0;
 state=Coil.start(first,Math.random,o.trade!=='blocked',counts,o);log=[];covered=mode==='local';busy=false;notice='';clearMove(true);
 saveLocal();if(!Rooms.read('tutorial'))lesson();else enter();
}
function saveLocal(){
 if(!['solo','local'].includes(mode))return;
 saved=Coil.finish(state)?null:{mode,seat,state,level:prefs.level,log:log.slice(-5)};
 Rooms.save('local',saved?JSON.stringify(saved):null);
}
function resume(){
 if(!saved)return;close();mode=saved.mode;seat=saved.seat;log=saved.log;state=saved.state;prefs.level=saved.level;
 covered=mode==='local';clearMove(true);enter();
}
function enter(){
 banner();app.className='playing';render();window.scrollTo(0,0);
 if(Coil.finish(state))result();
 else if(mode==='local'&&covered)handover();
 else if(mode==='solo'&&state.turn!==seat)bot();
}
const mine=()=>mode==='lesson'||mode==='local'||state.turn===seat;
function handover(){
 covered=true;
 const label=player(state,state.turn),team=state.rules?.format==='teams';
 show('Pass to '+label,`<p>${team?'Only '+label+' plays this turn. Both teammates use the same rack.':'Only '+label+' should see the next rack.'}</p><button class="primary" data-act="reveal">Show my tiles</button>`,'pass');
}
function result(){
 const best=Math.max(...state.score),leaders=colors.filter((_,i)=>state.score[i]===best),r=Rooms.current;
 const winner=leaders.length===1?leaders[0]+' wins':leaders.length===state.score.length?'Draw':leaders.join(' & ')+' tie';
 const asked=r&&(r.again&(1<<seat)),votes=r?[...r.again.toString(2)].filter(x=>x==='1').length:0;
 show(winner,`<div class="standings">${state.score.map((v,i)=>`<div class="scorebox ${sideClass(i)} ${v===best?'hot':''}"><span>${colors[i]}</span><b>${v}</b></div>`).join('')}</div>
 <p>${Coil.finish(state)} in ${state.ply} turns. ${votes?votes+' of '+Coil.seats(state)+' ready for another game.':''}</p>
 <button data-act="rematch" class="primary" ${asked?'disabled':''}>${asked?'Waiting for players…':'Play again'}</button>
 <button data-act="dismiss">Review board</button><button data-act="menu">Main menu</button>`,'result');
}
function bot(){
 cancelBot();thinking=true;
 const q=state,visible=Coil.privateView(q,q.turn),level=prefs.level;
 const go=m=>{if(q===state&&mode==='solo'){cancelBot();localMove(m)}};
 cpuTimer=setTimeout(()=>{
   if(location.protocol==='file:'||!window.Worker){go(think(visible,level));return}
   try{
     worker=new Worker('bot.js?v=5');worker.onmessage=e=>go(e.data);
     worker.onerror=()=>go(think(visible,level));worker.postMessage({state:visible,level});
   }catch{go(think(visible,level))}
 },prefs.motion?670:250);
}
function localMove(m){
 log.push(state);state=Coil.apply(state,m);
 ping(m.gain?'prize':'move');clearMove(true);saveLocal();
 const end=Coil.finish(state);
 covered=mode==='local'&&!end;
 render(true);
 if(end){ping('win');result()}
 else if(covered)handover();
 else if(mode==='solo'&&state.turn!==seat)bot();
}
function undo(){
 if(!log.length||mode!=='solo')return;
 cancelBot();close();
 do{state=log.pop()}while(log.length&&state.turn!==seat);
 clearMove(true);saveLocal();render();if(state.turn!==seat)bot();
}

const sideClass=p=>['redtext','bluetext','jadetext','violettext'][p];
const coordinates=k=>k.split(',').map(Number);
const pointName=k=>{const [x,y]=coordinates(k);return !x&&!y?'starter':[(x?Math.abs(x)+(x<0?' left':' right'):''),(y?Math.abs(y)+(y<0?' up':' down'):'')].filter(Boolean).join(', ')};
const actionName=m=>m?m.action+(m.taken?' '+m.taken:'')+(m.gain?' · +'+m.gain:''):'';
let legal=[],normalMoves=[],graph=null;
let paintedBoard=null;
function render(animate=false){
 const s=state;if(!s)return;
 const p=Coil.side(s),done=Coil.finish(s),r=Rooms.current,o=Coil.settings(s);
 const local=mode==='local'||mode==='lesson',me=local?p:Coil.side(s,seat),hand=s.racks[me],team=o.format==='teams',n=s.racks.length;
 const enabled=mine()&&!done&&!covered&&!busy;
 graph=Coil.inspect(s.board,n);
 normalMoves=enabled?Coil.moves(s,s.racks[p],graph):[];
 legal=normalMoves.filter(m=>m.k);
 options=legal.filter(m=>m.slot===slot);
 selection=options.find(m=>m.k===preview&&m.r===orient);
 const swap=normalMoves.find(m=>m.action==='Exchange'),pass=normalMoves.find(m=>m.action==='Pass');
 const active=player(s,s.turn),label=player(s,seat),name=mode==='solo'?levels[prefs.level]:active;
 const title=done?'Match over':mode==='lesson'?'Practice turn':mode==='local'?active+' to play':mine()?'Your turn'+(team?' · '+label:''):mode==='solo'?name+' · '+active+'…':'Waiting for '+active;
 const last=s.last,open=enabled&&Coil.canStart(s,hand,graph);
 const desc=message||notice||(selection?(selection.taken?'Flip '+selection.taken+' rival bodies to '+colors[p]+'.':selection.gain?'Score '+selection.gain+' points with this move.':selection.action==='Rogue'?'Touch the layout without joining a snake.':selection.action==='Injure'?'Freeze this snake until it heals.':selection.action==='Heal'?'Repair this body permanently.':selection.action==='Cap'?'Seal one end of the snake.':'Leave matching paths open.')
   :slot>=0?(options.length?labels[hand[slot][0]]+' selected. Tap a '+(prefs.hints?'lit ':'')+'space.':'Tap a spot to see why this tile can’t go there.')
   :done?done:covered?'Rack hidden':busy?'Sending move…':!mine()?'You play '+label+(team&&me===p?'. Your teammate has the rack.':'.'):!legal.length?(swap?'No legal tiles. Pass or swap.':'No legal tiles. Pass to continue.'):open?'Pick a tile to grow from the center.':Coil.opening(s)?'No center tile fits. Play any legal move.':'Choose a tile, then a space.');
 const scoreCard=i=>`<div class="scorebox ${sideClass(i)} ${p===i&&!done?'hot':''}"><span>${colors[i]}<small>${local?'':i===me?team?label:'You':mode==='solo'?levels[prefs.level]:'Rival'}</small></span><b>${s.score[i]}</b></div>`;
 const inv=hand.map((id,i)=>{
   if(covered||!id)return '<div class="conceal">✦</div>';
   const mm=legal.find(m=>m.slot===i);
   return `<button class="piece ${enabled&&!mm?'unavailable':''}" data-act="piece" data-slot="${i}" aria-pressed="${i===slot}" aria-label="${i+1}. ${describe(id)}${enabled&&!mm?', no legal space':''}" ${enabled?'':'disabled'}>${Art.face(id,slot===i?orient:mm?.r||0,id[0]==='i'?(n>2?4:1-me):me)}</button>`;
 }).join('');
 const swapButton=swap&&!guide?`<button class="swap" data-act="swap" aria-label="${swap.pick?'Choose four tiles to swap':'Swap entire rack'}">Swap${swap.pick?' 4':''}</button>`:'';
 const passButton=pass&&!guide?`<button class="swap" data-act="pass">Pass</button>`:'';
 const feedback=invalid?`<div class="tip reason" role="status"><div><b>${ruleNames[invalid.rule]}</b> ${invalid.text}</div>${iconButton('why','book','Open rulebook at '+ruleNames[invalid.rule])}</div>`:`<p class="tip" role="status">${desc}</p>`;
 app.innerHTML=`<div class="duel ${n>2?'many':''} ${invalid?'blocked':''}">
 <section class="fieldside">
 <div class="boardbar"><div class="turnInfo">${mode==='live'?'Room '+r.code:'Turn '+(s.ply+(done?0:1))} <span>·</span> ${s.bag.length} in bag</div><div class="zoom"><button data-act="out" aria-label="Zoom out">−</button><button data-act="fit">Fit</button><button data-act="in" aria-label="Zoom in">+</button></div></div>
 <div id="arena" aria-label="Game table"><div id="plane"></div></div>
 </section>
 <section class="desk">
 <div class="duelscore">${scoreCard(0)}<div class="goal"><strong>${o.target||'∞'}</strong>${o.target?'Goal':'High'}</div>${s.score.slice(1).map((_,i)=>scoreCard(i+1)).join('')}</div>
 <div class="barline"><h3 class="${sideClass(p)}" aria-live="polite">${title}</h3>
 ${mode==='solo'?`<button class="subtle" data-act="undo" ${!log.some(v=>v.turn===seat)?'disabled':''}>${ico('undo')} Undo</button>`:mode==='live'?'<button class="subtle" data-act="sync">Sync</button>':''}</div>
 <div class="rack ${hand.length===8?'eight':''}">${inv}<button class="rotate" data-act="rotate" ${slot<0||!enabled?'disabled':''}>${ico('refresh')}<span>Turn</span></button></div>
 ${feedback}
 <div class="commit">${done?'<button class="primary" data-act="results">Results</button>':
 enabled&&!legal.length?normalMoves.map(m=>`<button data-act="stuck" data-type="${m.action}">${m.action==='Exchange'?m.pick?'Swap 4':'Swap rack':m.action}</button>`).join(''):
 `${passButton}${swapButton}<button class="primary" data-act="place" ${selection&&enabled?'':'disabled'}>${selection?ico('check')+' '+actionName(selection):busy?'Sending…':mine()?'Place tile':'Waiting…'}</button>`}</div>
 <p class="last">${last?`<b class="${sideClass(last.p)}">${last.seat==null?colors[last.p]:player(s,last.seat)}</b> · ${actionName(last)}`:goalLabel(o)} · ${formatNames[o.format]}</p>
 </section></div>`;
 draw(animate);
 paintedBoard=s.board;
}
function draw(animate=false){
 const plane=$('plane'),area=$('arena');if(!plane||!area)return;
 const b=state.board;
 const centers=Object.keys(b).map(coordinates);
 const mx=centers.map(z=>z[0]),my=centers.map(z=>z[1]);
 const x0=Math.min(...mx)-1,x1=Math.max(...mx)+1,y0=Math.min(...my)-1,y1=Math.max(...my)+1;
 const w=area.clientWidth,h=area.clientHeight;
 const dx=Math.min(168,(w-12)/(x1-x0+1),(h-12)*1.5/(y1-y0+1))*scale,dy=dx/1.5;
 const bound=(pos,max)=>Math.max(-max,Math.min(max,pos));
 panX=bound(panX,(x1-x0+1)*dx*.5);panY=bound(panY,(y1-y0+1)*dy*.5);
 const position=(x,y)=>`left:${(w-dx)/2+(x-(x0+x1)/2)*dx}px;top:${(h-dy)/2+(y-(y0+y1)/2)*dy}px;width:${dx}px;height:${dy}px`;
 plane.style.transform='translate('+panX+'px,'+panY+'px)';
 const dest=new Set(options.map(m=>m.k)),cells=Object.keys(b).concat(graph.frontier.map(z=>z.k));
 plane.innerHTML=cells.map(k=>{
   const [x,y]=coordinates(k),t=b[k],sel=selection?.k===k,possible=dest.has(k),g=graph.group[k];
   const hot=state.last?.k===k;
   const flipped=animate&&state.last?.taken&&t?.b&&paintedBoard?.[k]?.b&&paintedBoard[k].p!==t.p;
   const active=sel?Coil.tile(selection.id,selection.r,selection.action==='Injure'?t.p:Coil.side(state)):t;
   const label=[pointName(k),t?describe(t.id):'Empty',possible?'available':'',g?groupLabel(g):''].filter(Boolean).join(', ');
   return `<button data-act="cell" data-pos="${k}" aria-label="${label}" class="cell ${invalid?.k===k?'refused':''} ${t?'filled':'empty'} ${possible&&(guide||prefs.hints)?'valid':''} ${hot?'recent':''} ${flipped?'flip':hot&&animate?'drop':''} ${sel?'pending':''} ${g?.closed?'banked':''}" style="${position(x,y)}">
    ${active?Art.face(active.id,active.r,prefs.strays&&!sel&&g?.p===-1?4:active.p,active.healed):possible&&(guide||prefs.hints)?'<span>+</span>':''}
    ${possible&&t&&!sel?'<em>+</em>':''}${hot&&animate&&state.last.gain?`<strong class="points">+${state.last.gain}</strong>`:''}
   </button>`;
 }).join('');
}
function groupLabel(g){return (g.p===-1?'Stray':colors[g.p])+' · '+g.size+(g.size===1?' body':' bodies')+' · '+(g.wounds?'Injured':g.closed?'Scored':g.open+' open')}


function pick(i){
 if(!mine()||covered||busy||!state.racks[Coil.side(state)][i])return;
 if(slot===i){rotate();return}
 invalid=null;slot=i;preview='';orient=legal.find(m=>m.slot===i)?.r||0;message='';render();
}
function rotate(){
 if(slot<0)return;
 invalid=null;
 if(options.some(m=>m.r!==orient)||!options.length){
   orient=1-orient;
   if(!options.some(m=>m.k===preview&&m.r===orient))preview='';
   message='Turned 180°. Tap a space to preview.';
 }else message='Only one orientation fits this tile.';
 render();
}
function explainAt(k,why){
 preview='';message='';invalid={...why,k};render();
 const el=app.querySelector('.reason');
 if(el.getBoundingClientRect().bottom>innerHeight)el.scrollIntoView({block:'nearest'});
}
function cell(k){
 const fits=options.filter(m=>m.k===k);invalid=null;
 if(fits.length){
   if(preview===k&&fits.length>1)orient=1-orient;
   else if(!fits.some(m=>m.r===orient))orient=fits[0].r;
   preview=k;message='';render();return;
 }
 if(slot>=0&&mine()&&!covered&&!busy){
   const why=Coil.explain(state,slot,k,orient,graph);
   if(why)return explainAt(k,why);
 }
 const t=state.board[k],g=graph.group[k];
 if(t)message=g?groupLabel(g)+(t.healed?' · Repaired':t.tag==='c'||t.tag==='a'?' · Armored':''):t.tag==='t'?'Todd · 1 point':t.tag==='s'?'Starter · Four independent heads':'Each black head starts a separate snake.';
 else message='Select a tile from the rack first.';
 render();
}
function swapDialog(){
 const swap=normalMoves.find(m=>m.action==='Exchange');if(!swap)return;
 const p=Coil.side(state),rack=state.racks[p];swapSlots=[];
 const picker=swap.pick?`<p>Choose four tiles to replace. Keep the others. Swapping uses your turn.</p>
   <div class="swapGrid">${rack.map((id,i)=>`<button data-act="mark" data-index="${i}" aria-label="Tile ${i+1}, ${describe(id)}" aria-pressed="false">${Art.face(id,0,id[0]==='i'?(state.racks.length>2?4:1-p):p)}</button>`).join('')}</div>
   <b class="note" id="picked" role="status">0 of 4 selected</b>`:`<p>Trade all ${rack.length} tiles for a fresh rack. This uses your turn.</p>`;
 show(swap.pick?'Swap four tiles':'Swap your rack?',`${picker}<button data-act="confirmSwap" class="primary" ${swap.pick?'disabled':''}>Swap and end turn</button><button data-act="dismiss">Keep my tiles</button>`,'swap');
}
function markSwap(el){
 const i=+el.dataset.index;
 if(swapSlots.includes(i))swapSlots=swapSlots.filter(j=>j!==i);
 else if(swapSlots.length<4)swapSlots.push(i);
 el.setAttribute('aria-pressed',String(swapSlots.includes(i)));
 $('picked').textContent=swapSlots.length+' of 4 selected';
 for(const b of modal.querySelectorAll('[data-index]'))b.disabled=swapSlots.length===4&&!swapSlots.includes(+b.dataset.index);
 modal.querySelector('[data-act="confirmSwap"]').disabled=swapSlots.length!==4;
}
function passTurn(){
 if(!normalMoves.some(m=>m.action==='Pass'))return;
 const end=state.passes+1>=state.racks.length;
 show(end?'End the game?':'Pass your turn?',`<p>${end?'Every other side has passed. Passing now ends the match on points.':'Keep all your tiles and let the next player move.'}</p>
 <button class="primary" data-act="confirmPass">${end?'Pass and end game':'Pass turn'}</button><button data-act="dismiss">Keep playing</button>`,'passTurn');
}
async function commit(m){
 if(!m||busy||!mine()||covered||Coil.finish(state))return;
 if(prefs.haptics&&navigator.vibrate)navigator.vibrate(14);
 if(mode!=='live'){localMove(m);return}
 busy=true;render();
 try{await Rooms.act('move',{slot:m.slot,k:m.k,action:m.action,r:m.r,slots:m.slots})}
 catch(e){
   if(e.rule&&ruleNames[e.rule])explainAt(m.k,{rule:e.rule,text:e.message});
   else connectionError(e);
 }
 finally{busy=false;if(mode==='live'&&state)render()}
}
const contacts=new Map();let drag=null,pinch=0,skipClick=false;
const gap=()=>{const [a,b]=contacts.values();return Math.hypot(a.x-b.x,a.y-b.y)};
app.addEventListener('pointerdown',e=>{
 if(!e.target.closest('#arena')||guide)return;
 skipClick=false;
 contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
 drag={x:e.clientX-panX,y:e.clientY-panY,startX:e.clientX,startY:e.clientY};
 if(contacts.size===2)pinch=gap()/scale;
});
addEventListener('pointermove',e=>{
 if(!contacts.has(e.pointerId)||!drag)return;
 contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(contacts.size>1){scale=Math.min(5,Math.max(.62,gap()/Math.max(1,pinch)));skipClick=true;draw();return}
 if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<6&&!skipClick)return;
 skipClick=true;panX=e.clientX-drag.x;panY=e.clientY-drag.y;
 if($('plane'))$('plane').style.transform='translate('+panX+'px,'+panY+'px)';
});
for(const evt of ['pointerup','pointercancel'])addEventListener(evt,e=>{
 if(!contacts.delete(e.pointerId))return;
 if(contacts.size===0){drag=null;if(skipClick){draw();setTimeout(()=>skipClick=false,100)}}
 else drag=null;
});
function zoom(by){if(by)scale=Math.min(5,Math.max(.62,scale*by));else{scale=1;panX=panY=0}draw()}
// A tap outside even the dashed frontier should explain the adjacency rule.
app.addEventListener('click',e=>{
 if(slot<0||busy||guide||skipClick||!mine()||!['arena','plane'].includes(e.target.id))return;
 explainAt('',{rule:'adjacent',text:'Touch a tile along a full edge. A gap or a corner alone doesn’t count.'});
});
app.addEventListener('wheel',e=>{if(!guide&&e.target.closest('#arena')){e.preventDefault();zoom(e.deltaY<0?1.13:.88)}},{passive:false});
addEventListener('resize',()=>{if(state){draw();if(guide)light()}});


// Every checkpoint is reconstructed using ordinary positions and legal moves, so jumping is safe.
const lessons=[
 ['Pick a body','You’re Red. Tap the glowing straight body on your private rack of seven tiles.','start','b10','1,0','piece'],
 ['Start a snake','Tap the lit space to the right of the center. Its free black head can start your snake.','start','b10','1,0','cell'],
 ['Place a tile','Confirm Start. You play one tile per turn and draw a replacement automatically.','start','b10','1,0','place'],
 ['Grow it','Tap the space on the right to extend Red. All touching edges must match.','one','b10','2,0','cell'],
 ['Close for points','Tap the glowing space to cap Red with a black head. A snake needs at least two bodies to score.','two','h10','3,0','cell'],
 ['Bank two','Confirm Close to earn two points. Each healthy body scores one. Heads don’t score.','two','h10','3,0','place'],
 ['Injure','Now you’re Blue. Stack the matching injury on the marked red body. This freezes Red’s snake.','hurt','i10','1,0','cell'],
 ['Heal','Back to Red. Tap the injury to cover it with the same shape. Repaired bodies and armor can’t be injured.','heal','b10','1,0','cell'],
 ['Turn a piece','Join Red to Blue. Tap Turn to rotate this corner 180°. Tiles always stay horizontal.','steal','b3','1,-1','rotate'],
 ['Connect to steal','Tap the corner between both snakes. Connecting your body to Blue flips the entire blue snake.','steal','b3','1,-1','cell'],
 ['Steal the snake','Confirm Steal. You now own all three bodies. Connecting a free head to a rival also steals it.','steal','b3','1,-1','place'],
 ['Go rogue','Touch the layout along a blank edge. A loose body is a stray until either player claims it with a head.','one','b10','1,1','cell'],
 ['Ready to play','First to 13 wins. Todd scores one by himself. Tap a body to inspect a snake. Revisit these lessons in Settings.','two','h10','3,0','finish']
];
function lesson(){
 if(guide)return;
 cancelBot();close();
 guide={mode,state,seat,covered,scale,panX,panY};
 mode='lesson';seat=0;covered=false;
 const panel=document.createElement('aside');panel.id='coach';panel.setAttribute('aria-label','Interactive tutorial');
 document.body.append(panel);document.body.classList.add('teach');app.className='playing';window.scrollTo(0,0);
 teach(0);
}
function teach(index){
 if(index>=lessons.length){exitLesson();return}
 if(index<0)index=0;
 lessonIndex=index;
 const [title,text,scene,id,k,task]=lessons[index];
 state=Coil.start();state.racks=[['b10','b3','a5','h5','i6','h11','c1'],['i10','b5','h15','c1','b3','h7','a5']];
 const b=state.board;
 if(scene!=='start'){
   state.ply=4;
   b['1,0']=Coil.tile('b10',0,0);
   if(scene!=='one')b['2,0']=Coil.tile('b10',0,0);
   if(scene==='hurt')state.turn=1;
   if(scene==='heal')b['1,0']=Coil.tile('i10',0,0);
   if(scene==='steal'){
     delete b['2,0'];b['1,0']=Coil.tile('b6',1,0);b['0,-1']=Coil.tile('b6',0,1);
   }
 }
 state.racks[state.turn][0]=id;
 clearMove(true);
 if(task!=='piece'){
   slot=0;
   const move=Coil.moves(state).find(m=>m.slot===0&&m.k===k);
   orient=task==='rotate'?0:move.r;
   if(task==='place')preview=k;
   if(task==='finish'){state=Coil.apply(state,move);clearMove()}
 }
 $('coach').innerHTML=`<div class="row">
 <button data-act="prevStep" ${!index?'disabled':''} aria-label="Previous lesson">‹</button>
 <select id="step" aria-label="Jump to lesson">${lessons.map((l,i)=>`<option value="${i}" ${i===index?'selected':''}>${i+1}. ${l[0]}</option>`).join('')}</select>
 <button data-act="nextStep">${task==='finish'?'Finish':'Next'}</button>
 <button data-act="skip">${task==='finish'?'Play':'Skip'}</button></div>
 <p aria-live="polite">${text}</p>`;
 render();light();
}
function light(){
 if(!guide)return;
 const [,,,,k,task]=lessons[lessonIndex];
 const selector=task==='piece'?'[data-slot="0"]':task==='cell'?'[data-pos="'+k+'"]':task==='finish'?'[data-act="skip"]':'[data-act="'+task+'"]';
 document.querySelector(selector)?.classList.add('spot');
}
function teachClick(a,el){
 if(a==='prevStep')return teach(lessonIndex-1);
 if(a==='nextStep')return teach(lessonIndex+1);
 if(a==='skip')return exitLesson();
 if(!el.classList.contains('spot')){toast('Tap the gold highlight or choose Next.');return}
 if(a==='place'||(a==='cell'&&[3,6,7,11].includes(lessonIndex))){
   const move=a==='place'?selection:options.find(m=>m.k===el.dataset.pos);
   state=Coil.apply(state,move);clearMove();render(true);ping(move.gain?'prize':'move');
   const mark=lessonIndex;
   const snapshot=guide;setTimeout(()=>{if(guide===snapshot&&mark===lessonIndex)teach(mark+1)},720);
 }else teach(lessonIndex+1);
}
function exitLesson(){
 if(!guide)return;
 Rooms.save('tutorial','1');$('coach').remove();document.body.classList.remove('teach');
 ({mode,state,seat,covered,scale,panX,panY}=guide);guide=null;clearMove();
 if(pendingRoom){const r=pendingRoom;pendingRoom=null;roomUpdate(r,true);return}
 if(mode==='home')home();
 else if(mode==='lobby')lobby();
 else if(mode==='waiting')waiting(Rooms.current);
 else enter();
}


const safeCode=input=>String(input||'').trim().toUpperCase().replace(/[-\s]/g,'');
const passInput=id=>`<label class="field">Password (optional)<input id="${id}" type="password" maxlength="64" autocomplete="off" placeholder="Room password"></label>`;
function lobby(code=''){
 if(location.protocol==='file:'){show('Play online','<p>Open the hosted game to play across devices. Computer and pass &amp; play work in this offline copy.</p><a href="https://cgreeff.github.io/classic-arcade/games/coil/index.html">Open online arcade ↗</a>');return}
 close();mode='lobby';banner();app.className='';state=null;busy=false;
 app.innerHTML=`<div class="lobby">
  <div class="full stack"><h2>Online tables</h2><p>2–4 players · No account needed</p>
  ${Rooms.read('room')?'<button data-act="resumeOnline">Rejoin my last room</button>':''}<div id="error" class="error" role="alert"></div></div>
  <section class="panel stack create">
   <h3>Create a room</h3><p class="note">You host as Red. Invite friends with a link or room code.</p>
   <div id="setup" class="stack" data-mode="lobby">${setup('lobby')}</div>${tileChoice('lobby')}${passInput('newpass')}
   <label class="toggle"><input id="listed" type="checkbox">List in public lobby</label>
   <button data-act="create" class="primary">Create room</button>
   <p class="note">Unlisted by default. Waiting rooms expire after 15 minutes. Use a unique room password.</p>
  </section>
  <section class="panel stack join">
   <h3>Join a friend</h3><p class="note">Everyone uses the host’s rules and tiles. Your personal preferences stay saved.</p>
   <label class="field">Room code<input id="code" autocomplete="off" spellcheck="false" autocapitalize="characters" maxlength="10" placeholder="ABC2345"></label>${passInput('pass')}
   <div class="field">Team preference for 2v2${buttons('team',['Any team','Red','Blue'],joinTeam+1)}</div>
   <button data-act="join" class="primary">Join room</button>
   <div class="barline separate"><b>Open rooms</b>${iconButton('refresh','refresh','Refresh public rooms')}</div>
   <div id="rooms"><p class="note">Looking for tables…</p></div>
  </section></div>`;
 $('code').value=code;window.scrollTo(0,0);refreshRooms();
}
async function refreshRooms(){
 const target=$('rooms');if(!target)return;
 try{
   const data=await Rooms.request('list');
   if(target!==$('rooms'))return;
   target.innerHTML=data.rooms.filter(r=>Rooms.alphabet.test(r.code)).map(r=>`<button data-act="listed" data-code="${r.code}" data-lock="${r.locked}">${r.code} <small>${formatLabels[formats.indexOf(r.rules?.format||'duel')]} · ${r.open||1} open</small> ${r.custom?`<small>Custom · ${r.total}</small>`:''} ${r.locked?ico('lock')+' Password':'Join '+ico('next')}</button>`).join('')||'<p class="note">No open tables right now. Create one or join with a code.</p>';
 }catch(e){target.textContent=e.message}
}
async function connect(op,el){
 if(busy)return;
 if($('error'))$('error').textContent='';
 const code=op==='read'?Rooms.read('room'):safeCode($('code')?.value);
 if(op==='create'){
   const problem=Coil.dealError(personalTiles,rulesForNew());if(problem){warn(problem);return}
 }
 if(op!=='create'&&!Rooms.alphabet.test(code)){warn('Enter the seven characters from your friend.');$('code')?.focus();return}
 const text=el.textContent;
 el.disabled=true;el.textContent='Connecting…';busy=true;
 try{
   const r=await Rooms.request(op,op==='create'?{first:chooseFirst(),rules:rulesForNew(),tileCounts:personalTiles,pass:$('newpass').value,listed:$('listed').checked}:{code,team:joinTeam,pass:op==='read'?'':$('pass').value});
   if(!el.isConnected)return;
   close();cancelBot();busy=false;state=null;notice='';
   if(location.hash)history.replaceState(null,'',location.pathname+location.search);
   Rooms.bind(r,roomUpdate,connectionError);
 }catch(e){
   if(e.closed&&op==='read'){Rooms.save('room',null);home()}
   warn(e.message);
   el.disabled=false;el.textContent=text;
 }finally{busy=false}
}
function connectionError(e){
 if(e.closed){
   Rooms.save('room',null);Rooms.stop();
   if(guide){pendingRoom=null;guide.mode='home';guide.state=null}else home();
   toast(e.message);return;
 }
 notice=e.message.includes('reach the room')?'Connection interrupted. Retrying…':'';if(state&&!guide)render();warn(e.message);
}
function roomUpdate(r,changed){
 if(guide){pendingRoom=r;return}
 const old=notice;
 notice=r.ready&&r.lastSeen&&Date.now()-new Date(r.lastSeen).getTime()>65000?'Opponent may be away. The room stays open for two hours.':'';
 if(!changed){if(notice!==old&&state)render();return}
 const before=mode==='waiting'?waitingState:state,change=before&&before.rules&&r.state.rules&&Object.keys(before.rules).filter(k=>before.rules[k]!==r.state.rules[k]);
 if(change?.length){
   const o=r.state.rules;
   const labels={trade:tradeText(o),hand:o.hand+' tiles per rack',target:goalLabel(o),pass:o.pass?'Pass any turn':'Pass only when stuck',free:o.free?'Free start':'Center opening',bridge:o.bridge?'Bridge to claim':'Claim with heads',oneWound:o.oneWound?'One wound at a time':'Multiple wounds allowed'};
   if(r.seat!==0)toast('Host updated the rules · '+change.map(k=>labels[k]).join(' · '));
   if(['swap','passTurn'].includes(dialogAction))close();
 }
 if(!r.ready){waiting(r);if(r.seat!==0&&change?.length&&modal.open&&dialogAction==='rules')tableEditor(tableBack);return}
 const fresh=!state||mode!=='live',previous=state;
 state=r.state;mode='live';seat=r.seat;covered=false;busy=false;
 clearMove(true);
 if(fresh){banner();app.className='playing';window.scrollTo(0,0);close();if(!Rooms.read('tutorial')){lesson();return}}
 if(dialogAction==='result'&&!Coil.finish(state))close();
 if(change?.length&&modal.open&&r.seat!==0){
   if(dialogAction==='rules')tableEditor(tableBack);
   if(dialogAction==='settings')settings();
   if(dialogAction==='book')help();
 }
 render(!fresh);
 if(!fresh&&previous.ply!==state.ply)ping(state.last?.gain?'prize':'move');
 if(Coil.finish(state))result();
}
function waiting(r){
 if(mode!=='waiting')window.scrollTo(0,0);
 mode='waiting';seat=r.seat;waitingState=r.state;state=null;banner();app.className='';
 const s=r.state,o=Coil.settings(s),roster=r.occupied,count=roster.filter(Boolean).length;
 app.innerHTML=`<div class="panel room stack">
 <p class="kicker">${r.listed?'Public table':'Unlisted table'}${r.locked?' · Password':''} · ${formatNames[o.format]}</p>
 <h2>${seat===0?'Invite friends':'You’re '+player(s,seat)}</h2>
 <div class="roomcode"><span id="roomcode">${r.code}</span>${iconButton('copyCode','copy','Copy code')}</div>
 <p><span class="loader"></span> Waiting for players · ${count} of ${roster.length}</p>
 <div class="seats">${roster.map((inRoom,i)=>`<div class="${sideClass(Coil.side(s,i))} ${inRoom?'here':''}">${player(s,i)} <small>${seat===i?'You':i===0?'Host':inRoom?'Ready':'Open'}</small></div>`).join('')}</div>
 ${tableButton('waiting',s)}
 <button data-act="inventory" class="tileChoice"><span>Room tiles</span><b>${countText(s.tileCounts||Coil.defaults)}</b>${ico('next')}</button>
 <button class="primary" data-act="invite">${ico('copy')} Copy invite link</button>
 ${navigator.share?`<button data-act="share">${ico('share')} Share invite</button>`:''}
 <p class="note">${formatNotes[o.format]} ${r.locked?'Send the password separately. ':''}The match starts when every seat fills.</p>
 <button data-act="leave" class="subtle">${seat===0?'Close room':'Release my seat'}</button></div>`;
}
async function share(which){
 if(!Rooms.current)return;
 const url=location.origin+location.pathname+'#room='+Rooms.current.code;
 const text=which==='copyCode'?Rooms.current.code:url;
 try{
   if(which==='share'&&navigator.share){await navigator.share({title:'Snakes of Wrath · Join my table',url});return}
   await navigator.clipboard.writeText(text);toast(which==='copyCode'?'Room code copied':'Invite link copied');
 }catch(e){
   if(e.name!=='AbortError'){show('Copy invite','<input id="manual" aria-label="Invite" readonly>');$('manual').value=text;$('manual').select()}
 }
}
async function leave(){
 if(busy)return;busy=true;
 try{await Rooms.leave();home()}catch(e){connectionError(e)}finally{busy=false}
}
function menu(){
 close();
 if(guide){exitLesson();return}
 if(mode==='live'||mode==='waiting'){
   const canClose=seat===0||mode==='waiting'||Coil.seats(state)===2;
   const release=mode==='waiting'&&seat!==0;
   show('Leave table?',`<p>You can rejoin later from this browser.${canClose&&!release?' Closing the room ends it for everyone.':release?' Release your seat to let another player join.':' Your seat stays reserved. Only the host can close this room.'}</p><button data-act="home">Keep room and exit</button>${canClose?`<button data-act="leave">${release?'Release my seat':'Close room for everyone'}</button>`:''}<button class="primary" data-act="dismiss">Stay here</button>`);return;
 }
 home();
}

addEventListener('hashchange',()=>{
 const link=safeCode(location.hash.match(/^#room=([a-z0-9]+)$/i)?.[1]);
 if(!Rooms.alphabet.test(link)||guide)return;
 if(mode==='home')lobby(link);
 else if(mode==='lobby'&&$('code')){
   // Keep the current directory request when a new invite only changes the URL fragment.
   $('code').value=link;$('pass').value='';$('error').textContent='';
   $('code').scrollIntoView({block:'nearest'});
 }
});
function dismiss(){
 if(dialogAction==='counts'){finishCounts(false);return}
 if(dialogAction==='rules'){if(!savingRules)ruleBack();return}
 const hand=dialogAction==='pass';close();if(hand)home();
}
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='step'){teach(+t.value);return}
 if(t.dataset.pref){prefs[t.dataset.pref]=t.checked;preferences();if(state)draw();ping()}
});
modal.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-act]');if(!el||el.disabled)return;
 const a=el.dataset.act;if(skipClick&&a==='cell')return;
 ping();if(guide)return teachClick(a,el);
 if(a==='set'){
   const {key,val}=el.dataset;
   if(key==='team')joinTeam=+val-1;
   else{
     prefs[key]=Number(val);
     if(key==='format'){
       if(prefs.side>=Coil.formats[format()])prefs.side=0;
       if(prefs.first>Coil.formats[format()])prefs.first=0;
     }
     preferences();
   }
   for(const b of el.parentNode.children)b.setAttribute('aria-pressed',String(b===el));
   if(key==='level'){
     $('difficulty').textContent=difficulty[prefs.level];
     if(mode==='solo'){saveLocal();if(!mine()&&!Coil.finish(state))bot();render()}
   }
   if(key==='format'||key==='swap'){
     updateSetup();if(dialogAction==='settings')settings();
   }
   return;
 }
 switch(a){
   case 'solo':case 'local':startOptions(a);break;
   case 'begin':begin(el.dataset.mode);break;
   case 'resume':resume();break;
   case 'online':lobby();break;
   case 'resumeOnline':await connect('read',el);break;
   case 'refresh':refreshRooms();break;
   case 'join':case 'create':await connect(a,el);break;
   case 'listed':
     $('code').value=el.dataset.code;
     if(el.dataset.lock==='true'){$('pass').focus();warn('Enter the password for this table.')}
     else await connect('join',el);
     break;
   case 'share':case 'invite':case 'copyCode':share(a);break;
   case 'sync':Rooms.sync();toast('Checking the table…');break;
   case 'settings':settings();break;
   case 'table':tableEditor(el.dataset.back);break;
   case 'ruleBack':if(!savingRules)ruleBack();break;
   case 'rulePick':{
     const key=el.dataset.rule,val=el.dataset.value;
     ruleDraft[key]=key==='trade'?val:['pass','free','bridge','oneWound'].includes(key)?val==='true':Number(val);
     refreshRules();break;
   }
   case 'preset':{
     const later=el.dataset.kind==='later',format=ruleDraft.format;
     ruleDraft={...Coil.standard,format,...(later?{hand:8,trade:'four',pass:true,free:true}:{})};
     refreshRules();break;
   }
   case 'applyRules':await applyRules();break;
   case 'why':help(invalid?.rule);break;
   case 'counts':editCounts(el.dataset.back);break;
   case 'category':draft.group=el.dataset.group;drawCountRows();break;
   case 'changeCount':{
     const id=el.dataset.id;
     const n=Math.max(0,Math.min(Coil.maxTiles-1,(draft.counts[id]??0)+Number(el.dataset.add)));
     draft.counts[id]=n;$('qty-'+id).value=n;updateCounts();break;
   }
   case 'resetCounts':draft.counts={...Coil.defaults};drawCountRows();break;
   case 'saveCounts':finishCounts(true);break;
   case 'help':help();break;
   case 'tileKey':tileKey();break;
   case 'inventory':inventory();break;
   case 'compare':compare();break;
   case 'swap':swapDialog();break;
   case 'mark':markSwap(el);break;
   case 'pass':passTurn();break;
   case 'confirmPass':close();commit(normalMoves.find(m=>m.action==='Pass'));break;
   case 'confirmSwap':{
     const m=normalMoves.find(m=>m.action==='Exchange');
     if(!m)return close();
     const chosen=Coil.chooseSwap(m,swapSlots,state.racks[Coil.side(state)].length);
     close();commit(chosen);break;
   }
   case 'tutorial':lesson();break;
   case 'menu':menu();break;
   case 'home':home();break;
   case 'leave':leave();break;
   case 'dismiss':dismiss();break;
   case 'piece':pick(Number(el.dataset.slot));break;
   case 'rotate':rotate();break;
   case 'cell':cell(el.dataset.pos);break;
   case 'place':commit(selection);break;
   case 'stuck':if(el.dataset.type==='Exchange')swapDialog();else passTurn();break;
   case 'reveal':close();covered=false;render();break;
   case 'undo':undo();break;
   case 'in':zoom(1.32);break;
   case 'out':zoom(.75);break;
   case 'fit':zoom(0);break;
   case 'results':result();break;
   case 'rematch':
     if(mode==='live'){el.disabled=true;try{await Rooms.act('rematch')}catch(e){el.disabled=false;connectionError(e)}}
     else begin(mode,(state.first+1)%Coil.seats(state),Coil.settings(state),state.tileCounts||Coil.defaults,seat);
     break;
 }
});
function keypress(key){
 if(guide){
   if(key==='Escape')exitLesson();
   else if(key==='ArrowLeft')teach(lessonIndex-1);
   else if(key==='ArrowRight')teach(lessonIndex+1);
   else if(key==='Enter')document.querySelector('.spot')?.click();
   return;
 }
 if(key==='Escape'){if(modal.open)dismiss();else if(slot>=0&&state){clearMove();render()}else if(mode!=='home')menu();return}
 if(modal.open||!state)return;
 if(key==='Enter'&&selection)commit(selection);
 if(key==='r'||key==='R')rotate();
 if(/^[1-8]$/.test(key))document.querySelector('[data-slot="'+(Number(key)-1)+'"]')?.click();
}
addEventListener('keydown',e=>{
 if(/INPUT|SELECT/.test(e.target.tagName)||e.altKey||e.ctrlKey||e.metaKey)return;
 if(modal.open)return;
 if(guide&&['Enter','ArrowLeft','ArrowRight','Escape'].includes(e.key)){e.preventDefault();keypress(e.key);return}
 if(e.key==='Enter'&&e.target.tagName==='BUTTON')return;
 keypress(e.key);
});
let padLast=[],padEl=null;
const padLayouts=new Map();
function mappedButtons(p){
 const sig=[p.id||'controller',p.buttons.length,p.axes.length,p.mapping||'raw'].join('/');
 if(!padLayouts.has(sig)){
   let layout=null;
   try{layout=JSON.parse(localStorage.getItem('arc.layout3.'+sig))}catch{}
   padLayouts.set(sig,layout);
 }
 const layout=padLayouts.get(sig);
 function value(b){
   if(typeof b==='number')return p.buttons[b]?.pressed||p.buttons[b]?.value>.5?1:0;
   if(!b)return 0;
   if(b.hat!=null)return Math.abs((p.axes[b.a]??b.base)-b.hat)<.08?1:0;
   return ((p.axes[b.a]??b.base)-b.base)*b.sign;
 }
 const now=Array.from({length:18},(_,i)=>value(layout?.btn?.[i]??i)>.45);
 const axis=i=>layout?.stick?.[i]?value(layout.stick[i]):p.axes[i]||0;
 now[12]||=axis(1)<-.55;now[13]||=axis(1)>.55;now[14]||=axis(0)<-.55;now[15]||=axis(0)>.55;
 return now;
}
function pads(){
 let list;
 try{list=navigator.getGamepads?.()||[]}catch{return}
 Array.from(list).forEach((p,j)=>{
   if(!p){padLast[j]=[];return}
   const now=mappedButtons(p);
   const prev=padLast[j]||now;padLast[j]=now;
   const press=i=>now[i]&&!prev[i];
   if(mode==='local'&&!guide&&[...list].filter(Boolean).length>1&&[...list].filter(Boolean).indexOf(p)!==state.turn%[...list].filter(Boolean).length)return;
   if(dialogAction==='rules'&&(press(4)||press(5)))modal.querySelector('.ruleScroll').scrollBy(0,press(4)?-170:170);
   else if(dialogAction==='book'&&(press(12)||press(13)))modal.querySelector('.bookScroll').scrollBy(0,press(12)?-125:125);
   else if(press(1))keypress('Escape');
   else if(press(9)){if(modal.open)dismiss();else if(!guide)settings()}
   else if((press(8)||(now[4]&&now[5]&&(press(4)||press(5))))&&!guide&&!modal.open)help();
   else if(press(11)&&state&&!guide&&!modal.open)zoom(0);
   else if(dialogAction==='counts'&&(press(4)||press(5))){
     const at=groups.findIndex(([key])=>key===draft.group);
     draft.group=groups[(at+(press(5)?1:groups.length-1))%groups.length][0];drawCountRows();
     padEl=modal.querySelector('[data-group][aria-pressed="true"]');padEl.focus();
   }
   else if(guide){
     if(press(0))keypress('Enter');
     if(press(14)||press(15))keypress(press(14)?'ArrowLeft':'ArrowRight');
   }else if((press(4)||press(5))&&legal.length&&state&&!modal.open){
     const valid=Array.from(new Set(legal.map(m=>m.slot)));
     const next=slot<0?(press(4)?valid.at(-1):valid[0]):valid[(valid.indexOf(slot)+(press(4)?-1:1)+valid.length)%valid.length];
     if(next!==slot)pick(next);
   }else if(press(2)&&state&&selection&&!modal.open)commit(selection);
   else if(press(3))keypress('r');
   else if(press(0)||[12,13,14,15].some(press)){
     const els=[...(modal.open?modal:document).querySelectorAll('button:enabled,a,input')].filter(x=>x.getClientRects().length&&!x.closest('dialog:not([open])')&&(!x.matches('.cell')||options.some(m=>m.k===x.dataset.pos))&&!x.matches('.unavailable'));
     let i=els.indexOf(padEl);
     if(press(0)){if(i>=0){padEl.click();return}}
     if(i<0){
       const priority=dialogAction==='counts'?'[data-group][aria-pressed="true"]':modal.open?'.primary':state&&selection?'[data-act="place"]':state&&slot>=0?'.cell':state?'.piece,[data-act="stuck"],[data-act="results"]':'.primary';
       i=Math.max(0,els.findIndex(x=>x.matches(priority)));
     }
     else i=(i+(press(12)||press(14)?-1:1)+els.length)%els.length;
     padEl?.classList.remove('pad-focus');padEl=els[i];
     padEl?.classList.add('pad-focus');padEl?.focus({preventScroll:true});padEl?.scrollIntoView({block:'nearest'});
   }
 });
 requestAnimationFrame(pads);
}
preferences();const invite=safeCode(location.hash.match(/^#room=([a-z0-9]+)$/i)?.[1]);
if(Rooms.alphabet.test(invite))lobby(invite);else{
 home();
 const params=new URLSearchParams(location.search);
 if(params.get('view')==='counts')editCounts();
 else if(params.get('view')==='tiles')inventory();
 else if(params.get('view')==='rules')compare();
 else if(params.get('view')==='table')tableEditor('');
 else if(params.get('view')==='book')help();
 else if(params.get('view')==='online')lobby();
 else if(params.get('players')==='2'){prefs.format=0;prefs.side=Math.min(1,prefs.side);prefs.first=Math.min(2,prefs.first);startOptions('local')}
}
if(navigator.getGamepads)requestAnimationFrame(pads);
