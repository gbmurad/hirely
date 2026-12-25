// Both backends expose screen corners in scene CSS pixels, clockwise from TL.
// The host owns decoded pictures. A row uses a common transparent frame with
// width, height, referenceHeight (level phone height) and equally spaced frames.
// Each frame has body, optional shadow/glass layers, corners and radius in pixels.
import {clamp,mix,poseTrack,corners,element,canvasSize,rounded} from './motion-core.js';

const camera=[
  {p:0,zoom:1,rx:0,ry:-8},{p:.13,zoom:1,rx:0,ry:0},
  {p:.17,zoom:1,rx:0,ry:0},{p:.21,zoom:1.02,rx:2,ry:10},
  {p:.28,zoom:1,rx:0,ry:0},{p:.44,zoom:1,rx:0,ry:0},
  {p:.485,zoom:1,rx:-2,ry:-10},{p:.55,zoom:1,rx:0,ry:0},
  {p:.742,zoom:1,rx:0,ry:0},{p:.782,zoom:.956,rx:1,ry:5},
  {p:.85,zoom:1,rx:0,ry:0},{p:1,zoom:1,rx:0,ry:0}
];
// where the words above end on narrow screens; the page measures it, because its lines differ in length and size
export const words={end:0};
export function geometry(p,width,height,row){
  const stacked=width<980;
  const fraction=width<700?.70:.80;
  const top=stacked?(words.end||height*.23)+16:0,foot=stacked?46:0;      // below the phone: the small print
  const fit=Math.max(.01,Math.min(height*fraction/972,(height-top-foot)/972,width*(stacked?.84:.41)/456,1.45));
  const copyWidth=Math.min(520,width*.37),gap=Math.min(76,width*.055);
  const x=stacked?width/2:(width+copyWidth+gap)/2;
  const y=stacked?(top+height-foot)/2:height/2;
  const copy=stacked?{x:18,y:Math.max(12,(y-fit*486)*.16),w:width-36}
    :{x:x-fit*228-gap-copyWidth,y:height/2,w:copyWidth};
  const {zoom,rx,ry}=poseTrack(p,camera),k=fit*zoom;
  const pose={x,y,w:456*k,h:972*k,z:0,rx,ry,rz:0};
  const project=(w,h)=>corners({...pose,w:w*k,h:h*k},1200,[width/2,height/2]);
  if(!row)return {copy,pose,body:project(456,972),screen:project(440,956),radius:53,fit};
  // The row already contains its camera move. Only scale it to fit the slot.
  const t=clamp(p)*(row.frames.length-1),i=Math.floor(t),f=t-i;
  const a=row.frames[i],b=row.frames[Math.min(i+1,row.frames.length-1)];
  const scale=972*fit/row.referenceHeight;
  const point=(u,v)=>[x+(u-row.width/2)*scale,y+(v-row.height/2)*scale];
  const body=[point(0,0),point(row.width,0),point(row.width,row.height),point(0,row.height)];
  const screen=a.corners.map(([u,v],j)=>point(mix(u,b.corners[j][0],f),mix(v,b.corners[j][1],f)));
  const radius=mix(a.radius,b.radius,f)*440/Math.hypot(screen[1][0]-screen[0][0],screen[1][1]-screen[0][1])*scale;
  return {copy,pose,body,screen,radius,fit,a,b,f};
}

// Homography from a unit square to a projected plane. The same map pins
// the app texture, the picked job and the origin of the departing wave.
export function plane([[x,y],[x1,y1],[x2,y2],[x3,y3]]){
  const ax=x1-x2,ay=y1-y2,bx=x3-x2,by=y3-y2;
  const sx=x-x1+x2-x3,sy=y-y1+y2-y3,d=ax*by-ay*bx;
  const g=(sx*by-sy*bx)/d,h=(sy*ax-sx*ay)/d;
  const a=x1*(1+g)-x,b=y1*(1+g)-y,c=x3*(1+h)-x,e=y3*(1+h)-y;
  return {
    at(u,v){const z=1+g*u+h*v;return [(x+a*u+c*v)/z,(y+b*u+e*v)/z];},
    css(w,hgt){return 'matrix3d('+[a/w,b/w,0,g/w,c/hgt,e/hgt,0,h/hgt,0,0,1,0,x,y,0,1].join(',')+')';}
  };
}

function rim(g){
  rounded(g,0,0,456,972,61,'#20252d');
  const metal=g.createLinearGradient(0,0,422,864);
  metal.addColorStop(0,'#a8b4c5');metal.addColorStop(.12,'#f1f6ff');metal.addColorStop(.27,'#384253');metal.addColorStop(.54,'#8191ae');metal.addColorStop(1,'#10151c');
  rounded(g,1,1,454,970,60,metal);
  rounded(g,4,4,448,964,57,'#10141a');
  rounded(g,.7,.7,454.6,970.6,60);
  g.strokeStyle='rgba(238,245,255,.48)';g.lineWidth=1;g.stroke();
}
export function createPhone(parent,row){
  const layer=()=>element('canvas','phone-plane',parent);
  const shadow=row?layer():null,body=layer(),screen=layer(),glass=row?layer():null;
  if(!row)body.classList.add('apply-device');
  let width,height,back,shade,light,previous;
  const bw=row?.width??456,bh=row?.height??972;
  function resize(w,h,density){
    width=w;height=h;previous=null;
    const {fit}=geometry(0,w,h,row);
    const scale=density*fit*(row?972/row.referenceHeight:1);
    back=canvasSize(body,bw,bh,scale);
    if(row){
      shade=canvasSize(shadow,bw,bh,scale);
      light=canvasSize(glass,bw,bh,scale);
    }
    else rim(back);
    return canvasSize(screen,440,956,Math.min(3,density*fit*1.02));
  }
  function draw(ctx,p,screenPainter){
    const q=geometry(p,width,height,row);
    body.style.transform=plane(q.body).css(bw,bh);
    if(row){
      shadow.style.transform=glass.style.transform=body.style.transform;
      if(previous!==p){
        // Add the two premultiplied samples on transparent layers. Normal
        // source-over compositing would make the rim translucent halfway.
        for(const key of ['shadow','body','glass']){
          const g=key==='glass'?light:key==='shadow'?shade:back;
          g.clearRect(0,0,bw,bh);
          g.globalCompositeOperation='lighter';
          for(const [frame,weight] of [[q.a,1-q.f],[q.b,q.f]]){
            if(!frame[key]||!weight)continue;
            g.globalAlpha=weight;g.drawImage(frame[key],0,0,bw,bh);
          }
          g.globalAlpha=1;
        }
      }
    }
    screen.style.transform=plane(q.screen).css(440,956);
    if(row)ctx.clearRect(0,0,440,956);
    ctx.save();rounded(ctx,0,0,440,956,q.radius);ctx.clip();
    ctx.scale(1/3,1/3);screenPainter(ctx);ctx.restore();
    previous=p;
    return q.screen;
  }
  return {draw,resize};
}
