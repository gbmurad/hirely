import {clamp,mix,ease,pulse,captionState,element,makeCaptions,updateCaptions,canvasSize,
  transform,rounded,sourceImage,reducedList,corners,bounds} from './motion-core.js';
export const assets=Object.freeze({styles:'./assets/styles.png',letter:'./assets/letter.png'});
// Hosts may supply any subset. Missing exports do not block the scene.
export const designs=Object.fromEntries(Array.from({length:12},(_,i)=>{
  const id=String(i+1).padStart(2,'0');
  return ['resume'+id,'img/resume-'+id+'.webp'];
}));
export function orderPages(samples){
  const sorted=samples.slice().sort((a,b)=>b.onyx-a.onyx);
  const front=sorted[0]?.onyx>.55?sorted.shift():null;
  const dark=sorted.filter(x=>x.dark).sort((a,b)=>b.coverage-a.coverage);
  const light=sorted.filter(x=>!x.dark);
  const pages=Array(12).fill(null);
  if(front)pages[11]=front.key;
  // Onyx and the fallback Onyx crop both need a pale neighbour.
  for(let i=0;i<11&&dark.length;i+=2)pages[i]=dark.shift().key;
  for(let i=10;i>=0;i--)if(!pages[i])pages[i]=(light.shift()||dark.shift())?.key??null;
  if(!front&&light.length)pages[11]=light.shift().key;
  return pages;
}
function samplePages(images){
  const canvas=document.createElement('canvas');canvas.width=32;canvas.height=40;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  return orderPages(Object.keys(designs).filter(key=>images[key]).map(key=>{
    g.drawImage(images[key],0,0,32,40);
    const data=g.getImageData(0,0,32,40).data;
    let head=0,rail=0,body=0;
    for(let j=0;j<1280;j++){
      const i=4*j;
      if(.21*data[i]+.72*data[i+1]+.07*data[i+2]>140)continue;
      if(j<224)head++;else if(j%32<9)rail++;else body++;
    }
    const coverage=(head+rail+body)/1280;
    return {key,coverage,dark:coverage>.13,onyx:Math.min(head/224,rail/297)-body/759};
  }));
}
export const rests=[0,.35,.67,1];
export const lines=['Your experience. Your style.','One that feels like you.','Made to go together.'];
export const crops=Object.freeze({resume:[476,2,368,475],letter:[168,1018,984,1273]});
export const stills=[
  {title:lines[0],image:'styles',description:'Choose a résumé style for your experience.',alt:'A selection of real Hirely résumé styles, including Onyx.'},
  {title:lines[1],image:'styles',crop:crops.resume,description:'Onyx brings your experience into focus.',alt:'The Onyx résumé has a dark header and left column with a clear white body.'},
  {title:lines[2],image:'letter',crop:crops.letter,description:'Your résumé and cover letter share the same design.',alt:'The matching Onyx cover letter for Tandlewick Coffee.'}
];
// where the words above end; the page measures it
export const words={end:0};
export function state(p,width,height) {
  p=clamp(p);const mobile=width<700,top=words.end?words.end+(mobile?14:20):mobile?195:205;
  const origin=[width/2,height/2],cy=top+(height-top-52)/2;
  const unit=Math.min((width-48)/1070,(height-top-70)/690,1.04);
  const fanWidth=310*unit*(mobile?1.5:1);
  const reach=mobile?Math.min(340*unit,(width-26-fanWidth*1.42)/2):340*unit;
  const open=ease(p,.035,.31),select=ease(p,.39,.67),pair=ease(p,.73,.96);
  const gap=Math.min(48,Math.max(16,width*.04));
  const finalW=Math.min((width*.94-gap)/2,(height-top-96)/1.36,450);
  const solo=Math.min(width*.75,(height-top-84)/1.36,450);
  const chosenW=mix(solo,finalW,pair);
  const finalH=finalW*1273/984,dx=(finalW+gap)*.5*pair;
  const pages=Array.from({length:12},(_,i)=>{
    const a=(i-5.5)/5.5,front=i===11;
    // Twelve unique depths. The selected sheet stays nearest throughout.
    const startX=width/2+a*52*unit,fanX=width/2+a*reach;
    const startY=cy+(i-5.5)*5*unit,fanY=cy+(Math.abs(a)*64-18)*unit;
    const w=mix(fanWidth,front?chosenW:chosenW*.94,select);
    const h=w*1273/984;
    const x=mix(mix(startX,fanX,open),width/2-dx+(front?0:(i-5)*.55),select);
    const y=mix(mix(startY,fanY,open),cy+(front?0:(10-i)*1.1),select);
    const z=mix((-132+i*10)*unit,front?24:2+i*1.6,select);
    const rx=mix(mix(15,5,open)+3*pulse(p,.10,.39),0,select);
    const ry=mix(mix(-10,14*a,open),0,select);
    const rz=mix(mix(a*3,a*22,open),0,select);
    const o={id:i,x,y,z,w,h,rx,ry,rz,opacity:1};
    return {...o,bounds:bounds(corners(o,1400,origin))};
  });
  const front=pages[11];
  const letter={id:12,x:front.x+2*dx,y:front.y,z:front.z-1,w:front.w*.995,h:front.h*.995,
    rx:front.rx,ry:front.ry-6*pulse(p,.73,.96),rz:front.rz,opacity:1};
  // The matching sheet starts hidden under the selected résumé, then slides right.
  letter.bounds=bounds(corners(letter,1400,origin));
  return {p,width,height,pages,letter,box:{x:24,y:mobile?38:48,w:width-48},
    captions:captionState(p,[[.37,.45],[.70,.78]],3),pair,
    labels:{opacity:ease(p,.92,.98),y:cy+finalH/2+28,left:width/2-dx,right:width/2+dx}};
}
function neutralPage(g,w,h,index) {
  rounded(g,0,0,w,h,3,'#fff');
  const pad=w*.09,ink='#8b929c',soft='#d8dce2',rule='#bec5ce';
  const bar=(x,y,bw,bh,color)=>{g.fillStyle=color;g.fillRect(x,y,bw,bh);};
  const variant=index%4,sidebar=variant===1,centered=variant===2;
  if(sidebar)bar(0,0,w*.28,h,'#eef0f3');
  if(variant===3)bar(0,0,w,h*.19,'#eff1f4');
  const start=sidebar?w*.34:pad,right=w-pad;
  bar(centered?w*.29:start,h*.085,w*(centered?.42:.49),h*.017,ink);
  bar(centered?w*.36:start,h*.115,w*.28,h*.008,soft);
  bar(start,h*.165,right-start,h*.002,rule);
  for(let section=0;section<4;section++) {
    const y=h*(.22+section*.17);
    bar(start,y,w*.19,h*.006,ink);
    for(let row=0;row<4;row++) {
      const fraction=[1,.93,.98,.73][(row+index+section)%4];
      bar(start,y+h*(.026+row*.021),(right-start)*fraction,h*.0045,soft);
    }
  }
  if(sidebar)for(let i=0;i<15;i++)bar(pad*.65,h*(.23+i*.039),w*(i%4===0?.13:.15),h*.0045,i%4===0?ink:soft);
}
export function mount(el,{images={},reduced=false}={}) {
  const order=samplePages(images);
  if(reduced){
    const steps=stills.slice();
    if(order[11])steps[1]={...steps[1],image:order[11],crop:null};
    return reducedList(el,steps,images);
  }
  const root=element('div','hirely-scene resumes-scene',el),copy=makeCaptions(root,'02 / YOUR DOCUMENTS',lines);
  const space=element('div','scene-space',root);space.style.perspective='1400px';
  const sheets=Array.from({length:13},()=>{const c=element('canvas','resume-page',space);c.setAttribute('aria-hidden','true');return c;});
  const labels=['Résumé','Cover letter'].map(t=>{const e=element('p','paper-label',root);e.textContent=t;return e;});
  const desc=element('p','scene-description',root);desc.textContent='Twelve résumé pages fan out in depth. The Onyx résumé comes forward, followed by its matching cover letter.';
  let width=1,height=1,last=null,dead=false,baseW=1,baseH=1;
  function draw(p){
    if(dead)return;p=clamp(p);if(p===last)return;last=p;const s=state(p,width,height);
    updateCaptions(copy,s.captions,s.box);
    [...s.pages,s.letter].forEach((o,i)=>{
      transform(sheets[i],{...o,w:baseW,h:baseH});
      sheets[i].style.transform+=` scale(${o.w/baseW})`;
    });
    labels.forEach((e,i)=>{e.style.left=`${i?s.labels.right:s.labels.left}px`;e.style.top=`${s.labels.y}px`;e.style.opacity=s.labels.opacity;});
  }
  function resize(){
    if(dead)return;const r=el.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);
    baseW=Math.max(state(0,width,height).pages[0].w,state(.67,width,height).pages[11].w);baseH=baseW*1273/984;
    const density=2;
    sheets.forEach((c,i)=>{
      const g=canvasSize(c,baseW,baseH,density);
      if(order[i])sourceImage(g,images[order[i]],null,[0,0,baseW,baseH]);
      else if(i<11)neutralPage(g,baseW,baseH,i);
      else {rounded(g,0,0,baseW,baseH,3,'#fff');sourceImage(g,i===11?images.styles:images.letter,i===11?crops.resume:crops.letter,[0,0,baseW,baseH]);}
    });
    const p=last??0;last=null;draw(p);
  }
  function destroy(){if(dead)return;dead=true;root.remove();sheets.length=0;}
  resize();return {draw,resize,destroy};
}
