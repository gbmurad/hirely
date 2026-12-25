import {clamp,mix,phase,ease,pulse,captionState,element,makeCaptions,updateCaptions,
  canvasSize,rounded,sourceImage,reducedList,corners,bounds} from './motion-core.js';
import {createPhone,geometry,plane} from './phone.js';

export const assets=Object.fromEntries(['pick','jobs','letter','send','pressing','checked','sent']
  .map(key=>[key,'./assets/'+key+'.png']));
export const rests=[0,.16,.43,.63,.738,.86,1];
export const lines=['Find your next role.','A letter for this job.','The details, taken care of.','Submitting.','Sent.'];
export const stills=[
  {title:lines[0],image:'pick',description:'Find a role that fits your experience.',alt:'Tandlewick Coffee barista role, $20 an hour, in Los Angeles.'},
  {title:lines[1],image:'letter',description:'A cover letter drawn from your résumé and the job posting. Read it and change anything.',alt:'Maya Torres’s Onyx cover letter for Tandlewick Coffee.'},
  {title:lines[2],image:'send',description:'Hirely opens the application and fills in your details and answers.',alt:'Auto Apply has opened the application and checked sign-in.'},
  {title:lines[3],image:'pressing',description:'Hirely checks your answers and presses Submit on the employer’s site.',alt:'Four steps checked. The last step is in progress.'},
  {title:lines[4],image:'sent',description:'Your application is in. Hirely will remind you to follow up in two weeks.',alt:'Sent to Tandlewick Coffee at 9:41 AM. Status Applied.'}
];
const transitions=[[.16,.25],[.44,.53],[.661,.751],[.775,.865]];
const smooth=(p,a,b)=>{const t=phase(p,a,b);return t*t*(3-2*t);};
export const letterLines=[1301,1345,1372,1399,1426,1453,1497,1524,1551,1578,1605,1632,
  1676,1703,1730,1757,1784,1811,1838,1882,1909,1936,1963,1990,2055];

// All rectangles are registered in source pixels. The pressing strip starts
// at y=495. The checked asset contains y=720..812 and y=1332..1454.
export const cards=[
  {key:'jobs',rect:[48,0,1224,266]},
  {key:'jobs',rect:[48,266,1224,266]},
  {key:'pick',rect:[48,372,1224,724]}
];
export const crops={
  save:['pick',600,2610,636,176],ink:['letter',576,1299,540,802],
  submitting:['pressing',84,135,1152,218],detail:['checked',0,0,1320,93],
  spinner:['pressing',145,928,58,58],finalRow:['checked',230,105,945,96]
};
export const ticks=[
  ['send',126,900,96,96],['send',126,1026,96,96],
  ['pressing',126,657,96,96],['pressing',126,783,96,96],
  ['checked',126,105,96,96]
];
function opening(p,w,screen){
  const map=plane(screen),[cx,cy]=map.at(.5,734/2868);
  const sw=Math.hypot(screen[1][0]-screen[0][0],screen[1][1]-screen[0][1]);
  const spread=.64+.36*ease(p,0,.063),pick=ease(p,.024,.106);
  const sink=ease(p,.067,.16),land=smooth(p,.091,.16);
  const reach=Math.min(.61*sw,Math.max(0,Math.min(cx,w-cx)-sw*.51-15));
  return cards.map(({rect:[x,y,rw,rh]},i)=>{
    const chosen=i===2,sign=i===0?1:-1;
    const depth=chosen?(52+124*pick)*(1-land):(36+38*spread)*(1-sink);
    const cw=sw*rw/1320*(chosen?1:.91),ch=cw*rh/rw;
    const pose={x:cx+(chosen?0:sign*reach*spread*(1-sink)),
      y:cy+sw*(chosen?-.055*pick:.49+i*.26)*(1-(chosen?land:sink)),
      w:cw,h:ch,z:depth,rx:chosen?-3:5,ry:chosen?-4:sign*-8,rz:chosen?-1:sign*5};
    const lifted=corners(pose,1200,[cx,cy]);
    const target=[[x,y],[x+rw,y],[x+rw,y+rh],[x,y+rh]].map(([u,v])=>map.at(u/1320,v/2868));
    const quad=chosen?lifted.map((pt,j)=>pt.map((k,l)=>mix(k,target[j][l],land))):lifted;
    return {quad,depth,opacity:1-(chosen?smooth(p,.134,.166):smooth(p,.071+i*.009,.132+i*.009))};
  });
}

