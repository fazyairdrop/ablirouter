// Isometric layers share a common origin. Contacts and traces are laid out in board coordinates.
const plane='matrix(.92 .5 -.92 .5 0 0)';
const repeat=(count:number,draw:(i:number)=>string)=>Array.from({length:count},(_,i)=>draw(i)).join('');
const wire=(i:number)=>{
 const y=(i-7)*13;
 const end=250+((i*57)%145);
 const turn=i<7?-1:1;
 const bend=148+(7-Math.abs(i-7))*10;
 const offset=turn*(i%4===1?0:30);
 const path=`M105 ${y}H${bend}l${Math.abs(offset)} ${offset}H${end}`;
 return `<path class="trace" d="${path}"/><circle class="via" cx="${end}" cy="${y+offset}" r="3.2"/>
 ${i%3===1?`<path d="${path}" class="signal s${i%4}"/>`:''}`;
};
function slab(size:number,top:number,height:number,face:string,side:string,rim:string,radius=13){
 const plate=`<rect transform="${plane}" x="-${size}" y="-${size}" width="${size*2}" height="${size*2}" rx="${radius}"`;
 return `<g transform="translate(0 ${top})">${repeat(height,i=>`<g transform="translate(0 ${height-i})">${plate} fill="url(#${side})" stroke="url(#${side})" stroke-width="1.6"/></g>`)}${plate} fill="url(#${face})" stroke="${rim}" stroke-width="1.5"/></g>`;
}
export function processor(){
 const contacts=repeat(19,i=>`<rect x="100" y="${i*10-93}" width="25" height="6" rx="1" fill="url(#pin)"/>`);
 return `<svg class="processor" viewBox="-390 -263 780 526" fill="none" aria-hidden="true">
 <defs>
  <linearGradient id="edge"><stop stop-color="#101217"/><stop offset=".024" stop-color="#575961"/><stop offset=".06" stop-color="#272930"/><stop offset=".46" stop-color="#101115"/><stop offset=".49" stop-color="#38393e"/><stop offset=".505" stop-color="#646568"/><stop offset=".54" stop-color="#21232a"/><stop offset=".97" stop-color="#101114"/><stop offset="1" stop-color="#565963"/></linearGradient>
  <linearGradient id="case" x2=".83" y2="1"><stop stop-color="#4b4c51"/><stop offset=".32" stop-color="#313238"/><stop offset=".74" stop-color="#1b1c20"/><stop offset="1" stop-color="#303137"/></linearGradient>
  <linearGradient id="gold"><stop stop-color="#aa5c02"/><stop offset=".05" stop-color="#ffe09b"/><stop offset=".35" stop-color="#eb9612"/><stop offset=".5" stop-color="#fff4c6"/><stop offset=".57" stop-color="#f8bd40"/><stop offset=".94" stop-color="#ca7202"/><stop offset="1" stop-color="#ffdd6e"/></linearGradient>
  <linearGradient id="pin"><stop stop-color="#513310"/><stop offset=".4" stop-color="#ffcf73"/><stop offset=".85" stop-color="#edab36"/><stop offset="1" stop-color="#7c4e11"/></linearGradient>
  <linearGradient id="lid" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#47494e"/><stop offset=".45" stop-color="#24252a"/><stop offset="1" stop-color="#111216"/></linearGradient>
  <radialGradient id="light"><stop stop-color="#ffa312" stop-opacity=".62"/><stop offset="1" stop-color="#ff8a00" stop-opacity="0"/></radialGradient>
  <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="currentColor" opacity=".24"/></pattern>
  <pattern id="brush" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 0H3" stroke="#fff" opacity=".13" stroke-width=".7"/></pattern>
  <filter id="bloom" x="-50%" y="-70%" width="200%" height="240%"><feGaussianBlur stdDeviation="10"/></filter>
 </defs>
 <g transform="translate(0 44)"><g transform="${plane}"><rect x="-460" y="-460" width="920" height="920" fill="url(#dots)"/>
 ${repeat(4,i=>`<g transform="rotate(${i*90})">${repeat(15,wire)}</g>`)}</g></g>
 <ellipse cy="45" rx="300" ry="160" fill="url(#light)" opacity=".48"/>
 ${slab(120,31,12,'case','edge','#686970')}
 <g transform="translate(0 30)"><g transform="${plane}">${repeat(4,i=>`<g transform="rotate(${i*90})">${contacts}</g>`)}</g></g>
 ${slab(104,11,15,'lid','edge','#53565d')}
 <path d="M-188 2 0 104 188 2" stroke="#ffb219" stroke-width="12" filter="url(#bloom)"/>
 ${slab(103,-9,15,'gold','gold','#ffd778')}
 ${slab(105,-32,17,'case','edge','#797a7e')}
 ${slab(98,-46,11,'lid','edge','#86878a')}
 <g transform="translate(0 -47)"><g transform="${plane}">
  <rect x="-96" y="-96" width="192" height="192" rx="11" fill="url(#brush)"/>
  <rect x="-89" y="-89" width="178" height="178" rx="8" stroke="#76777b" opacity=".62"/>
  ${repeat(4,i=>`<g transform="rotate(${90*i})"><circle cx="79" cy="79" r="3.8" fill="#111217" stroke="#737477"/><path d="M76.5 79h5" stroke="#747478"/></g>`)}
  <g transform="translate(-51 -47) scale(2.8)"><path d="M6 2h8L8 30H0zM18 2h9L13 16zm11 0h7L21 17l10 13H20L11 17z" fill="#ffbd39"/></g>
  <path d="M-64 73h-9v-9z" fill="#ffbd39"/>
 </g></g></svg>`;
}
