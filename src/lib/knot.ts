/** Project circular cross-sections of a trefoil, painting far sections first. */
export function knot(){
 const {sin,cos,hypot,atan2,PI}=Math;
 const tau=2*PI;
 const sections=Array.from({length:264},(_,i)=>{
  // Offset samples to avoid edge-on sections with zero SVG radius.
  const t=(i+.5)*tau/264;
  const x=sin(t)+2*sin(2*t);
  const y=cos(t)-2*cos(2*t);
  const z=-1.25*sin(3*t);
  const dx=cos(t)+4*cos(2*t);
  const dy=4*sin(2*t)-sin(t);
  const dz=-3.75*cos(3*t);
  const angle=atan2(dy,dx)*180/PI;
  const width=54*Math.abs(dz)/hypot(dx,dy,dz);
  const light=.54+.24*z+.14*cos(5*t);
  return {z,svg:`<ellipse transform="translate(${(x*76).toFixed(2)} ${(y*76).toFixed(2)}) rotate(${angle.toFixed(2)})" rx="${width.toFixed(2)}" ry="54" stroke-opacity="${light.toFixed(2)}"/>`};
 });
 return `<svg class="knot" aria-hidden="true" viewBox="0 0 680 580" fill="none">
  <defs>
   <pattern id="points" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="1" fill="currentColor"/></pattern>
   <radialGradient id="fade"><stop offset="50%" stop-color="white"/><stop offset="100%" stop-color="black"/></radialGradient>
   <mask id="field"><rect width="680" height="580" fill="url(#fade)"/></mask>
  </defs>
  <rect width="680" height="580" fill="url(#points)" mask="url(#field)" opacity=".23"/>
  <path d="M65 90h14m-7-7v14m516-7h14m-7-7v14M65 490h14m-7-7v14m516-7h14m-7-7v14" stroke="currentColor" opacity=".55"/>
  <g transform="translate(319 302) rotate(-18) scale(.88)" class="strands" stroke-width="1.7" fill-opacity=".34">
   ${sections.sort((a,b)=>a.z-b.z).map(s=>s.svg).join('')}
  </g>
 </svg>`;
}
