// A single decorative landscape. All ridges share the hero's coordinate system.
export function terrain(){
 const contours=Array.from({length:34},(_,i)=>{
  const t=i/33;
  const y=210*t;
  return `<path d="M-60 ${76+y}
   C105 ${216+y} 190 ${120+y} 376 ${170+y*.44}
   S615 ${220-y*.6} 758 ${106+y*.6}
   S922 ${60+y} 1030 ${114+y}
   S1280 ${240-y} 1520 ${-55+y}"/>`;
 }).join('');
 return `<svg class="terrain" viewBox="0 0 1440 260" preserveAspectRatio="none" aria-hidden="true" focusable="false">
  <defs>
   <linearGradient id="ridge" x2="0" y2="1">
    <stop stop-color="currentColor" stop-opacity=".05"/>
    <stop offset=".52" stop-color="currentColor" stop-opacity=".65"/>
    <stop offset="1" stop-color="currentColor" stop-opacity=".09"/>
   </linearGradient>
  </defs>
  <g fill="none" stroke="url(#ridge)" stroke-width=".85">${contours}</g>
 </svg>`;
}
