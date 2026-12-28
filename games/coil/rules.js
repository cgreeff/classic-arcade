// Snakes of Wrath, fan edition. North/east/south/west use bits 1,2,4,8.
// A tile's head ports are independent terminals. Only its body ports share a path.
const Coil=(()=>{
 const dirs=[1,2,4,8],dx=[0,1,0,-1],dy=[-1,0,1,0],opp=[4,8,1,2];
 const key=(x,y)=>x+','+y,adj=(x,y,d)=>key(x+dx[d],y+dy[d]);
 const bits=v=>dirs.reduce((n,d)=>n+!!(v&d),0);
 const rot=v=>((v&3)<<2)|(v>>2);
 const types={};
 function add(id,b,h,count){
   const make=(b,h)=>({id,b,h,ports:b|h,tag:id[0]});
   types[id]={count,forms:[make(b,h),make(rot(b),rot(h))]};
 }
 // The publisher gives a total of 90, not a distribution. Counts are a reconstruction.
 // Keep legacy IDs readable so a saved match never changes a tile or loses its rack.
 add('start',0,15,1);
 const runs=[
   // Edges  regular  armored  wounds
   [10,        6,       2,      2],
   [ 5,        4,       1,      1],
   [ 3,        9,       3,      5],
   [ 6,        8,       3,      3],
   [ 7,        4,       3,      1],
   [11,        3,       1,      1]
 ];
 for(const [mask,count,armor,wounds] of runs){
   add('b'+mask,mask,0,count);add('a'+mask,mask,0,armor);add('i'+mask,mask,0,wounds);
 }
 // One continuous, black-bellied junction. No matching injury tile.
 add('a15',15,0,3);
 for(const [mask,count] of [[10,4],[5,3],[7,2],[11,4],[15,2]])add('h'+mask,0,mask,count);
 add('c1',6,8,3);add('c2',3,8,5);add('c4',5,10,2);add('t',0,0,1);
 add('h3',0,3,0);add('h6',0,6,0);add('c3',5,8,0);
 const full=Object.keys(types).flatMap(id=>Array(types[id].count).fill(id));
 if(full.length!==90||full[0]!=='start')throw Error('Check the tile inventory');
 const previous={start:1,b10:10,b5:7,b3:8,b6:8,b7:4,b11:3,a10:2,a5:1,a3:2,a6:2,a7:1,a11:1,
   i10:3,i5:2,i3:2,i6:2,i7:1,i11:1,h10:5,h5:4,h3:4,h6:4,h7:3,h11:2,c1:2,c2:2,c3:2,t:1};
 const originalDeal=Object.keys(previous).flatMap(id=>Array(previous[id]).fill(id));
 // Only drawable pieces are customizable. The center tile is placed separately.
 const ids=Object.keys(types).filter(id=>id!=='start');
 const defaults=Object.freeze(Object.fromEntries(ids.map(id=>[id,types[id].count])));
 const maxTiles=250;
 const isOpener=id=>!!types[id].forms[0].b&&id[0]!=='i';
 function checkCounts(counts){
   if(!counts||typeof counts!=='object'||Array.isArray(counts)||Object.keys(counts).length!==ids.length)
     return {error:'Check all tile counts or restore defaults.'};
   let total=1,bodies=0,custom=false;
   for(const id of ids){
     const n=counts[id];
     if(!Object.hasOwn(counts,id)||!Number.isSafeInteger(n)||n<0||n>=maxTiles)
       return {error:'Use whole numbers from 0 to '+(maxTiles-1)+'.'};
     total+=n;
     if(isOpener(id))bodies+=n;
     if(n!==defaults[id])custom=true;
   }
   const error=total<15?'Use at least 15 tiles for the starter and two racks.':
     total>maxTiles?'Reduce the total to '+maxTiles+' tiles or fewer.':
     bodies<2?'Add at least two healthy bodies so both players can start.':'';
   return {total,bodies,custom,error};
 }
 function expand(counts){
   const {error,custom}=checkCounts(counts);
   if(error)throw new RangeError(error);
   return custom?['start',...ids.flatMap(id=>Array(counts[id]).fill(id))]:full;
 }
 const deck=s=>s?.tileCounts?expand(s.tileCounts):s&&!s.setVersion?originalDeal:full;
 const face=(id,r=0)=>types[id].forms[r];
 const tile=(id,r,p)=>({...face(id,r),r,p});
 function shuffle(a,random=Math.random){
   for(let i=a.length-1;i>0;i--){let j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
   return a;
 }
 // A seat takes a turn. A side owns a color, a rack, and a score.
 // Seats 0 and 2 are teammates, as are 1 and 3. Other formats are one seat per side.
 const formats=Object.freeze({duel:2,teams:4,trio:3,royale:4});
 const standard=Object.freeze({format:'duel',hand:7,trade:'blocked',pass:false,free:false,bridge:false,oneWound:false,target:13});
 const settings=s=>s?.rules||{...standard,trade:s?.swapAny?'any':'blocked'};
 const seats=s=>formats[s.rules?.format]||2;
 const side=(s,i=s.turn)=>i%s.racks.length;
 const sides=o=>o.format==='teams'?2:formats[o.format];
 const required=o=>1+o.hand*sides(o);
 function ruleError(o){
   if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length!==Object.keys(standard).length||
     !Object.keys(standard).every(k=>Object.hasOwn(o,k))||typeof o.format!=='string'||!Object.hasOwn(formats,o.format)||
     ![7,8].includes(o.hand)||!['blocked','any','four'].includes(o.trade)||typeof o.pass!=='boolean'||typeof o.bridge!=='boolean'||typeof o.oneWound!=='boolean'||
     typeof o.free!=='boolean'||![0,9,13,17,21].includes(o.target))return 'Check the table rules.';
   return '';
 }
 function dealError(counts,o){
   const bad=ruleError(o);if(bad)return bad;
   const {error,total,bodies}=checkCounts(counts);
   return error||(total<required(o)?'Use at least '+required(o)+' tiles for '+sides(o)+' racks of '+o.hand+'.':
     !o.free&&bodies<sides(o)?'Add at least '+sides(o)+' healthy bodies for the opening moves.':'');
 }
 function start(first=0,random=Math.random,swapAny=false,counts=defaults,rules){
   const o=rules===undefined?{...standard,trade:swapAny?'any':'blocked'}:rules;
   const bad=dealError(counts,o);
   if(bad||!Number.isInteger(first)||first<0||first>=formats[o.format])throw new RangeError(bad||'Choose a starting seat.');
   const n=sides(o),h=o.hand,bag=shuffle(expand(counts).slice(1),random);
   // On small deals without a redraw, protect one playable body per opening hand.
   if(!o.free&&bag.length<(n+1)*h){
     const keep=new Set();
     for(let i=0;i<n;i++){
       const a=i*h;
       const found=bag.findIndex((id,j)=>j>=a&&j<a+h&&isOpener(id));
       if(found>=0){keep.add(found);continue}
       const source=bag.findIndex((id,j)=>!keep.has(j)&&isOpener(id));
       const target=a+Math.floor(random()*h);
       [bag[target],bag[source]]=[bag[source],bag[target]];keep.add(target);
     }
   }
   return {setVersion:2,tileCounts:{...counts},...(rules?{rules:{...o}}:{}),swapAny:o.trade!=='blocked',turn:first,first,ply:0,passes:0,
     racks:Array.from({length:n},()=>bag.splice(0,h)),bag,board:{'0,0':tile('start',0,-1)},score:Array(n).fill(0),last:null};
 }
 // Never discard a player's tiles on a reduction. An overfull rack draws
 // again only after it falls below the new hand limit.
 function revise(s,o){
   const old=settings(s),bad=ruleError(o);
   if(bad)throw Error(bad);
   if(finish(s))throw Error('Start a new game to change these rules.');
   if(o.format!==old.format)throw Error('Choose the players before dealing.');
   if(o.free!==old.free&&s.ply)throw Error('Choose the opening before the first turn.');
   if(o.target&&o.target<=Math.max(...s.score))throw Error('Choose a goal higher than the leading score.');
   const counts=s.tileCounts||defaults,problem=dealError(counts,o);
   if(problem)throw Error(problem);
   let bag=s.bag,racks=s.racks;
   if(o.hand>old.hand){
     const missing=racks.reduce((v,r)=>v+Math.max(0,o.hand-r.length),0);
     if(missing>bag.length)throw Error('Too few tiles left to top up every rack.');
     bag=bag.slice();racks=racks.map(r=>r.concat(bag.splice(0,Math.max(0,o.hand-r.length))));
   }
   return {...s,rules:{...o},swapAny:o.trade!=='blocked',racks,bag};
 }
 function inspect(board,n=2){
   const group={},chains=[],spots=new Map();
   for(const k in board){
     const [x,y]=k.split(',').map(Number);
     for(let d=0;d<4;d++){
       const v=adj(x,y,d);
       if(!board[v]&&!spots.has(v))spots.set(v,{x:x+dx[d],y:y+dy[d],k:v});
     }
     if(!board[k].b||group[k])continue;
     const g={cells:[],open:0,heads:0,wounds:0,p:board[k].p},stack=[k];
     chains.push(g);
     while(stack.length){
       const v=stack.pop();
       if(group[v])continue;
       group[v]=g;g.cells.push(v);
       const t=board[v],[a,b]=v.split(',').map(Number);
       if(t.tag==='i')g.wounds++;
       for(let i=0;i<4;i++)if(t.b&dirs[i]){
         const w=adj(a,b,i),other=board[w];
         if(!other)g.open++;
         else if(other.h&opp[i])g.heads++;
         else if(other.b&opp[i])stack.push(w);
       }
     }
     g.size=g.cells.length;
     if(!g.heads&&g.open)g.p=-1;
     g.closed=!g.open&&!g.wounds&&g.size>=2;
   }
   const score=Array(Math.max(n,...Object.values(board).map(t=>t.p+1))).fill(0);
   for(const g of chains)if(g.closed&&g.p>=0)score[g.p]+=g.size;
   for(const t of Object.values(board))if(t.tag==='t')score[t.p]++;
   const frontier=Array.from(spots.values());
   for(const z of frontier){
     z.near=dirs.map((_,i)=>adj(z.x,z.y,i));
     z.required=dirs.reduce((m,d,i)=>board[z.near[i]]?.ports&opp[i]?m|d:m,0);
     z.touched=dirs.reduce((m,d,i)=>board[z.near[i]]?m|d:m,0);
   }
   return {group,chains,frontier,score};
 }
 function finish(s){
   const goal=s.rules?.target??13;
   if(goal&&Math.max(...s.score)>=goal)return goal+' points reached';
   if(s.racks.every(r=>!r.length))return 'All tiles played';
   if(s.passes>=s.racks.length)return s.racks.length>2?'Everyone passed':seats(s)===4?'Both teams passed':'Both players passed';
   return '';
 }
 // Team partners share a first placement. A pass or trade doesn't use it.
 function opening(s,p=side(s)){
   if(s.rules?.free)return false;
   return s.opened ? !s.opened[p] : s.ply===0 || (s.ply===1 && side(s,s.first)!==p);
 }
 const edges=['top','right','bottom','left'];
 const block=(why,rule,text)=>{if(why){why.rule=rule;why.text=text}return null};
 function stack(s,p,base,t,g,v,why){
   const hit=t.tag==='i';
   if(t.tag==='c'&&v.tag==='i')return block(why,'heal','The extra head changes the pattern. Repair with a matching body without heads.');
   if(!hit&&t.tag!=='b'&&t.tag!=='a')return block(why,'stack','Only injuries and matching repairs can cover a tile.');
   if(!g)return block(why,'stack','Only a body can be covered. Heads and Todd stay in place.');
   if(g.p===-1)return block(why,'stray','This loose body has no owner. Claim it with a head first.');
   if(hit){
     if(g.p===p)return block(why,'attack','You can only injure a rival’s snake.');
     if(v.tag==='a'||v.tag==='c')return block(why,'armor','The black band marks armor. This body can’t be injured.');
     if(v.healed)return block(why,'armor','The green cross marks a repair. This body is now protected.');
     if(g.wounds&&s.rules?.oneWound)return block(why,'attack','This snake is already wounded. Your table allows one injury per snake at a time.');
     if(v.tag==='i')return block(why,'attack','This body already has an injury. Choose a different body.');
     if(s.setVersion?!g.open:g.closed)return block(why,'attack','All ends are sealed. Only open snakes can be attacked.');
   }else{
     if(v.tag!=='i')return block(why,'stack','This tile is occupied. A healthy body can only cover an injury.');
     if(g.p!==p)return block(why,'heal','This wound belongs to a rival. You can only heal your own snake.');
   }
   if(v.b!==t.b)return block(why,hit?'attack':'heal','Match the exact shape here, with exits on the '+edges.filter((_,i)=>v.b&dirs[i]).join(' and ')+'.');
   return {...base,action:hit?'Injure':'Heal',size:g.size,open:g.open,gain:!hit&&!g.open&&g.wounds===1?g.size:0};
 }
 // Both the move generator and the rulebook use the same checks. In the hot
 // loop, omit "why" to skip creating diagnostic objects for rejected moves.
 function place(s,p,base,t,group,z,first,why){
   const {b,h,ports,tag}=t,{board}=s;
   if(tag==='i')return block(why,'attack','An injury goes on top of a matching rival body, never on empty space.');
   if(first&&!z.near.some((k,d)=>k==='0,0'&&(b&dirs[d])))return block(why,'opening','Your first body must connect directly to a black head on the center tile.');
   if((ports&z.touched)!==z.required){
     if(!why)return null;
     const j=dirs.findIndex(d=>(z.touched&d)&&((ports^z.required)&d));
     const edge=edges[j],v=board[z.near[j]];
     return block(why,'edges',z.required&dirs[j]?'Your blank '+edge+' edge blocks the open '+(v.h&opp[j]?'head':'body')+' next to it.':
       'Your '+edge+' edge leads into a blank side. It needs a matching path.');
   }
   const linked=new Set(),capped=new Map();
   let head=0,contacts=0;
   for(let j=0;j<4;j++)if(z.required&dirs[j]){
     const q=z.near[j],g=group[q];
     if(board[q].h&opp[j]){
       if(h&dirs[j])return block(why,'heads','Two heads meet at the '+edges[j]+' edge. Join that head with a body.');
       head++;
     }else if(b&dirs[j]){
       linked.add(g);contacts++;
     }else{
       if(g.p>=0&&g.p!==p)return block(why,'steal','That head would cap a rival’s snake. Steal it with a body first.');
       if(g.wounds)return block(why,'heal','This snake is injured. Heal it before you cap an end.');
       capped.set(g,(capped.get(g)||0)+1);
     }
   }
   const m={...base,k:z.k,flip:[],action:'Rogue'};
   if(tag==='t'){m.gain=1;m.action='Todd'}
   if(b){
     const own=head||[...linked].some(g=>g.p===p);
     let wounds=0,ends=bits(b)-2*contacts-head;
     m.size=1;
     for(const g of linked){
       if(s.setVersion&&g.p===-1&&!capped.has(g)&&!(s.rules?.bridge&&[...linked].some(a=>a.p===p)))
         return block(why,'stray',s.rules?.bridge?'Claim this stray with a head or a bridge from one of your own snakes.':'This body has no head. Claim it with a head directly on its path before building.');
       if(g.p>=0&&g.p!==p){
         if(!own)return block(why,'steal','You can’t extend a rival’s snake. Bridge it to your body or an open head to steal it.');
         m.taken+=g.size;
       }else if(g.wounds)return block(why,'heal','This snake has an injury. Heal every wound before extending it.');
       if(g.p===-1&&own)m.claimed+=g.size;
       wounds+=g.wounds;
       ends+=g.open-(capped.get(g)||0);m.size+=g.size;
       if(g.p!==p)m.flip.push(...g.cells);
     }
     if(!ends&&m.size<2)return block(why,'close','That would seal a one-body snake. It needs at least two bodies.');
     if(!ends&&!wounds)m.gain+=m.size;
     m.open=ends;
     m.action=m.taken?'Steal':m.claimed?'Claim':contacts?'Build':head?'Start':'Rogue';
   }
   for(const [g,count] of capped){
     if(linked.has(g))continue;
     if(g.p===-1){m.flip.push(...g.cells);m.claimed+=g.size}
     if(g.open===count){
       if(g.size<2)return block(why,'close','This cap would leave just one body. Add a second body first.');
       m.gain+=g.size;
     }
     if(!b){m.size+=g.size;m.open+=g.open-count}
     if(!m.taken)m.action=m.claimed?'Claim':'Cap';
   }
   if(m.gain&&tag!=='t'&&!m.taken)m.action='Close';
   return m;
 }
 function canStart(s,hand,info){
   // In a free-for-all a later seat can be boxed out of the center. If no tile
   // in its actual rack fits there, let that player make a normal move.
   if(!opening(s))return false;
   if(s.racks.length===2)return true;
   const near=info.frontier.filter(z=>z.near.includes('0,0'));
   return hand.some(id=>id&&types[id].forms.some(t=>t.b&&near.some(z=>place(s,side(s),{gain:0,taken:0,claimed:0},t,info.group,z,true))));
 }
 function explain(s,slot,k,r=0,info=inspect(s.board)){
   const p=side(s),hand=s.racks[p],id=hand[slot],t=id&&face(id,r),why={};
   if(finish(s))return {rule:'goal',text:'The match is over. Start a rematch to place more tiles.'};
   if(!t)return {rule:'turn',text:'Choose a tile from your rack first.'};
   const first=canStart(s,hand,info);
   if(first&&s.board[k])return {rule:'opening',text:k==='0,0'?'The starter stays in place. Put a healthy body beside it, facing one of its heads.':'Start next to the center. You can’t cover a tile on your opening move.'};
   if(first&&(!t.b||t.tag==='i'))return {rule:'opening',text:'A '+(t.tag==='i'?'wound':t.tag==='t'?'Todd tile':'head tile')+' can’t open a snake. Choose a healthy body that meets the center.'};
   if(s.board[k]){
     if(stack(s,p,{},t,info.group[k],s.board[k],why))return null;
   }else{
     const z=info.frontier.find(v=>v.k===k);
     if(!z)return {rule:'adjacent',text:'Touch an existing tile along one full edge. Corners and gaps don’t count.'};
     if(place(s,p,{gain:0,taken:0,claimed:0},t,info.group,z,first,why))return null;
   }
   return why;
 }
 function moves(s,hand=s.racks[side(s)],info=inspect(s.board)){
   if(finish(s))return [];
   const out=[],{group,frontier}=info,p=side(s),firstPlay=canStart(s,hand,info);
   hand.forEach((id,slot)=>{
     if(!id)return;
     for(let r=0;r<2;r++){
       const t=face(id,r),{b,h,tag}=t;
       if(r&&rot(b)===b&&rot(h)===h)continue;
       const base={id,r,slot,gain:0,flip:[],taken:0,open:0,size:0,claimed:0};
       if(!firstPlay&&(tag==='i'||tag==='b'||tag==='a')){
         for(const k in group){
           const v=s.board[k];if(v.b!==b||v.h)continue;
           const m=stack(s,p,base,t,group[k],v);
           if(m)out.push({...base,k,action:m.action,size:m.size,open:m.open,gain:m.gain});
         }
       }
       if(tag==='i')continue;
       for(const z of frontier){
         const m=place(s,p,base,t,group,z,firstPlay);
         if(m)out.push(m);
       }
     }
   });
   const blocked=!out.length,opts=settings(s);
   if(blocked||opts.pass)out.push({action:'Pass'});
   if(opts.trade==='four'){
     if(hand.length>=4&&s.bag.length>=4)out.push({action:'Exchange',pick:4});
   }else if((blocked||opts.trade==='any')&&hand.length&&s.bag.length>=hand.length)out.push({action:'Exchange'});
   return out;
 }
 const same=(a,b)=>!!a&&!!b&&a.slot===b.slot&&a.r===b.r&&a.k===b.k&&a.action===b.action;
 function lay(board,m,p){
   const next={...board};
   for(const k of m.flip)next[k]={...next[k],p};
   const t=tile(m.id,m.r,m.action==='Injure'?board[m.k].p:p);
   if(m.action==='Heal')t.healed=true;
   next[m.k]=t;return next;
 }
 function chooseSwap(m,slots,n){
   if(!m?.pick)return m;
   if(!Array.isArray(slots)||slots.length!==m.pick||new Set(slots).size!==m.pick||
     slots.some(i=>!Number.isInteger(i)||i<0||i>=n))throw Error('Choose four different tiles from your rack.');
   return {...m,slots:[...slots].sort((a,b)=>a-b)};
 }
 function apply(s,m,random=Math.random){
   const p=side(s),racks=s.racks.slice(),rack=racks[p]=s.racks[p].slice(),bag=s.bag.slice(),score=s.score.slice();
   let board=s.board;
   if(m.action==='Exchange'){
     if(settings(s).trade==='four'){
       const {slots}=chooseSwap({action:'Exchange',pick:4},m.slots,rack.length);
       if(bag.length<4)throw Error('There are fewer than four tiles left to draw.');
       const old=slots.map(i=>rack[i]);
       slots.forEach(i=>rack[i]=bag.shift());bag.push(...old);
     }else{
       racks[p]=bag.splice(0,rack.length);bag.push(...rack);
     }
     shuffle(bag,random);
   }else if(m.action!=='Pass'){
     board=lay(board,m,p);score[p]+=m.gain;
     if(bag.length&&rack.length<=(s.rules?.hand??7))rack[m.slot]=bag.pop();else rack.splice(m.slot,1);
   }
   const {action,k,gain,taken,claimed}=m;
   const opened=s.racks.map((_,i)=>!opening(s,i));
   if(k)opened[p]=true;
   return {...s,board,score,racks,bag,opened,turn:(s.turn+1)%seats(s),ply:s.ply+1,passes:m.action==='Pass'?s.passes+1:0,last:{action,k,gain,taken,claimed,p,...(seats(s)>2?{seat:s.turn}:{})}};
 }
 function privateView(s,seat){
   return {...s,racks:s.racks.map((r,i)=>i===side(s,seat)?r:Array(r.length).fill(null)),bag:{length:s.bag.length}};
 }
 return {dirs,opp,adj,types,full,deck,defaults,checkCounts,maxTiles,start,opening,moves,apply,finish,same,face,tile,inspect,lay,privateView,
   standard,formats,settings,seats,side,sides,required,ruleError,dealError,revise,canStart,explain,chooseSwap};
})();
if(typeof module!=='undefined')module.exports=Coil;
