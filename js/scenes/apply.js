import {clamp,mix,ease,pulse,poseTrack,captionState,element,makeCaptions,updateCaptions,
  canvasSize,transform,rounded,sourceImage,reducedList,corners,bounds} from './motion-core.js';

export const assets = Object.freeze({
  pick: './assets/pick.png',
  letter: './assets/letter.png',
  send: './assets/send.png',
  jobs: './assets/jobs.png'
});
export const rests = [0,.15,.43,.72,.81,1];
export const lines = ['Find your next role.','A letter for this job.','The details, taken care of.','Ready to send.','Sent. On to what’s next.'];
export const stills = [
  {title:lines[0],image:'pick',description:'Find a role that fits your experience.',alt:'Tandlewick Coffee barista role, $20 an hour, in Los Angeles.'},
  {title:lines[1],image:'letter',description:'A cover letter drawn from your résumé and the job posting. Read it and change anything.',alt:'Maya Torres’s Onyx cover letter for Tandlewick Coffee.'},
  {title:lines[2],image:'send',description:'Hirely opens the application and fills in your details and answers.',alt:'The real Auto Apply progress checklist, with the first two steps checked.'},
  {title:lines[3],image:'send',description:'The application moves through checking and submission.',alt:'The checklist includes checking the details and pressing Submit on the employer’s site.'},
  {title:lines[4],image:'jobs',description:'Your application stays with your jobs.',alt:'Tandlewick Coffee marked Applied today.'}
];
const transitions = [[.17,.24],[.45,.52],[.74,.79],[.84,.91]];
const camera = [
  {p:0,zoom:.88,rx:0,ry:-8},{p:.12,zoom:.88,rx:0,ry:0},
  {p:.17,zoom:.88,rx:0,ry:0},{p:.205,zoom:.94,rx:2,ry:10},
  {p:.28,zoom:1,rx:0,ry:0},{p:.44,zoom:1,rx:0,ry:0},
  {p:.485,zoom:1,rx:-2,ry:-10},{p:.55,zoom:1,rx:0,ry:0},
  {p:.81,zoom:1,rx:0,ry:0},{p:.865,zoom:.95,rx:2,ry:8},
  {p:.94,zoom:.88,rx:0,ry:0},{p:1,zoom:.88,rx:0,ry:0}
];
// Source-coordinate crops, measured in the supplied 1320 × 2868 images.
export const crops = Object.freeze({
  letterPage:[168,1018,984,1273],
  letterInk:[576,1299,540,800],
  rows:[[132,904,1056,99],[132,1030,1056,99],[132,1156,1056,99],[132,1282,1056,99],[132,1408,1056,90]],
  // Only the original completed ticks are used. Later states are not fabricated.
  ticks:[[132,904,84,88],[132,1030,84,88]],
  save:[610,2616,620,165]
});
// Actual ink baselines in letter.png. Each strip writes left to right, in sequence.
export const letterLines = [1301,1345,1372,1399,1426,1453,1497,1524,1551,1578,1605,1632,
  1676,1703,1730,1757,1784,1811,1838,1882,1909,1936,1963,1990,2055];
export function state(p,width,height) {
  p=clamp(p); const mobile=width<980, c=poseTrack(p,camera);
  const top=mobile?200:60, bottom=42;
  const fit=Math.min((height-top-bottom)/972, (width*(mobile?.78:.36))/456, .80);
  const w=456*fit*c.zoom,h=972*fit*c.zoom;
  const phone={x:width*(mobile?.5:.65),y:top+(height-top-bottom)/2,w,h,z:0,rx:c.rx,ry:c.ry,rz:0,opacity:1};
  const slides=[ease(p,.17,.26),ease(p,.45,.54),ease(p,.84,.93)];
  const screens=[{x:-slides[0],y:0},{x:1-slides[0]-slides[1],y:0},
    {x:1-slides[1],y:-slides[2]},{x:0,y:1-slides[2]}];
  const waveProgress=ease(p,.865,.985);
  // D5's circular launch edge, used below; the wave grows out from the screen.
  const wave={progress:waveProgress,opacity:ease(p,.865,.89)*(1-ease(p,.965,1)),
    x:phone.x,y:mix(phone.y+phone.h*.40,phone.y-phone.h*.53,waveProgress),
    w:mix(phone.w*.90,width*1.18,ease(p,.87,.98)),h:mix(phone.h*.12,phone.h*.23,waveProgress)};
  return {p,width,height,phone,box:{x:mobile?24:width*.075,y:mobile?40:height*.35,w:mobile?width-48:width*.32},
    captions:captionState(p,transitions,lines.length),screens,
    letter:letterLines.map((_,i)=>ease(p,.275+i*.0055,.298+i*.0055)),
    rows:crops.rows.map((_,i)=>ease(p,.55+i*.029,.585+i*.029)),
    ticks:crops.ticks.map((_,i)=>ease(p,.574+i*.029,.601+i*.029)),
    press:.025*pulse(p,.12,.17),wave, bounds:bounds(corners(phone,1200,[width/2,height/2]))};
}

