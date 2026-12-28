// No bag peeking. Hard and Expert model a possible reply from a sample of the printed pieces.
function think(s,level){
  const {moves,inspect,deck,lay}=Coil;
  const meta=inspect(s.board),actions=moves(s,s.racks[s.turn],meta),list=actions.filter(m=>m.k);
  // A custom set may leave only unplayable pieces. Don't trade forever
  // after the other seat has passed and no placement is possible.
  if(!list.length)return s.passes||s.last?.action==='Exchange'?actions[0]:actions.at(-1);
  const exchange=actions.find(m=>m.action==='Exchange');
  if(exchange&&!s.passes&&list.every(m=>m.action==='Rogue')&&s.last?.action!=='Exchange')return exchange;
  const p=s.turn,rnd=Math.random;
  if(level===0&&rnd()<.55)return list[Math.floor(rnd()*list.length)];
  const rank=(m,side)=>{
    if(!m?.k)return 0;
    if(m.gain+s.score[side]>=13)return 500;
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
    const {m}=a,board=lay(s.board,m,p),info=inspect(board);
    const opened=[!Coil.opening(s,0),!Coil.opening(s,1)];opened[p]=true;
    const q={...s,turn:1-p,board,opened,ply:s.ply+1,score:info.score};
    const replies=moves(q,sample,info);
    let threat=0;
    for(const r of replies)threat=Math.max(threat,rank(r,1-p));
    a.v-=threat>=500?90:threat*(high?.81:.48);
    if(high){
      const scores=[0,0];
      for(const g of info.chains)if(g.p!==-1&&!g.closed)scores[g.p]+=g.size*(g.wounds?.25:g.open===1?1.32:.85);
      a.v+=(scores[p]-scores[1-p])*.7;
      const follow=moves({...q,turn:p},s.racks[p].filter((_,i)=>i!==m.slot),info);
      a.v+=Math.min(22,follow.reduce((t,r)=>Math.max(t,rank(r,p)),0))*.34;
    }
  }
  return search.sort((a,b)=>b.v-a.v)[0].m;
}
if(typeof importScripts==='function'){
  importScripts('rules.js?v=4');
  onmessage=e=>postMessage(think(e.data.state,e.data.level));
}
if(typeof module!=='undefined')module.exports=think;