// One wave as wide as the page. It rises from below behind the phone, so no end of it is ever in view.
export function waveAt(p,width,height,screen){
  const origin=plane(screen).at(145/1320,613/2868),[x,y]=origin;
  const t=ease(p,.835,1),k=.00039*402/Math.max(402,width),s=-.62;
  const edge=dx=>y+.44*(Math.cos(s)-Math.sqrt(1-(Math.sin(s)+dx*k)**2))/k;
  const rest=Array.from({length:49},(_,i)=>{const u=-80+(width+160)*i/48;return [u,edge(u-x)];});
  const below=height+40-Math.min(...rest.map(q=>q[1]));
  return {origin,rim:rest.map(([u,w])=>[u,w+below*(1-t)]),opacity:t>0?1:0};
}
export function state(p,width,height,row){
  p=clamp(p);
  const q=geometry(p,width,height,row),mobile=width<980;
  const first=ease(p,.17,.26),second=ease(p,.45,.54);
  const receipt=smooth(p,.793,.849);
  return {p,width,height,phone:q.pose,bounds:bounds(q.body),screen:q.screen,
    box:{x:mobile?24:width*.075,y:mobile?40:height*.35,w:mobile?width-48:width*.32},
    captions:captionState(p,transitions,lines.length),
    cards:opening(p,width,q.screen),press:.025*pulse(p,.12,.17),
    screens:[-first,1-first-second,1-second,-receipt,1-receipt],
    letter:letterLines.map((_,i)=>smooth(p,.275+i*.0055,.302+i*.0055)),
    rows:ticks.map((_,i)=>smooth(p,.537+i*.035,.578+i*.035)),
    ticks:[.561,.598,.636,.679,.76].map(a=>smooth(p,a,a+.03)),
    submit:smooth(p,.668,.716),spin:360*phase(p,.695,.785),
    shift:60*smooth(p,.755,.79),wave:waveAt(p,width,height,q.screen)};
}

function clip(g,x,y,w,h,paint){
  if(w<=0||h<=0)return;
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();paint();g.restore();
}
function piece(g,images,[name,x,y,w,h],dx,dy,scale=1){
  sourceImage(g,images[name],[x,y,w,h],[dx,dy,w*scale,h*scale]);
}
function checklist(g,s,images){
  const dy=s.shift,progress=dy/60;
  // Carry the entire lower stack, including its shadow, under the shortening
  // message. The fifth line and its spinner share this coordinate system.
  g.save();g.translate(0,-dy);
  g.drawImage(images.send,0,0,1320,2868);
  if(dy)g.drawImage(images.send,0,2866,1320,2,0,2868,1320,dy);
  for(let i=0;i<5;i++){
    const y=948+126*i,r=s.rows[i],k=s.ticks[i];
    g.fillStyle='#fff';g.fillRect(119,y-49,1065,98);
    // The white tray and separators remain stationary relative to the rows.
    // Reveal the actual row text, with a short lead-in to avoid a hard cut.
    clip(g,230,y-48,945*r,96,()=>{
      const dx=230+24*(1-r);
      const normal=i<3?['send',230,y-48,945,96]:['pressing',230,y-48-495,945,96];
      const done=i===4?crops.finalRow:['pressing',230,y-48-495,945,96];
      piece(g,images,normal,dx,y-48);
      if(i===2||i===4)clip(g,230,y-48,945*k,96,()=>piece(g,images,done,dx,y-48));
    });
    if(i===4&&k<1){
      g.save();g.translate(174,y);g.rotate(s.spin*Math.PI/180);
      const scale=r*(1-k);
      if(scale>0)piece(g,images,crops.spinner,-29*scale,-29*scale,scale);
      g.restore();
    }
    if(i===2&&k<1){
      const scale=r*(1-k);
      if(scale>0)piece(g,images,['send',145,1171,58,58],174-29*scale,y-29*scale,scale);
    }
    if(k>0)piece(g,images,ticks[i],174-48*k,y-48*k,k);
  }
  g.restore();
  // Everything above the two-line message stays put. Roll the text inside
  // the blue card, then replace the short message as the tray moves up.
  if(dy)g.drawImage(images.send,0,0,1320,720,0,0,1320,720);
  if(s.submit>0){
    clip(g,84,630,1152,218-dy,()=>{
      const travel=218*s.submit;
      if(s.submit<1)g.drawImage(images.send,84,630,1152,218,84,630-travel,1152,218);
      piece(g,images,crops.submitting,84,848-travel);
      if(progress>0)clip(g,84,720,1152,128,()=>{
        const offset=128*progress;
        g.drawImage(images.pressing,84,225,1152,128,84,720-offset,1152,128);
        piece(g,images,crops.detail,0,848-offset);
      });
    });
  }
}
function paintScreen(g,s,images){
  const [job,letter,send,outgoing,sent]=s.screens;
  g.fillStyle='#f2f2f7';g.fillRect(0,0,1320,2868);
  function slide(x,paint){
    if(x<=-1||x>=1)return;
    g.save();g.translate(1320*x,0);paint();g.restore();
  }
  slide(job,()=>{
    g.drawImage(images.pick,0,0);
    if(s.press>0){
      const [,x,y,w,h]=crops.save;
      g.fillStyle='#fff';g.fillRect(x,y,w,h);
      piece(g,images,crops.save,x+w*s.press/2,y+h*s.press/2,1-s.press);
    }
  });
  slide(letter,()=>{
    g.drawImage(images.letter,0,0);
    if(s.letter.at(-1)===1)return;
    g.fillStyle='#fff';g.fillRect(...crops.ink.slice(1));
    letterLines.forEach((y,i)=>{
      const w=540*s.letter[i],h=i===letterLines.length-1?38:27;
      if(w)g.drawImage(images.letter,576,y,w,h,576,y,w,h);
    });
  });
  slide(send,()=>{
    if(sent===0){g.drawImage(images.sent,0,0);return;}
    if(sent===1){checklist(g,s,images);return;}
    // Keep the shared status bar and progress rail fixed during the push.
    g.drawImage(images.sent,0,0,1320,470,0,0,1320,470);
    clip(g,0,470,1320,2398,()=>{
      slide(outgoing,()=>checklist(g,s,images));
      slide(sent,()=>g.drawImage(images.sent,0,0));
    });
  });
  // Keep the device cutout in the same place across screenshot generations.
  rounded(g,472,42,376,110,55,'#000');
}

