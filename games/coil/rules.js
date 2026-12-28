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
 function start(first=0,random=Math.random,swapAny=false,counts=defaults){
   const set=expand(counts),bag=shuffle(set.slice(1),random);
   // Tiny sets cannot fund a redraw. If an opening body is missing, swap one
   // in from the bag or the other rack without taking its last playable body.
   if(bag.length<21){
     for(const offset of [0,7]){
       if(bag.slice(offset,offset+7).some(isOpener))continue;
       const other=7-offset,keep=bag.findIndex((id,i)=>i>=other&&i<other+7&&isOpener(id));
       const source=bag.findIndex((id,i)=>i!==keep&&isOpener(id));
       const target=offset+Math.floor(random()*7);
       [bag[target],bag[source]]=[bag[source],bag[target]];
     }
   }
   return {setVersion:2,tileCounts:{...counts},swapAny,turn:first,first,ply:0,passes:0,racks:[bag.splice(0,7),bag.splice(0,7)],bag,
     board:{'0,0':tile('start',0,-1)},score:[0,0],last:null};
 }
 function inspect(board){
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
   let score=[0,0];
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
   if(Math.max(...s.score)>=13)return '13 points reached';
   if(!s.racks[0].length&&!s.racks[1].length)return 'All tiles played';
   if(s.passes>=2)return 'Both players passed';
   return '';
 }
 // A forced pass or exchange does not consume the player's first placement.
 function opening(s,p=s.turn){
   return s.opened ? !s.opened[p] : s.ply===0 || (s.ply===1 && s.first!==p);
 }
 function moves(s,hand=s.racks[s.turn],info=inspect(s.board)){
   if(finish(s))return [];
   const out=[],{group,frontier}=info,{turn:p,board}=s,firstPlay=opening(s);
   hand.forEach((id,slot)=>{
     if(!id)return;
     for(let r=0;r<2;r++){
       const {b,h,ports,tag}=face(id,r);
       if(r&&rot(b)===b&&rot(h)===h)continue;
       const base={id,r,slot,gain:0,flip:[],taken:0,open:0,size:0,claimed:0};
       if(!firstPlay&&(tag==='i'||tag==='b'||tag==='a')){
         for(const k in group){
           const g=group[k],v=board[k];
           if(v.b!==b||v.h||g.p===-1)continue;
           const hurt=tag==='i'&&v.tag==='b'&&!v.healed&&g.p!==p&&(s.setVersion?g.open>0:!g.closed);
           const heal=tag!=='i'&&v.tag==='i'&&g.p===p;
           if(!hurt&&!heal)continue;
           out.push({...base,k,action:hurt?'Injure':'Heal',size:g.size,open:g.open,
             gain:heal&&!g.open&&g.wounds===1?g.size:0});
         }
       }
       if(tag==='i')continue;
       places:for(const z of frontier){
         if((ports&z.touched)!==z.required)continue;
         if(firstPlay&&!z.near.some((k,d)=>k==='0,0'&&(b&dirs[d])))continue;
         const linked=new Set(),capped=new Map();
         let head=0,contacts=0;
         for(let j=0;j<4;j++)if(z.required&dirs[j]){
           const q=z.near[j],g=group[q];
           if(board[q].h&opp[j]){
             if(h&dirs[j])continue places;
             head++;
           }else if(b&dirs[j]){
             linked.add(g);contacts++;
           }else{
             if(g.p===1-p||g.wounds)continue places;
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
             // A stray stays still until a head is played directly on its path.
             // A terminal elsewhere on a mixed tile belongs to a different path.
             if(s.setVersion&&g.p===-1&&!capped.has(g))continue places;
             if(g.p===1-p){
               if(!own)continue places;
               m.taken+=g.size;
             }else if(g.wounds)continue places;
             if(g.p===-1&&own)m.claimed+=g.size;
             wounds+=g.wounds;
             ends+=g.open-(capped.get(g)||0);m.size+=g.size;
             if(g.p!==p)m.flip.push(...g.cells);
           }
           if(!ends&&m.size<2)continue;
           if(!ends&&!wounds)m.gain+=m.size;
           m.open=ends;
           m.action=m.taken?'Steal':m.claimed?'Claim':contacts?'Build':head?'Start':'Rogue';
         }
         for(const [g,count] of capped){
           if(linked.has(g))continue;
           if(g.p===-1){m.flip.push(...g.cells);m.claimed+=g.size}
           if(g.open===count){
             if(g.size<2)continue places;
             m.gain+=g.size;
           }
           if(!b){m.size+=g.size;m.open+=g.open-count}
           if(!m.taken)m.action=m.claimed?'Claim':'Cap';
         }
         if(m.gain&&tag!=='t'&&!m.taken)m.action='Close';
         out.push(m);
       }
     }
   });
   const blocked=!out.length;
   if(blocked)out.push({action:'Pass'});
   if((blocked||s.swapAny)&&hand.length&&s.bag.length>=hand.length)out.push({action:'Exchange'});
   return out;
 }
 const same=(a,b)=>!!a&&!!b&&a.slot===b.slot&&a.r===b.r&&a.k===b.k&&a.action===b.action;
 function lay(board,m,p){
   const next={...board};
   for(const k of m.flip)next[k]={...next[k],p};
   const t=tile(m.id,m.r,m.action==='Injure'?1-p:p);
   if(m.action==='Heal')t.healed=true;
   next[m.k]=t;return next;
 }
 function apply(s,m,random=Math.random){
   const p=s.turn,racks=s.racks.slice(),rack=racks[p]=s.racks[p].slice(),bag=s.bag.slice(),score=s.score.slice();
   let board=s.board;
   if(m.action==='Exchange'){
     racks[p]=bag.splice(0,rack.length);bag.push(...rack);shuffle(bag,random);
   }else if(m.action!=='Pass'){
     board=lay(board,m,p);score[p]+=m.gain;
     if(bag.length)rack[m.slot]=bag.pop();else rack.splice(m.slot,1);
   }
   const {action,k,gain,taken,claimed}=m;
   const opened=[!opening(s,0),!opening(s,1)];
   if(k)opened[p]=true;
   return {...s,board,score,racks,bag,opened,turn:1-p,ply:s.ply+1,passes:m.action==='Pass'?s.passes+1:0,last:{action,k,gain,taken,claimed,p}};
 }
 function privateView(s,seat){
   return {...s,racks:s.racks.map((r,i)=>i===seat?r:Array(r.length).fill(null)),bag:{length:s.bag.length}};
 }
 return {dirs,opp,adj,types,full,deck,defaults,checkCounts,maxTiles,start,opening,moves,apply,finish,same,face,tile,inspect,lay,privateView};
})();
if(typeof module!=='undefined')module.exports=Coil;
