// No bag peeking. Hard and Expert model a possible reply from a sample of the printed pieces.
function think(s,level){
  const {moves,inspect,deck,lay}=Coil;
  const p=Coil.side(s),n=s.racks.length,rnd=Math.random,goal=Coil.settings(s).target;
  const meta=inspect(s.board,n),actions=moves(s,s.racks[p],meta),list=actions.filter(m=>m.k);
  const trade=m=>{
    if(!m?.pick)return m;
    // Prefer to keep pieces with immediate uses and trade duplicates.
    const seen=new Set();
    const sorted=s.racks[p].map((id,i)=>{
      const value=list.some(x=>x.slot===i)?2:0,duplicate=seen.has(id);seen.add(id);
      return {i,value:value+(!duplicate?1:0)+rnd()*.3};
    }).sort((a,b)=>a.value-b.value);
    return Coil.chooseSwap(m,sorted.slice(0,4).map(x=>x.i),s.racks[p].length);
  };
  // A custom set may leave only unplayable pieces. Don't trade forever
  // after the other seat has passed and no placement is possible.
  if(!list.length)return s.passes||s.last?.action==='Exchange'?actions[0]:trade(actions.at(-1));
  const exchange=actions.find(m=>m.action==='Exchange');
  if(exchange&&!s.passes&&list.every(m=>m.action==='Rogue')&&s.last?.action!=='Exchange')return trade(exchange);
  if(level===0&&rnd()<.55)return list[Math.floor(rnd()*list.length)];
  const rank=(m,side)=>{
    if(!m?.k)return 0;
    if(goal&&m.gain+s.score[side]>=goal)return 500;
    if(m.action==='Injure')return 4.5+1.8*m.size+(m.open===1?1.5:0);
    if(m.action==='Heal')return 4+1.8*m.size+5*m.gain;
    const val=m.gain*5.2+m.taken*4+m.claimed*1.9;
    const shape=['a','c'].includes(m.id[0])?.9:0;
    if(m.action==='Rogue')return m.id[0]==='h'?.9:.35;
    if(m.action==='Todd')return 6.2;
    return val+shape+2.1+(m.size>1&&m.open===1?2.7:0)+Math.min(2,m.size*.5)-Math.max(0,m.open-1)*.8;
  };
  const noise=[8,3,1,.35][level];
  const best=new Map();
  for(const m of list){
    const id=m.k+'/'+m.id+'/'+m.r;
    if(!best.has(id))best.set(id,{m,v:rank(m,p)+rnd()*noise});
  }
  const top=[...best.values()].sort((a,b)=>b.v-a.v);
  if(level<2||top[0].v>=500)return top[0].m;
  const high=level===3, pool=deck(s).slice(1),known=s.racks[p].concat(Object.values(s.board).map(t=>t.id));
  known.forEach(id=>{const i=pool.indexOf(id);if(i>=0)pool.splice(i,1)});
  const sample=high?[...new Set(pool)]:Array.from({length:7},()=>pool[Math.floor(rnd()*pool.length)]).filter(Boolean);
  const search=top.slice(0,high?16:7);
  for(const a of search){
    const {m}=a,board=lay(s.board,m,p),info=inspect(board,n);
    const opened=s.racks.map((_,i)=>!Coil.opening(s,i));opened[p]=true;
    const q={...s,turn:(s.turn+1)%Coil.seats(s),board,opened,ply:s.ply+1,score:info.score};
    const replies=moves(q,sample,info);
    let threat=0;
    for(const r of replies)threat=Math.max(threat,rank(r,Coil.side(q)));
    a.v-=threat>=500?90:threat*(high?.81:.48);
    if(high){
      const scores=Array(n).fill(0);
      for(const g of info.chains)if(g.p!==-1&&!g.closed)scores[g.p]+=g.size*(g.wounds?.25:g.open===1?1.32:.85);
      a.v+=(scores[p]-Math.max(...scores.filter((_,i)=>i!==p)))*.7;
      const follow=moves({...q,turn:p},s.racks[p].filter((_,i)=>i!==m.slot),info);
      a.v+=Math.min(22,follow.reduce((t,r)=>Math.max(t,rank(r,p)),0))*.34;
    }
  }
  return search.sort((a,b)=>b.v-a.v)[0].m;
}
if(typeof importScripts==='function'){
  importScripts('rules.js?v=5');
  onmessage=e=>postMessage(think(e.data.state,e.data.level));
}
if(typeof module!=='undefined')module.exports=think;
