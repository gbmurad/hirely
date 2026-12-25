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
  const pick=ease(p,.024,.106);
  const sink=ease(p,.067,.16),land=smooth(p,.091,.16);
  const reach=Math.min(.61*sw,Math.max(0,Math.min(cx,w-cx)-sw*.51-15));
  return cards.map(({rect:[x,y,rw,rh]},i)=>{
    const chosen=i===2,sign=i===0?1:-1;
    const depth=chosen?(52+124*pick)*(1-land):-30;
    const cw=sw*rw/1320*(chosen?1:.91),ch=cw*rh/rw;
    const pose={x:cx+(chosen?0:sign*reach*(1-sink)),
      y:cy+sw*(chosen?-.055*pick*(1-land):.49+i*.34),
      w:cw,h:ch,z:depth,rx:chosen?-3:5*(1-sink),ry:chosen?-4:sign*-8*(1-sink),rz:chosen?-1:sign*5*(1-sink)};
    const lifted=corners(pose,1200,[cx,cy]);
    const target=[[x,y],[x+rw,y],[x+rw,y+rh],[x,y+rh]].map(([u,v])=>map.at(u/1320,v/2868));
    const quad=chosen?lifted.map((pt,j)=>pt.map((k,l)=>mix(k,target[j][l],land))):lifted;
    return {quad,depth,opacity:chosen?1-smooth(p,.134,.166):p<.165?1:0};   // the others never fade: they are gone once they lie behind the phone
  });
}

// The first two paragraphs, with line breaks from the Onyx original.
// The 1320px capture only has 18px letterforms. Keep its original ink on
// approach and set the same lines at 2x with the app's Avenir Next up close.
const excerpt=[
  'Dear Tandlewick Coffee hiring team,',
  "I'm applying for the Barista role at your Los Angeles",
  "shop. I've made espresso drinks and run a register for",
  "two years, and I'd like to bring that experience to a",
  "neighborhood coffee shop with regulars. I'm quick and",
  "friendly through a rush, and I'm careful with cash.",
  'At a campus coffee cart I work the morning rush, when',
  'the line is longest and every order needs to be right the',
  'first time. I take orders, make espresso drinks, and keep',
  'the bar stocked and clean so the next shift starts ready. I',
  'also count and balance the cash drawer at close, and I',
  'train new hires on the register and the espresso bar.'
];
// what the close-up shows of the letter's page, in source pixels: with some of the dark rail, or only the text on a phone
const crop=width=>width<980?{x:560,w:572}:{x:538,w:612};
function letterView(p,width,height,screen,copy){
  const u=smooth(p,.245,.303)*(1-smooth(p,.425,.48));
  const cut=crop(width),map=plane(screen),[x,y]=map.at(cut.x/1320,1254/2868);
  const sw=map.at((cut.x+cut.w)/1320,1254/2868)[0]-x;
  const [cx,cy]=map.at(.5,.5);
  const room=width<980?14:copy.x+copy.w+28,w=mix(sw,Math.min(640,width-room-(width<980?14:24),height*1.06),u);
  return {cut,x:mix(x,Math.max(room,Math.min(width-14-w,cx-w/2)),u),y:mix(y,cy-w*211/cut.w,u),w,h:w*422/cut.w,
    opacity:smooth(p,.245,.28)*(1-smooth(p,.448,.48)),
    inkOpacity:smooth(p,.26,.299)*(1-smooth(p,.437,.474))};
}
function paintDetail(g,s,img){
  const {x,w}=s.detail.cut,dx=576-x;
  g.fillStyle='white';g.fillRect(0,0,w,422);
  g.drawImage(img,x,1254,w,422,0,0,w,422);
  g.fillRect(dx,45,Math.min(540,w-dx),377);
  g.font='18.5px "Avenir Next", Avenir, sans-serif';
  g.fillStyle='#232328';
  excerpt.forEach((line,i)=>{
    const y=letterLines[i],shown=540*s.letter[i];
    if(!shown)return;
    clip(g,dx,y-1254,shown,27,()=>{
      g.globalAlpha=1-s.detail.inkOpacity;
      g.drawImage(img,576,y,540,27,dx,y-1254,540,27);
      g.globalAlpha=s.detail.inkOpacity;
      g.fillText(line,dx+8,y-1254+20,518);
    });
  });
}
export function state(p,width,height,row){
  p=clamp(p);
  const q=geometry(p,width,height,row);
  const first=smooth(p,.165,.245),second=smooth(p,.48,.55);
  const receipt=smooth(p,.79,.85);
  return {p,width,height,phone:q.pose,bounds:bounds(q.body),screen:q.screen,
    box:q.copy,detail:letterView(p,width,height,q.screen,q.copy),
    captions:captionState(p,transitions,lines.length),
    cards:opening(p,width,q.screen),press:.025*pulse(p,.12,.17),
    screens:[-first,1-first-second,1-second,-receipt,1-receipt],
    letter:letterLines.map((_,i)=>i<12?phase(p,.278+i*.0065,.287+i*.0065):smooth(p,.36+(i-12)*.003,.392+(i-12)*.003)),
    busy:smooth(p,.722,.742),
    ticks:[.556,.595,.634,.681,.743].map((a,i)=>smooth(p,a,a+(i<2?.036:.046))),
    submit:smooth(p,.668,.716),spin:360*phase(p,.695,.785),
    shift:60*smooth(p,.755,.79)};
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
  g.save();
  // The moved part starts below the card's top, or its blue would shine through the cut above it as a thin line.
  if(dy){g.beginPath();g.rect(0,700,1320,2168);g.clip();}
  g.translate(0,-dy);
  g.drawImage(images.send,0,0,1320,2868);
  if(dy)g.drawImage(images.send,0,2866,1320,2,0,2868,1320,dy);
  for(let i=0;i<5;i++){
    const y=948+126*i,k=s.ticks[i],row=[230,y-48,945,96],wipe=(t,from)=>{if(t>0)clip(g,230,y-48,945*t,96,()=>piece(g,images,from,230,y-48));};
    g.fillStyle='#fff';g.fillRect(119,y-49,1065,98);
    // waiting, then at work (only the last one), then done: the app's own three ways to write a row
    piece(g,images,['send',...row],230,y-48);
    if(i===4)wipe(s.busy,['pressing',230,y-48-495,945,96]);
    if(i===2||i===3)wipe(k,['pressing',230,y-48-495,945,96]);
    if(i===4)wipe(k,crops.finalRow);
    // the open circle of a waiting row
    const open=(1-k)*(i===4?1-s.busy:1),spin=i===4?s.busy*(1-k):0;
    if(open>0)piece(g,images,['send',126,1278,96,96],174-48*open,y-48*open,open);
    if(spin>0){
      g.save();g.translate(174,y);g.rotate(s.spin*Math.PI/180);
      piece(g,images,crops.spinner,-29*spin,-29*spin,spin);
      g.restore();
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
  // The clock, signal and battery stand at the same place in every screen, so they never move. What lies
  // behind them belongs to the screen below it, also when a sheet has dimmed the whole top.
  const top=s.p>=.55?470:162;
  [[job,images.pick],[letter,images.letter],[send,images.send]].forEach(([x,img])=>{
    if(x>-1&&x<1)clip(g,Math.max(0,1320*x),0,1320*(1-Math.abs(x)),162,()=>g.drawImage(img,0,0,1320,162,0,0,1320,162));
  });
  // The last two shots share the entire Auto Apply navigation and progress rail.
  if(top>162)g.drawImage(images.send,0,162,1320,308,0,162,1320,308);
  clip(g,0,top,1320,2868-top,()=>{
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
    slide(outgoing,()=>checklist(g,s,images));
    slide(sent,()=>g.drawImage(images.sent,0,0));
  });
  });
  // Keep the device cutout in the same place across screenshot generations.
  rounded(g,472,42,376,110,55,'#000');
}