// No listeners, timers, asset loading or animation loop: the host calls draw(p).
export function mount(el,{images={},reduced=false}={}) {
  if(reduced) return reducedList(el,stills,images);
  const root=element('div','hirely-scene apply-scene',el);
  const copy=makeCaptions(root,'01 / AUTO APPLY',lines);
  const space=element('div','scene-space',root);
  const device=element('canvas','apply-device',space);
  device.setAttribute('aria-hidden','true');
  const waveCanvas=element('canvas','scene-wave',root);waveCanvas.setAttribute('aria-hidden','true');
  const status=element('p','scene-description',root);
  status.textContent='A job, a tailored letter, application progress, and the job marked Applied.';
  let width=1,height=1,dpr=1,g,wg,screen,sg,last=null,dead=false,textureScale=1,paintKey=null,waveVisible=false;
  const textures=new Map();
  const DW=456,DH=972,SX=8,SY=8,SW=440,SH=956;
  function texture(key) {
    if(textures.has(key))return textures.get(key);
    if(!images[key])return null;
    const c=document.createElement('canvas');c.width=Math.round(SW*textureScale);c.height=Math.round(SH*textureScale);
    c.getContext('2d').drawImage(images[key],0,0,c.width,c.height);
    textures.set(key,c);return c;
  }
  function image(key,dx=0,dy=0) {const t=texture(key);if(t)sg.drawImage(t,dx,dy,SW,SH);}
  function letter(s,dx) {
    sg.save();sg.translate(dx,0);image('letter');
    // Hide only original text ink on its white paper. Reveal the identical source pixels.
    sg.fillStyle='#fff';sg.fillRect(576/3,1299/3,540/3,802/3);
    for(let i=0;i<letterLines.length;i++) {
      const y=letterLines[i],h=i===letterLines.length-1?38:27;
      const k=s.letter[i];if(k<=0)continue;
      sourceImage(sg,images.letter,[576,y,540*k,h],[192,y/3,180*k,h/3]);
    }
    sg.restore();
  }
  function sending(s,dx,dy) {
    sg.save();sg.translate(dx,dy);image('send');
    // Original white tray stays in place. Row artwork glides under its own clip.
    for(let i=0;i<crops.rows.length;i++) {
      const [x,y,w,h]=crops.rows[i],q=s.rows[i];
      sg.fillStyle='#fff';sg.fillRect(x/3,y/3,w/3,h/3);
      sg.save();sg.beginPath();sg.rect(x/3,y/3,w/3,h/3);sg.clip();
      const inset=i<2?84:0;
      sourceImage(sg,images.send,[x+inset,y,w-inset,h],[(x+inset+(1-q)*(w-inset))/3,y/3,(w-inset)/3,h/3]);sg.restore();
    }
    for(let i=0;i<crops.ticks.length;i++) {
      const [x,y,w,h]=crops.ticks[i];
      sg.fillStyle='#fff';sg.fillRect(x/3,y/3,w/3,h/3);
      const q=s.ticks[i];sg.save();sg.beginPath();sg.rect(x/3,y/3,w/3,h*q/3);sg.clip();
      sourceImage(sg,images.send,[x,y,w,h],[x/3,y/3,w/3,h/3]);sg.restore();
    }
    sg.restore();
  }
  function drawPhone(s) {
    sg.clearRect(0,0,SW,SH);sg.fillStyle='#f2f2f7';sg.fillRect(0,0,SW,SH);
    const [pick,lettr,send,jobs]=s.screens;
    if(pick.x>-1) {
      sg.save();sg.translate(pick.x*SW,0);image('pick');
      if(s.press>0){const [x,y,w,h]=crops.save;sg.fillStyle='#fff';sg.fillRect(x/3,y/3,w/3,h/3);
        const k=1-s.press;sourceImage(sg,images.pick,crops.save,[(x+w*(1-k)/2)/3,(y+h*(1-k)/2)/3,w*k/3,h*k/3]);}
      sg.restore();
    }
    if(lettr.x<1&&lettr.x>-1)letter(s,lettr.x*SW);
    if(send.x<1&&send.y>-1)sending(s,send.x*SW,send.y*SH);
    if(jobs.y<1)image('jobs',0,jobs.y*SH);
    g.clearRect(0,0,DW,DH);
    // Uniform 8 pt bezel, constant corner offsets, restrained upper-left metal light.
    rounded(g,0,0,DW,DH,61,'#20252d');
    const rim=g.createLinearGradient(0,0,DW,DH);rim.addColorStop(0,'#9aa5b5');rim.addColorStop(.27,'#323c4b');rim.addColorStop(1,'#10151c');
    rounded(g,1.1,1.1,DW-2.2,DH-2.2,60,rim);rounded(g,3,3,DW-6,DH-6,58,'#10141a');
    g.save();rounded(g,SX,SY,SW,SH,53);g.clip();g.drawImage(screen,SX,SY,SW,SH);g.restore();
    // Subpixel bevel catches the same light as the paper shadows.
    rounded(g,.7,.7,DW-1.4,DH-1.4,60);g.strokeStyle='rgba(238,245,255,.48)';g.lineWidth=1;g.stroke();
  }
  function drawWave(s) {
    const v=s.wave;
    if(v.opacity<=0){if(waveVisible)wg.clearRect(0,0,width,height);waveVisible=false;return;}
    waveVisible=true;wg.clearRect(0,0,width,height);
    wg.save();wg.globalAlpha=v.opacity;
    // Circular edge from opening-081/d5.html: slope=-.62, curvature=.00039.
    const edge=x=>{const u=Math.sin(-.62)+.00039*x;return (Math.cos(-.62)-Math.sqrt(Math.max(.01,1-u*u)))/.00039;};
    const left=v.x-v.w/2,n=64,scale=v.w/402;
    const path=()=>{wg.beginPath();for(let i=0;i<=n;i++){
      const x=(i/n-.5)*402,y=v.y+edge(x)*scale*.42;
      if(i===0)wg.moveTo(left,y);else wg.lineTo(left+i/n*v.w,y);}
      for(let i=n;i>=0;i--){const x=(i/n-.5)*402;wg.lineTo(left+i/n*v.w,v.y+edge(x)*scale*.42+v.h);}
      wg.closePath();};
    const grad=wg.createLinearGradient(0,v.y-v.h,0,v.y+v.h);grad.addColorStop(0,'#a0c9ff');grad.addColorStop(.55,'#5e9df6');grad.addColorStop(1,'#1662e0');
    path();wg.fillStyle=grad;wg.fill();wg.restore();
  }
  function draw(p) {
    if(dead)return;p=clamp(p);if(p===last)return;last=p;
    const s=state(p,width,height);updateCaptions(copy,s.captions,s.box);
    // Parent perspective matches the pure corner projection used by check.mjs.
    transform(device,{...s.phone,w:DW,h:DH});
    device.style.transform+=` scale(${s.phone.w/DW})`;
    // Scaling is last, so the canvas's transform origin remains its own center.

    const key=JSON.stringify([s.screens,s.letter,s.rows,s.ticks,s.press]);
    if(key!==paintKey){drawPhone(s);paintKey=key;}
    drawWave(s);
  }
  function resize() {
    if(dead)return;const r=el.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);
    dpr=Math.min(2,globalThis.devicePixelRatio||1);
    // Backing store follows the largest camera pose, never more than 2× CSS pixels.
    const max=state(.43,width,height).phone.w/DW;
    textureScale=Math.min(2,dpr*max);g=canvasSize(device,DW,DH,textureScale);
    screen=document.createElement('canvas');sg=canvasSize(screen,SW,SH,textureScale);
    wg=canvasSize(waveCanvas,width,height,dpr);textures.clear();paintKey=null;waveVisible=false;
    const p=last??0;last=null;draw(p);
  }
  function destroy(){if(dead)return;dead=true;root.remove();textures.clear();screen=null;sg=null;g=null;wg=null;}
  resize();return {draw,resize,destroy};
}
