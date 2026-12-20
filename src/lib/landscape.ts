// Layered, seeded landscape. Draw once per size, with separate inks for night mode.
export function paintLandscape(canvas:HTMLCanvasElement){
 const ctx=canvas.getContext('2d')!;
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return;
 const scale=Math.min(2,window.devicePixelRatio||1.5);
 canvas.width=w*scale;canvas.height=h*scale;ctx.scale(scale,scale);
 let seed=293;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const night=document.documentElement.dataset.theme==='dark';
 const inks=night?['#42615f','#385653','#2b4949','#213e3d','#112e2d','#081e1c','#031714']:['#d2ded0','#b7cabc','#94b3a4','#639080','#386f61','#195345','#103d34'];
 const compact=w<760,shore=h*.825;
 const sky=ctx.createLinearGradient(0,0,0,shore);
 sky.addColorStop(0,night?'#101d1d':'#faf9f3');sky.addColorStop(.4,night?'#1a2d2c':'#f9f6ea');sky.addColorStop(1,night?'#819989':'#f6dda9');
 ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 function circle(x:number,y:number,r:number,color:string){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
 }
 const sunX=w*(compact?.19:.158),sunY=h*(compact?.70:.45);
 circle(sunX,sunY,Math.min(w*.039,h*.105),night?'#f5e6bc':'#f79952');
 if(night)for(let i=0;i<145;i++)circle(random()*w,random()*shore,random()*.86,'#e6f4cc80');
 for(let k=0;k<24;k++){
  const x=random()*w,y=shore*(.38+random()*.57);
  for(let i=0;i<32;i++){
   ctx.fillStyle=night?'#dbe4e506':'#fffef344';
   ctx.fillRect(x+(random()-.5)*160,y+(random()-.5)*10,random()*128,.2+random()*1.4);
  }
 }
 for(const [a,b,s] of [[.815,.31,7],[.849,.28,5],[.835,.347,4],[.871,.32,3],[.795,.368,3]] as const){
 const x=w*a,y=h*(b+(compact?.39:0));
  ctx.strokeStyle=night?'#dfe6d3':'#345447';ctx.lineWidth=1.25;
  ctx.beginPath();ctx.moveTo(x-s,y-s*.3);ctx.quadraticCurveTo(x-s*.25,y-s*.3,x,y+s*.28);ctx.quadraticCurveTo(x+s*.3,y-s*.5,x+s,y-s*.65);ctx.stroke();
 }
 function pine(x:number,y:number,height:number,ink:string){
  ctx.fillStyle=ink;ctx.fillRect(x-height*.012,y-height,height*.024,height);
  ctx.beginPath();
  for(let j=1;j<18;j++){
   const dy=j/20*height;
   const l=dy*(.1+random()*.18);
   ctx.moveTo(x,y-height+dy-height*.19);
   ctx.lineTo(x-l,y-height+dy);ctx.lineTo(x,y-height+dy*.92);
   ctx.lineTo(x+l*(random()+.5),y-height+dy+random()*height*.04);
  }
  ctx.fill();
 }
 function ridge(points:number[],layer:number,base:number,trees:number){
  const ink=inks[layer]!;
  const step=w/(points.length-1);
  let noise=0;
  const profile:number[]=[];
  for(let x=0;x<w;x++){
   const n=Math.floor(x/step),t=x/step-n;
   const v=points[n]!*(1-t)+points[n+1]!*t;
   noise=noise*.935+(random()-.5)*2;
   const relief=(Math.sin(x*.048+layer*8)*3+Math.cos(x*.103)*1.5+noise);
   const y=shore-(shore-h*v)*(compact&&v<.825?.32:1)+relief;
   profile.push(y);
  }
  ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(0,base);
  profile.forEach((y,x)=>ctx.lineTo(x,Math.min(base,y)));ctx.lineTo(w,base);ctx.fill();
  if(trees)profile.forEach((y,x)=>{
   if(y<base-1&&random()<.53)pine(x,y+2,trees*(.22+random()**2)*(compact?.48:1),ink);
  });
  if(layer<5){
   const fog=ctx.createLinearGradient(0,base-h*.16,0,base);
   fog.addColorStop(0,'transparent');fog.addColorStop(1,night?'#b3cdc333':'#fff5d87a');
   ctx.fillStyle=fog;ctx.fillRect(0,base-h*.16,w,h*.16);
  }
 }
 ridge([.48,.52,.44,.6,.66,.64,.71,.73,.68,.61,.59,.45,.55,.4,.53],0,shore,0);
 ridge([.47,.39,.49,.568,.61,.72,.69,.77,.74,.69,.62,.56,.47,.38],1,shore,0);
 ridge([.49,.58,.57,.67,.735,.745,.79,.76,.67,.65,.52,.5],2,shore,4);
 ridge([.55,.61,.695,.71,.79,.81,.84,.83,.78,.72,.71,.58,.55],3,shore,8);
 const lake=ctx.createLinearGradient(0,shore,0,h);
 lake.addColorStop(0,night?'#58807a':'#d8e3cb');lake.addColorStop(1,night?'#173734':'#79a695');
 ctx.fillStyle=lake;ctx.fillRect(0,shore,w,h-shore);
 for(let j=0;j<w*2;j++){
  const x=random()*w,y=random()*(h-shore);
  ctx.fillStyle=random()>.52?'#fff9da65':'#15524322';ctx.fillRect(x,shore+y,random()*55,.25+random()*.8);
 }
 ridge([.64,.68,.74,.76,.818,.839,.86,.9,.85,.82,.775,.735,.71,.62],4,h*.855,13);
 ridge([.66,.74,.82,.846,.88,.97,1,1,.9,.87,.82,.79,.72],5,h*.921,24);
 ridge([.743,.84,.915,.956,1.01,1.1,1.1,1.1,1.05,1,.95,.865,.81],6,h+5,36);
 for(let i=0;i<26;i++){
  const d=random()**2,x=i%2?d*w*.12:w-d*w*.12;
  pine(x,h+3,h*(.26+random()*.23)*(1-d*.58)*(compact?.45:1),inks[6]!);
 }
 const bx=w*.594,by=h*.93,z=compact?.65:1;
 ctx.save();ctx.translate(bx,by);ctx.scale(z,z);
 ctx.fillStyle=inks[6]!;ctx.fill(new Path2D('M-15 0 L15 -1 L9 4 H-10Z M0 -30H1V1H0Z'));
 ctx.fillStyle='#fff7d5';ctx.fill(new Path2D('M-1 -29 Q-5 -12 -11 -3 H-1Z M3 -21L12 -4H3Z'));
 ctx.restore();
 // Subtle paper grain across sky, ink and water.
 const grain=ctx.getImageData(0,0,canvas.width,canvas.height),pixels=grain.data;
 for(let i=0;i<pixels.length;i+=4){
  const delta=(random()-.5)*(night?9:15);
  for(let c=0;c<3;c++)pixels[i+c]=pixels[i+c]!+delta;
 }
 ctx.putImageData(grain,0,0);
}
export function landscape(canvas:HTMLCanvasElement){
 let frame=0;
 const draw=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>paintLandscape(canvas))};
 const size=new ResizeObserver(draw),theme=new MutationObserver(draw);
 size.observe(canvas);theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 return ()=>{size.disconnect();theme.disconnect();cancelAnimationFrame(frame)};
}