export function mount(el,{images={},reduced=false,phoneRow=null}={}){
  if(reduced)return reducedList(el,stills,images);
  const root=element('div','hirely-scene apply-scene',el);
  const copy=makeCaptions(root,'01 / AUTO APPLY',lines);
  const stage=element('div','apply-stage',root);
  stage.setAttribute('aria-hidden','true');
  const behind=cards.slice(0,2).map(()=>element('canvas','job-plane',stage));
  const phone=createPhone(stage,phoneRow);
  const jobs=[...behind,element('canvas','job-plane',stage)];
  const closeup=element('canvas','letter-detail',stage);
  const status=element('p','scene-description',root);
  status.textContent='Hirely writes a letter for the Tandlewick barista role, checks the application and submits it. The confirmation includes a follow-up reminder.';
  let width,height,ctx,detailCtx,last=null,dead=false;
  function draw(p){
    p=clamp(p);if(dead||last===p)return;
    const s=state(p,width,height,phoneRow);
    updateCaptions(copy,s.captions,s.box);
    const screen=phone.draw(ctx,p,g=>{
      // At either end only the projected layers move.
      if(!phoneRow&&last!==null&&((last<.12&&p<.12)||(last>=.85&&p>=.85)))return;
      paintScreen(g,s,images);
    });
    closeup.style.opacity=s.detail.opacity;
    if(s.detail.opacity){
      const {x,y,w}=s.detail;
      closeup.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+w/s.detail.cut.w+')';
      paintDetail(detailCtx,s,images.letter);
    }
    jobs.forEach((c,i)=>{
      const {opacity,quad}=s.cards[i];
      c.style.opacity=opacity;
      if(opacity)c.style.transform=plane(quad).css(cards[i].rect[2]/3,cards[i].rect[3]/3);
    });
    last=p;

    return {...s.bounds};
  }
  function resize(){
    if(dead)return;
    const r=el.getBoundingClientRect();
    width=Math.max(1,r.width);height=Math.max(1,r.height);
    const density=2;
    ctx=phone.resize(width,height,density);
    detailCtx=canvasSize(closeup,crop(width).w,422,width<980?2:2.4);
    jobs.forEach((c,i)=>{
      const {key,rect}=cards[i],w=rect[2]/3,h=rect[3]/3;
      const g=canvasSize(c,w,h,Math.min(3,density*geometry(0,width,height).fit*1.22));
      rounded(g,0,0,w,h,[26,26,13,13]);g.clip();
      g.fillStyle='#fff';g.fillRect(0,0,w,h);
      sourceImage(g,images[key],rect,[0,0,w,h]);
    });
    const p=last??0;last=null;draw(p);
  }
  resize();
  return {draw,resize,phoneBox(p=last){return bounds(geometry(p,width,height,phoneRow).body);},destroy(){dead=true;root.remove();}};
}
