// Public project key only. Each seat is bound to a browser-generated random credential.
// Realtime messages are wake-up signals only. Only the match service can advance play.
const Rooms=(()=>{
 const project='otgtrcuwgpmehxnqnwst.supabase.co',apikey='sb_publishable_jOaWGuJ9BSAcN-0NzhZrpQ_AFhMsFYb';
 let token,session,sock,heartbeat,watch,retry,refreshing=false,receive,failure,last=0;
 const alphabet=/^[A-HJ-NP-Z2-9]{7}$/;
 const read=(key)=>{try{return localStorage.getItem('cc.'+key)}catch{return null}};
 const save=(key,v)=>{try{v?localStorage.setItem('cc.'+key,v):localStorage.removeItem('cc.'+key)}catch{}};
 function credential(){
   if(!token)token=read('seat');
   if(!token||!/^[a-f0-9]{64}$/.test(token)){
     token=Array.from(crypto.getRandomValues(new Uint8Array(32)),i=>i.toString(16).padStart(2,'0')).join('');
     save('seat',token);
   }
   return token;
 }
 async function request(op,args={}){
   const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),12500);
   let data;
   try{
     const res=await fetch('https://'+project+'/functions/v1/coil',{method:'POST',headers:{apikey,'content-type':'application/json'},
         body:JSON.stringify({...args,op,clientSet:4,token:credential()}),signal:ctl.signal,cache:'no-store',referrerPolicy:'no-referrer',keepalive:op==='leave'});
     if(!res.ok)throw Error();
     data=await res.json();
   }catch{throw Error('Couldn’t reach the room service. Check your connection and retry.')}
   finally{clearTimeout(timer)}
   if(data.error)throw Object.assign(Error(data.error),{closed:!!data.closed,rule:data.rule});
   return data;
 }
 function stop(){
   session=null;
   clearInterval(watch);clearInterval(heartbeat);clearTimeout(retry);
   if(sock){sock.close();sock=null}
 }
 function pulse(topic,event,payload,ref=null){
   if(sock?.readyState===1)sock.send(JSON.stringify({topic,event,payload,ref}));
 }
 function notify(){
   if(session)pulse('realtime:'+session.channel,'broadcast',{type:'broadcast',event:'sync',payload:{rev:session.rev}});
 }
 function socket(room){
   if(room!==session?.channel)return;
   let ws;
   try{ws=sock=new WebSocket('wss://'+project+'/realtime/v1/websocket?apikey='+apikey+'&vsn=1.0.0')}catch{return}
   const topic='realtime:'+room;
   ws.onopen=()=>{
     if(sock!==ws)return;
     pulse(topic,'phx_join',{config:{broadcast:{self:false,ack:false},presence:{enabled:false},postgres_changes:[],private:false}},'1');
     heartbeat=setInterval(()=>pulse('phoenix','heartbeat',{},String(Date.now())),22000);
   };
   ws.onmessage=e=>{
     if(sock!==ws)return;
     try{
       const m=JSON.parse(e.data);
       if(m.event==='phx_reply'&&m.ref==='1'){notify();sync()}
       if(m.topic===topic&&m.event==='broadcast'&&m.payload?.event==='sync'&&Date.now()-last>120)sync();
     }catch{}
   };
   ws.onclose=()=>{
     if(sock!==ws)return;
     clearInterval(heartbeat);sock=null;
     if(session)retry=setTimeout(()=>socket(room),3500);
   };
 }
 function update(data){
   if(data.channel!==session?.channel||data.rev<session.rev)return;
   const changed=data.rev>session.rev;
   session=data;last=Date.now();receive(data,changed);
 }
 async function sync(){
   if(!session||refreshing||document.hidden)return;
   const {channel,code}=session;
   refreshing=true;
   try{update(await request('read',{code}))}
   catch(e){if(channel===session?.channel)failure(e)}
   finally{refreshing=false}
 }
 function bind(data,onUpdate,onError){
   stop();session=data;receive=onUpdate;failure=onError;save('room',data.code);
   socket(data.channel);
   watch=setInterval(()=>{if(Date.now()-last>5000)sync()},3200);
   receive(data,true);
 }
 async function act(op,move){
   if(!session)return;
   const {rev,code}=session;
   const data=await request(op,{code,rev,...(op==='rules'?{rules:move}:{move})});
   if(!session||session.code!==code)return;
   update(data);notify();
   if(data.rev===rev)sync();
   if(op==='rules'&&!Object.keys(move).every(k=>data.state.rules?.[k]===move[k]))throw Error('The table changed. Review your settings and apply again.');
   return data;
 }
 async function leave(){
   if(!session)return;
   const data=session;
   await request('leave',{code:data.code});
   if(session?.channel===data.channel){notify();stop();save('room',null)}
 }
 addEventListener('online',sync);
 addEventListener('visibilitychange',sync);
 addEventListener('pageshow',sync);
 return {request,bind,act,leave,stop,sync,read,save,alphabet,get current(){return session}};
})();
