// sketch.js — Meanderings of a Dying River

(function() {

const RIVER_COLOR = [52, 28, 12];

const HALO_RINGS = [
  [[105,138, 95,70],[82,115,72,90],[58,90,52,110],[38,62,34,130]],
  [[ 80,125,112,70],[60,100,88,90],[42,74,65,110],[28,52,46,130]],
  [[188,158,112,70],[158,128,85,90],[128,95,58,110],[95,62,35,130]],
];

function lp(a,b,t){ return a+(b-a)*t; }

let sk, T=0, startMs=null, done=false, started=false;
const N=10, NR=3;
let rivers = makeRivers();

function makeRivers(){
  return Array.from({length:NR},(_,ri)=>({
    phase: ri*2.3,
    bendOffs: Array.from({length:N},(_,i)=>i*4.1+0.7+ri*7.9)
  }));
}

function getContainerSize(){
  const el = document.getElementById('sketch-container');
  return [el.clientWidth, el.clientHeight];
}

function makeCenterline(river, cy, beltHalf){
  const W=sk.width, ds=3, max=Math.ceil(W*2.2/ds);
  const omega0=lp(1.10,1.72,T), lam=W/(N*0.5);
  const amps=river.bendOffs.map(o=>omega0*lp(0.40,1.0,sk.noise(o)));
  let x=0,y=cy,s=0; const pts=[{x,y}];
  for(let i=0;i<max;i++){
    const bi=Math.floor((s/(W*2.2))*N*2)%N;
    const th=amps[Math.min(bi,N-1)]*Math.sin(2*Math.PI*s/lam+river.phase);
    x+=Math.cos(th)*ds;
    y=Math.max(cy-beltHalf,Math.min(cy+beltHalf,y+Math.sin(th)*ds));
    s+=ds; pts.push({x,y});
    if(x>=W+ds) break;
  }
  return pts;
}

function buildEdges(pts,hw0){
  const L=[],R=[];
  for(let i=0;i<pts.length;i++){
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.sqrt(dx*dx+dy*dy)||1;
    const px=-dy/d,py=dx/d;
    const a2=pts[Math.max(0,i-4)],b2=pts[Math.min(pts.length-1,i+4)];
    let da=Math.abs(Math.atan2(b2.y-pts[i].y,b2.x-pts[i].x)-Math.atan2(pts[i].y-a2.y,pts[i].x-a2.x));
    if(da>Math.PI) da=Math.PI*2-da;
    const hw=hw0*lp(0.45,1.5,Math.min(da/(Math.PI*0.5),1.0));
    L.push({x:pts[i].x+px*hw,y:pts[i].y+py*hw});
    R.push({x:pts[i].x-px*hw,y:pts[i].y-py*hw});
  }
  return {L,R};
}

function drawRing(pts,o,inn,r,g,b,a){
  if(pts.length<4) return;
  const {L:Lo,R:Ro}=buildEdges(pts,o);
  const {L:Li,R:Ri}=buildEdges(pts,inn);
  const ctx=sk.drawingContext;
  ctx.beginPath();
  ctx.moveTo(Lo[0].x,Lo[0].y);
  Lo.forEach(p=>ctx.lineTo(p.x,p.y));
  for(let i=Ro.length-1;i>=0;i--) ctx.lineTo(Ro[i].x,Ro[i].y);
  ctx.closePath();
  ctx.moveTo(Li[0].x,Li[0].y);
  for(let i=Li.length-1;i>=0;i--) ctx.lineTo(Li[i].x,Li[i].y);
  Ri.forEach(p=>ctx.lineTo(p.x,p.y));
  ctx.closePath();
  ctx.fillStyle=`rgba(${r},${g},${b},${a/255})`;
  ctx.fill('evenodd');
}

window.startSketch = function(){
  if(started) return;
  started=true; startMs=null;
  rivers=makeRivers();
  T=0; done=false;
  if(sk) sk.loop();
};

new p5(function(p){
  sk=p;

  p.setup=function(){
    const [w,h]=getContainerSize();
    const cnv=p.createCanvas(w,h);
    cnv.parent('sketch-container');
    cnv.style('background','transparent');
    p.colorMode(p.RGB,255);
    p.frameRate(30);
    p.noiseDetail(1,0.5);
    p.clear();
    p.noLoop();
  };

  p.windowResized=function(){
    const [w,h]=getContainerSize();
    p.resizeCanvas(w,h);
    p.clear();
    if(started){ startMs=null; T=0; done=false; rivers=makeRivers(); }
  };

  p.draw=function(){
    if(!started||done){ p.clear(); return; }
    if(!startMs) startMs=p.millis();

    const elapsed=(p.millis()-startMs)/1000;
    const TOTAL=86400, SPLIT=46080, FADE=77760; // 24h, 16h, 21.6h in seconds
    T=Math.min(1,elapsed/TOTAL);

    const raw=elapsed<SPLIT?0:Math.min(1,(elapsed-SPLIT)/(FADE-SPLIT));
    const sep=1-Math.pow(1-raw,2);
    const fade=elapsed<FADE?0:Math.min(1,(elapsed-FADE)/(TOTAL-FADE));

    const drift=lp(0.004,0.010,T), ph=lp(0.010,0.018,T);
    rivers.forEach(r=>{
      r.phase+=ph;
      for(let i=0;i<N;i++) r.bendOffs[i]+=drift*(0.8+i*0.08);
    });

    p.clear();
    const H=p.height,W=p.width;
    const bh=H/NR, belt=bh*0.38, cy0=H*0.5;

    rivers.forEach((river,ri)=>{
      const sign=ri===0?-1:ri===2?1:0;
      const tcy=cy0+sign*H*0.14;
      const cy=lp(cy0,tcy,sep);
      const pts=makeCenterline(river,cy,belt);

      const ta=lp(0.4,1.0,Math.min(1,elapsed/FADE))*(1-fade);
      const rings=HALO_RINGS[ri];
      [[48,34],[34,22],[22,13],[13,6]].forEach(([o,inn],wi)=>{
        const [rr,rg,rb,ra]=rings[wi];
        drawRing(pts,o,inn,rr,rg,rb,Math.round(ra*ta));
      });

      const [rr,rg,rb]=RIVER_COLOR;
      p.push();
      p.noFill();
      p.stroke(rr,rg,rb,Math.round(255*(1-fade)));
      p.strokeWeight(5);
      p.strokeCap(p.ROUND); p.strokeJoin(p.ROUND);
      p.beginShape();
      p.curveVertex(pts[0].x,pts[0].y);
      pts.forEach(pt=>p.curveVertex(pt.x,pt.y));
      p.curveVertex(pts[pts.length-1].x,pts[pts.length-1].y);
      p.endShape();
      p.pop();
    });

    // frame
    const m=18;
    p.push(); p.noFill();
    p.stroke(30,20,12,120); p.strokeWeight(1);
    p.rect(m,m,W-m*2,H-m*2);
    p.pop();

    // title text
    if(fade>=1){
      const ta2=Math.min(255,Math.round((elapsed-TOTAL)/5400*255)); // fade in over 1.5h
      p.push();
      p.textFont('Arial,Helvetica,sans-serif');
      p.textAlign(p.LEFT,p.BOTTOM);
      p.noStroke(); p.fill(30,20,12,ta2);
      const qx=W*0.5+m, qw=W*0.5-m*2, qy=H-m;
      const l1='MEANDERINGS',l2='OF A DYING RIVER';
      p.textSize(12);
      const pw=Math.max(p.textWidth(l1),p.textWidth(l2));
      const fs=Math.floor(12*(qw/pw)*0.95);
      p.textSize(fs); p.textLeading(fs*1.12);
      p.text(l1+'\n'+l2,qx,qy);
      p.pop();
    }

    if(elapsed>=TOTAL+10800){ done=true; p.noLoop(); } // stop 3h after fade
  };
});

})();
