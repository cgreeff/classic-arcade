// Ceramic tiles with separate, direction-specific head and body connectors.
// Each edge is matched to its neighbor in the rules engine.
const Art=(()=>{
  const colors=['#ca3324','#174a98','#007653','#8434a6','#606573'];
  const ink='#181924',milk='#fffaea';
  const flows={
   10:'M-2 50 C30 50 28 19 56 34 S90 80 116 60 Q131 47 152 50',
   5:'M75-2 C75 18 57 16 57 32 C57 55 93 45 93 68 C93 84 75 82 75 102',
   3:'M75-2 C75 17 45 17 45 41 C45 67 74 72 91 55 S116 28 133 41 Q143 50 152 50',
   6:'M75 102 C75 80 42 82 42 55 C42 29 69 27 91 45 S122 69 137 56 Q145 50 152 50',
   7:'M75-2 C75 19 97 20 97 50 S75 80 75 102 M97 50 Q121 39 152 50',
   11:'M-2 50 C19 50 28 81 55 67 S88 23 116 41 Q131 51 152 50 M75-2 Q96 16 78 48',
   15:'M-2 50 C26 50 42 77 75 50 S126 50 152 50 M75-2 C75 19 55 27 75 50 S75 81 75 102'
  };
  function body(mask,color,armor,mixed){
    // Leave a sliver of ivory between the neutral head and the neighboring bend.
    const bends={3:'M75-2 C75 19 60 25 65 44 C73 76 110 51 125 49 Q138 48 152 50',
      6:'M75 102 C75 81 60 75 65 56 C73 24 110 49 125 51 Q138 52 152 50'};
    const line=(mixed&&bends[mask])||flows[mask];
    function stroke(width,c,more=''){return `<path d="${line}" stroke="${c}" stroke-width="${width}" fill="none" ${more}/>`}
    let path=stroke(26,ink)+stroke(23,color)+stroke(2,milk,'stroke-dasharray="2 6" stroke-linecap="round"')
      +stroke(12,milk,'stroke-dasharray="1.6 8"')+stroke(8,color)
      +stroke(3,milk,'stroke-dasharray="1 8.6" stroke-linecap="round"');
    if(armor)path+=stroke(17,ink)+stroke(16,milk,'stroke-dasharray="1.9 9"');
    return path;
  }
  function head(i){
    const angle=i*90;
    return `<g transform="translate(${[75,150,75,0][i]} ${[0,50,100,50][i]}) rotate(${angle})">
      <path fill="${ink}" d="M-12-1H12C12 9 18 10 16 20Q15 30 4 39L0 41L-4 39Q-15 30-16 20C-18 10-12 9-12-1"/>
      <path fill="${milk}" d="M-13 14Q-6 14-4 24Q-13 24-13 14M13 14Q6 14 4 24Q13 24 13 14M0 5L4 10L0 16L-4 10ZM-9 6L-5 9L-8 11ZM9 6L5 9L8 11Z"/>
      <path d="M-10 17L-7 22M10 17L7 22" stroke="${ink}" stroke-width="2"/>
      <path d="M-5 30l2 4m8-4-2 4" stroke="${milk}" stroke-width="2"/></g>`;
  }
  const star=(x,y,r)=>`<path transform="translate(${x} ${y}) scale(${r})" fill="${ink}" d="M0-8L1-2L6-6L2-1L8 0L2 1L6 6L1 2L0 8L-1 2L-6 6L-2 1L-8 0L-2-1L-6-6L-1-2Z"/>`;
  const marks=star(18,16,.92)+star(123,82,.8)+star(31,78,.65)+star(129,17,.52)+
    [[28,22],[138,29],[34,11],[14,74],[116,22],[98,83],[53,17],[129,66],[46,89],[97,13],[23,58]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.6" fill="${ink}"/>`).join('');
  function face(id,r,p,healed=false){
    const t=Coil.face(id),color=colors[p],a=t.tag==='a'||t.tag==='c';
    let art=marks;
    if(t.tag==='s'){
      for(let i=0;i<4;i++)art+=`<path d="M06 29L6 16Q6 8 15 8H61V28Z" fill="${colors[i%2]}" transform="translate(${i%2?150:0} ${i>=2?100:0}) scale(${i%2?-1:1} ${i>=2?-1:1})"/>`;
      art+=[17,82].map(y=>`<path d="M9 ${y}H141m-130 6h130" stroke="${milk}" stroke-width="3" stroke-dasharray="3 5"/>`).join('');
      art+=star(75,50,1.1);
    }
    if(t.tag==='t'){
      art+=`<path d="M42 20C0 95 74 104 49 29C34-5 4 80 77 75S97 0 125 37S93 103 90 53" stroke="${ink}" fill="none" stroke-width="17"/><path d="M42 20C0 95 74 104 49 29C34-5 4 80 77 75S97 0 125 37S93 103 90 53" stroke="${milk}" stroke-width="4" stroke-dasharray="3 5" fill="none"/><path fill="${color}" stroke="${ink}" stroke-width="3" d="M79 87C96 72 58 55 61 25Q69 5 85 18Q113 5 107 35Q92 50 93 86Z"/><circle cx="77" cy="32" r="4"/><circle cx="96" cy="32" r="4"/>`;
    }
    if(t.b)art+=body(t.b,color,a,t.tag==='c');
    for(let i=0;i<4;i++)if(t.h&Coil.dirs[i])art+=head(i);
    if(t.tag==='i')art+=`<g transform="translate(77 50) rotate(22)"><circle r="17" fill="${milk}"/><path d="M-6-32H6L3 8L0 16L-3 8Z" fill="${ink}"/><path d="M-14-16H14" stroke="${ink}" stroke-width="5"/><path d="M8 4Q25 15 16 20Q5 23 8 4M-5 8Q-6 26-15 21Q-20 14-5 8" fill="#ea321a"/></g>`;
    if(a&&t.tag!=='c'&&t.b!==15)art+='<path fill="#151a23" d="M6 6H29V22L18 30L6 22Z"/><path d="M12 12L23 21M23 12L12 21" stroke="white" stroke-width="3"/>';
    if(healed)art+='<circle cx="17" cy="17" r="13" fill="#12654e"/><path d="M17 9V25M9 17H25" stroke="white" stroke-width="4"/>';
    return `<svg viewBox="0 0 150 100" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="1" width="148" height="98" rx="8" fill="#fff6d9" stroke="#c6a772" stroke-width="2"/><g transform="${r?'rotate(180 75 50)':''}">${art}</g></svg>`;
  }
  return {face};
})();
