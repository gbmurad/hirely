import {clamp,mix,ease,pulse,captionState,element,makeCaptions,updateCaptions,canvasSize,
  transform,sourceImage,reducedList,corners,bounds} from './motion-core.js';
export const assets=Object.freeze({styles:'./assets/styles.png',letter:'./assets/letter.png'});
// the twelve designs from left to right in the fan: strong and pale ones take turns, and the last one comes forward
const order=['05','03','04','08','02','07','09','12','10','06','11','01'].map(n=>'resume-'+n);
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
export function mount(el,{images={},reduced=false}={}) {
  if(reduced)return reducedList(el,stills,images);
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
      g.imageSmoothingQuality='high';
      sourceImage(g,i<12?images[order[i]]:images.letter,i<12?null:crops.letter,[0,0,baseW,baseH]);
    });
    const p=last??0;last=null;draw(p);
  }
  function destroy(){if(dead)return;dead=true;root.remove();sheets.length=0;}
  resize();return {draw,resize,destroy};
}