function paintWave(g,v,width,height){
  g.clearRect(0,0,width,height);if(!v.opacity)return;
  const top=Math.min(...v.rim.map(q=>q[1])),grad=g.createLinearGradient(0,top,0,height),css=getComputedStyle(g.canvas);
  // The last colour is the page itself, so the next part follows without a line.
  ['--wave-0','--wave-1','--page'].forEach((c,i)=>grad.addColorStop([0,.52,1][i],css.getPropertyValue(c).trim()));
  g.beginPath();for(const [u,w] of v.rim)g.lineTo(u,w);
  g.lineTo(width+80,height+80);g.lineTo(-80,height+80);g.closePath();g.fillStyle=grad;g.fill();
}

export function mount(el,{images={},reduced=false,phoneRow=null}={}){
  if(reduced)return reducedList(el,stills,images);
  const root=element('div','hirely-scene apply-scene',el);
  const copy=makeCaptions(root,'01 / AUTO APPLY',lines);
  const stage=element('div','apply-stage',root);
  stage.setAttribute('aria-hidden','true');
  const sheet=element('canvas','scene-wave',stage);
  const phone=createPhone(stage,phoneRow);
  const jobs=cards.map(()=>element('canvas','job-plane',stage));
  const status=element('p','scene-description',root);
  status.textContent='Hirely writes a letter for the Tandlewick barista role, checks the application and submits it. The confirmation includes a follow-up reminder.';
  let width,height,ctx,back,last=null,dead=false,hasWave=false;
  function draw(p){
    p=clamp(p);if(dead||last===p)return;
    const s=state(p,width,height,phoneRow);
    updateCaptions(copy,s.captions,s.box);
    const screen=phone.draw(ctx,p,g=>{
      // At either end only the projected layers move.
      if(!phoneRow&&last!==null&&((last<.12&&p<.12)||(last> .849&&p>.849)))return;
      paintScreen(g,s,images);
    });
    if(s.wave.opacity||hasWave){
      paintWave(back,phoneRow?waveAt(p,width,height,screen):s.wave,width,height);
      hasWave=s.wave.opacity>0;
    }
    jobs.forEach((c,i)=>{
      const {opacity,quad}=s.cards[i];
      c.style.opacity=opacity;
      if(opacity)c.style.transform=plane(quad).css(cards[i].rect[2]/3,cards[i].rect[3]/3);
    });
    last=p;
  }
  function resize(){
    if(dead)return;
    const r=el.getBoundingClientRect();
    width=Math.max(1,r.width);height=Math.max(1,r.height);
    const density=Math.min(2,globalThis.devicePixelRatio||1);
    ctx=phone.resize(width,height,density);
    back=canvasSize(sheet,width,height,density);
    jobs.forEach((c,i)=>{
      const {key,rect}=cards[i],w=rect[2]/3,h=rect[3]/3;
      const g=canvasSize(c,w,h,density);
      rounded(g,0,0,w,h,[26,26,13,13]);g.clip();
      g.fillStyle='#fff';g.fillRect(0,0,w,h);
      sourceImage(g,images[key],rect,[0,0,w,h]);
    });
    const p=last??0;last=null;draw(p);
  }
  resize();
  return {draw,resize,destroy(){dead=true;root.remove();}};
}
