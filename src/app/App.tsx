import { useState, useEffect, useRef } from "react";
import bgImage   from "@/imports/ChatGPT_Image_27_Haz_2026_15_02_16.png";
import dossierBg from "@/imports/ChatGPT_Image_28_Haz_2026_22_50_04.png";
import briefBg   from "@/imports/ChatGPT_Image_28_Haz_2026_23_10_42.png";
import briefBg1  from "@/imports/ChatGPT_Image_28_Haz_2026_23_10_42-1.png";

// ── typography ────────────────────────────────────────────────────────────────
const MONO: React.CSSProperties = { fontFamily: "'Share Tech Mono', monospace" };
const COND: React.CSSProperties = { fontFamily: "'Barlow Condensed', sans-serif" };

// ── shared hooks ──────────────────────────────────────────────────────────────
function useClock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t); }, []);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(time.getHours())}:${p(time.getMinutes())}:${p(time.getSeconds())}`;
}

// ── shared UI atoms ───────────────────────────────────────────────────────────
function ScanLines() {
  return <div className="absolute inset-0 pointer-events-none" style={{ background:"repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(0,0,0,0.08) 3px,rgba(0,0,0,0.08) 4px)", zIndex:30 }} />;
}
function NoiseOverlay() {
  return <div className="absolute inset-0 pointer-events-none" style={{ zIndex:29, opacity:0.035, backgroundImage:`url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`, backgroundSize:"150px 150px" }} />;
}
function GridOverlay() {
  return <div className="absolute inset-0 pointer-events-none" style={{ zIndex:3, backgroundImage:"linear-gradient(rgba(255,59,48,0.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,59,48,0.025) 1px,transparent 1px)", backgroundSize:"80px 80px" }} />;
}
function CornerBrackets() {
  return (<>{[{p:"top-4 left-4",bt:1,bb:0,bl:1,br:0},{p:"top-4 right-4",bt:1,bb:0,bl:0,br:1},{p:"bottom-4 left-4",bt:0,bb:1,bl:1,br:0},{p:"bottom-4 right-4",bt:0,bb:1,bl:0,br:1}].map(({p,bt,bb,bl,br},i)=>(
    <div key={i} className={`absolute ${p} w-5 h-5 pointer-events-none`} style={{ zIndex:25, borderColor:"rgba(255,255,255,0.1)", borderStyle:"solid", borderTopWidth:bt, borderBottomWidth:bb, borderLeftWidth:bl, borderRightWidth:br }} />
  ))}</>);
}
function SceneBackground({ dim=false }:{ dim?:boolean }) {
  return (<>
    <div className="absolute inset-0" style={{ backgroundImage:`url(${bgImage})`, backgroundSize:"cover", backgroundPosition:"center", opacity:dim?0.35:0.9 }} />
    <div className="absolute inset-0" style={{ background:"rgba(4,4,4,0.45)" }} />
    <div className="absolute inset-0" style={{ background:dim?"rgba(6,6,6,0.72)":"linear-gradient(to right,#060606 0%,#060606 35%,rgba(6,6,6,0.88) 50%,rgba(6,6,6,0.3) 68%,rgba(6,6,6,0.05) 85%,transparent 100%)" }} />
    <div className="absolute top-0 left-0 right-0 h-32" style={{ background:"linear-gradient(to bottom,rgba(6,6,6,0.9),transparent)" }} />
    <div className="absolute bottom-0 left-0 right-0 h-40" style={{ background:"linear-gradient(to top,rgba(6,6,6,0.95),transparent)" }} />
  </>);
}
function GlitchTitle({ children }:{ children:string }) {
  const [g,setG]=useState(false); const [off,setOff]=useState({x:0,y:0});
  useEffect(()=>{ const s=()=>setTimeout(()=>{ setG(true); setOff({x:(Math.random()-.5)*8,y:(Math.random()-.5)*4}); setTimeout(()=>{setG(false);s();},100+Math.random()*180); },4000+Math.random()*6000); s(); },[]);
  const base:React.CSSProperties={fontFamily:"'Barlow Condensed',sans-serif",fontSize:"clamp(3rem,7vw,5.5rem)",fontWeight:900,lineHeight:0.92,letterSpacing:"-0.01em",color:"#ffffff"};
  return (
    <div className="relative select-none">
      {g&&(<><div className="absolute inset-0 pointer-events-none" style={{...base,color:"#FF3B30",opacity:0.6,transform:`translate(${off.x+4}px,${off.y}px)`,clipPath:"inset(20% 0 60% 0)",whiteSpace:"pre-line"}}>{children}</div><div className="absolute inset-0 pointer-events-none" style={{...base,color:"#00ffdd",opacity:0.35,transform:`translate(${-off.x}px,${off.y+2}px)`,clipPath:"inset(65% 0 5% 0)",whiteSpace:"pre-line"}}>{children}</div></>)}
      <div style={{...base,whiteSpace:"pre-line"}}>{children}</div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// GAME WORLD CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════

const LW=800,LH=500,PR=8,SX=712,SY=58,SR=30,PSPD=2.0;
interface Obs{x:number;y:number;w:number;h:number;t:string;lb?:string}
interface Cam{x:number;y:number;a:number;spd:number;range:number;fov:number}
interface Drop{x:number;y:number;s:number;o:number;l:number}
interface Blob{x:number;y:number;r:number;vx:number;vy:number;op:number}

const OBS:Obs[]=[
  {x:0,y:0,w:800,h:18,t:"wall"},{x:0,y:482,w:800,h:18,t:"wall"},{x:0,y:0,w:18,h:500,t:"wall"},{x:782,y:0,w:18,h:500,t:"wall"},
  {x:268,y:18,w:14,h:148,t:"wall"},{x:268,y:296,w:14,h:186,t:"wall"},
  {x:36,y:52,w:168,h:13,t:"shelf",lb:"ARCHIVE-A7"},{x:36,y:80,w:168,h:13,t:"shelf",lb:"ARCHIVE-B2"},{x:36,y:108,w:168,h:13,t:"shelf",lb:"ARCHIVE-C9"},
  {x:36,y:198,w:168,h:13,t:"shelf",lb:"SECTOR-D4"},{x:36,y:226,w:168,h:13,t:"shelf",lb:"SECTOR-E1"},{x:36,y:254,w:168,h:13,t:"shelf",lb:"SECTOR-F8"},
  {x:36,y:348,w:168,h:13,t:"shelf",lb:"MEMORY-G3"},{x:36,y:376,w:168,h:13,t:"shelf",lb:"MEMORY-H6"},{x:36,y:404,w:168,h:13,t:"shelf",lb:"MEMORY-I0"},
  {x:306,y:52,w:124,h:13,t:"shelf",lb:"CLASS-01"},{x:306,y:80,w:124,h:13,t:"shelf",lb:"CLASS-02"},{x:323,y:178,w:13,h:104,t:"shelf",lb:"SRV-A"},
  {x:304,y:312,w:52,h:52,t:"crate"},{x:366,y:324,w:44,h:44,t:"crate"},{x:420,y:308,w:36,h:36,t:"crate"},
  {x:546,y:198,w:13,h:120,t:"shelf",lb:"VAULT-1"},{x:576,y:198,w:13,h:120,t:"shelf",lb:"VAULT-2"},
  {x:616,y:354,w:142,h:13,t:"shelf",lb:"RESTRICTED-A"},{x:616,y:382,w:142,h:13,t:"shelf",lb:"RESTRICTED-B"},{x:616,y:410,w:142,h:13,t:"shelf",lb:"CLASSIFIED-C"},
  {x:596,y:52,w:60,h:13,t:"shelf",lb:"VAULT-X"},{x:596,y:80,w:60,h:13,t:"shelf",lb:"VAULT-Y"},
  {x:456,y:374,w:74,h:34,t:"desk"},{x:456,y:430,w:74,h:34,t:"desk"},
];
const CABLES=[{fx:238,fy:182,cx:120,cy:140,tx:18,ty:100},{fx:552,fy:122,cx:680,cy:80,tx:782,ty:60},{fx:395,fy:368,cx:395,cy:445,tx:400,ty:482},{fx:655,fy:308,cx:742,cy:328,tx:782,ty:360},{fx:238,fy:182,cx:290,cy:128,tx:306,ty:80}];
const INIT_CAMS:Cam[]=[{x:238,y:182,a:2.8,spd:0.008,range:170,fov:1.1},{x:552,y:122,a:-0.2,spd:-0.006,range:162,fov:1.0},{x:395,y:368,a:4.5,spd:0.007,range:152,fov:1.1},{x:655,y:308,a:2.0,spd:-0.009,range:148,fov:1.0}];
const makeRain=():Drop[]=>Array.from({length:90},()=>({x:Math.random()*LW,y:Math.random()*LH,s:1.6+Math.random()*2.4,o:0.05+Math.random()*0.12,l:6+Math.random()*12}));
const makeBlob=():Blob[]=>Array.from({length:4},()=>({x:Math.random()*LW,y:Math.random()*LH,r:60+Math.random()*90,vx:(Math.random()-.5)*.12,vy:(Math.random()-.5)*.08,op:.022+Math.random()*.032}));
function wallHit(nx:number,ny:number):boolean{for(const o of OBS){const cx=Math.max(o.x,Math.min(nx,o.x+o.w)),cy=Math.max(o.y,Math.min(ny,o.y+o.h));if((nx-cx)**2+(ny-cy)**2<PR*PR)return true;}return false;}
function inCone(px:number,py:number,c:Cam):boolean{const dx=px-c.x,dy=py-c.y;if(dx*dx+dy*dy>c.range*c.range)return false;let a=Math.atan2(dy,dx)-c.a;while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return Math.abs(a)<c.fov/2;}

// ── main canvas render ────────────────────────────────────────────────────────

type GameRenderState = {
  px:number; py:number; cams:Cam[]; rain:Drop[]; fog:Blob[];
  alert:number; detected:boolean; won:boolean; t:number; glitch:boolean;
  carrying:boolean; photoX:number; photoY:number; photoLiftAnim:number;
};

const PHOTO_ORIG_X=410, PHOTO_ORIG_Y=244;

function drawPhotograph(ctx:CanvasRenderingContext2D, x:number, y:number, t:number, lift:number, opacity:number){
  const W=28,H=20;
  const bob=lift>0?Math.sin(t*3.5)*1.4:0;
  const fy=y+bob;

  // Warm glow
  const glw=ctx.createRadialGradient(x,fy,0,x,fy,32+lift*14);
  glw.addColorStop(0,`rgba(235,205,140,${(0.14+lift*0.08)*opacity})`);
  glw.addColorStop(0.5,`rgba(235,205,140,${0.05*opacity})`);
  glw.addColorStop(1,"rgba(235,205,140,0)");
  ctx.beginPath();ctx.arc(x,fy,32+lift*14,0,Math.PI*2);ctx.fillStyle=glw;ctx.fill();

  // Drop shadow (fades as it lifts)
  if(lift<0.9){
    const sh=(1-lift)*3;
    ctx.fillStyle=`rgba(0,0,0,${0.22*(1-lift)})`;
    ctx.fillRect(x-W/2+sh,fy+sh,W,H);
  }

  // Photo body (aged paper)
  ctx.fillStyle=`rgba(218,202,172,${0.58*opacity})`;
  ctx.fillRect(x-W/2,fy-H/2,W,H);

  // White border (old photo feel)
  ctx.strokeStyle=`rgba(190,172,142,${0.75*opacity})`;
  ctx.lineWidth=1;ctx.strokeRect(x-W/2,fy-H/2,W,H);

  // Inner image area (slightly warmer tone)
  ctx.fillStyle=`rgba(170,150,118,${0.25*opacity})`;
  ctx.fillRect(x-W/2+2,fy-H/2+2,W-4,H-4);

  // Silhouettes (family — three abstract figures)
  ctx.fillStyle=`rgba(50,36,24,${0.48*opacity})`;
  ctx.fillRect(x-9,fy-H/2+4,5,12);   // adult 1
  ctx.fillRect(x-2,fy-H/2+5,4,11);   // adult 2
  ctx.fillRect(x+4,fy-H/2+7,3,9);    // child

  // Label (visible pre-pickup)
  if(lift<0.7){
    const la=(1-lift/0.7)*opacity;
    ctx.fillStyle=`rgba(200,172,120,${0.42*la})`;
    ctx.font='4px "Share Tech Mono",monospace';ctx.textAlign="center";
    ctx.fillText("A-0194",x,fy+H/2+9);
    ctx.font='3.5px "Share Tech Mono",monospace';
    ctx.fillStyle=`rgba(180,155,105,${0.25*la})`;
    ctx.fillText("FAMILY PHOTOGRAPH",x,fy+H/2+15);
  }
}

function renderGame(ctx:CanvasRenderingContext2D,mCtx:CanvasRenderingContext2D|null,s:GameRenderState,scale:number,ox:number,oy:number){
  const{px,py,cams,rain,fog,alert,detected,won,t,glitch,carrying,photoX,photoY,photoLiftAnim}=s;
  const blink=Math.sin(t*4.2)>0;

  ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);

  // ── floor + grid ─────────────────────────────────────────────────────────────
  ctx.fillStyle="#080808";ctx.fillRect(0,0,LW,LH);
  ctx.strokeStyle="rgba(255,255,255,0.015)";ctx.lineWidth=1;
  for(let y=0;y<LH;y+=25){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(LW,y);ctx.stroke();}
  for(let x=0;x<LW;x+=25){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,LH);ctx.stroke();}
  ctx.strokeStyle="rgba(255,59,48,0.018)";
  for(let y=0;y<LH;y+=100){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(LW,y);ctx.stroke();}
  for(let x=0;x<LW;x+=100){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,LH);ctx.stroke();}

  // Rain reflections on floor
  ctx.strokeStyle="rgba(80,110,150,0.04)";ctx.lineWidth=1;
  for(let i=0;i<18;i++){const rx=(i*57+t*18)%LW,ry=(i*79+t*7)%LH;ctx.beginPath();ctx.moveTo(rx,ry);ctx.lineTo(rx+7+Math.sin(t+i)*4,ry);ctx.stroke();}

  // Technical edge labels
  ctx.fillStyle="rgba(255,255,255,0.07)";ctx.font='5.5px "Share Tech Mono",monospace';
  ctx.textAlign="left";ctx.fillText("SECTOR-B2 // ARCHIVE LEVEL 4",22,14);
  ctx.textAlign="right";ctx.fillText("CAM-NETWORK ACTIVE // GRID 80×50",LW-22,14);
  ctx.textAlign="left";ctx.fillText("MEMORY SUPPRESSION ACTIVE",22,LH-5);
  ctx.textAlign="right";ctx.fillText(`T:${t.toFixed(1)}s`,LW-22,LH-5);

  // Cables
  ctx.strokeStyle="rgba(55,55,55,0.55)";ctx.lineWidth=1;
  CABLES.forEach(c=>{ctx.beginPath();ctx.moveTo(c.fx,c.fy);ctx.quadraticCurveTo(c.cx,c.cy,c.tx,c.ty);ctx.stroke();});

  // Obstacles
  OBS.forEach(o=>{
    ctx.fillStyle="rgba(0,0,0,0.55)";ctx.fillRect(o.x+2,o.y+2,o.w,o.h);
    ctx.fillStyle=o.t==="wall"?"#0f0f0f":o.t==="crate"?"#111111":o.t==="desk"?"#131313":"#151515";ctx.fillRect(o.x,o.y,o.w,o.h);
    ctx.strokeStyle=o.t==="wall"?"rgba(255,255,255,0.04)":"rgba(255,255,255,0.07)";ctx.lineWidth=0.5;ctx.strokeRect(o.x+.5,o.y+.5,o.w-1,o.h-1);
    if(o.t==="shelf"){
      ctx.strokeStyle="rgba(255,255,255,0.03)";
      if(o.w>o.h){for(let fx=o.x+14;fx<o.x+o.w-8;fx+=14){ctx.beginPath();ctx.moveTo(fx,o.y+1);ctx.lineTo(fx,o.y+o.h-1);ctx.stroke();}}
      else{for(let fy=o.y+14;fy<o.y+o.h-8;fy+=14){ctx.beginPath();ctx.moveTo(o.x+1,fy);ctx.lineTo(o.x+o.w-1,fy);ctx.stroke();}}
      if(o.lb&&o.w>o.h){ctx.fillStyle="rgba(255,255,255,0.13)";ctx.font='4.5px "Share Tech Mono",monospace';ctx.textAlign="left";ctx.fillText(o.lb,o.x+3,o.y+o.h-2);}
    }
    if(o.t==="crate"){ctx.strokeStyle="rgba(255,255,255,0.03)";ctx.lineWidth=0.5;ctx.beginPath();ctx.moveTo(o.x,o.y);ctx.lineTo(o.x+o.w,o.y+o.h);ctx.stroke();ctx.beginPath();ctx.moveTo(o.x+o.w,o.y);ctx.lineTo(o.x,o.y+o.h);ctx.stroke();}
  });

  // ── PHOTOGRAPH (pre-pickup, at floor near center) ─────────────────────────
  if(!carrying){ drawPhotograph(ctx,PHOTO_ORIG_X,PHOTO_ORIG_Y,t,photoLiftAnim,1.0); }

  // ── SAFEHOUSE (archive locker) ────────────────────────────────────────────
  const sp=0.5+0.5*Math.sin(t*1.8);
  const WL=34,HL=46,lx=SX-WL/2,ly=SY-8;
  // Ambient glow
  for(let i=3;i>0;i--){const gr=ctx.createRadialGradient(SX,ly+HL/2,0,SX,ly+HL/2,46+i*14);gr.addColorStop(0,`rgba(0,200,80,${(.07+sp*.04)/i})`);gr.addColorStop(1,"rgba(0,200,80,0)");ctx.beginPath();ctx.arc(SX,ly+HL/2,46+i*14,0,Math.PI*2);ctx.fillStyle=gr;ctx.fill();}
  // Locker body
  ctx.fillStyle="rgba(6,22,10,0.92)";ctx.fillRect(lx,ly,WL,HL);
  ctx.strokeStyle=`rgba(0,200,80,${.52+sp*.48})`;ctx.lineWidth=1.2;ctx.strokeRect(lx,ly,WL,HL);
  // Door inset
  ctx.strokeStyle=`rgba(0,200,80,0.22)`;ctx.lineWidth=0.5;ctx.strokeRect(lx+3,ly+5,WL-6,HL-10);
  // Door seam
  ctx.strokeStyle="rgba(0,200,80,0.12)";ctx.lineWidth=0.5;ctx.beginPath();ctx.moveTo(SX,ly+5);ctx.lineTo(SX,ly+HL-5);ctx.stroke();
  // Status light + glow
  const slg=ctx.createRadialGradient(lx+WL-8,ly+7,0,lx+WL-8,ly+7,7);slg.addColorStop(0,"rgba(0,200,80,0.45)");slg.addColorStop(1,"rgba(0,200,80,0)");
  ctx.beginPath();ctx.arc(lx+WL-8,ly+7,7,0,Math.PI*2);ctx.fillStyle=slg;ctx.fill();
  ctx.beginPath();ctx.arc(lx+WL-8,ly+7,2,0,Math.PI*2);ctx.fillStyle=`rgba(0,200,80,${.82+sp*.18})`;ctx.fill();
  // Handle
  ctx.fillStyle=`rgba(0,200,80,${.45+sp*.3})`;ctx.fillRect(lx+WL-9,ly+HL/2-3,3,8);
  // Corner brackets
  [[lx,ly,7,0,0,7],[lx+WL,ly,-7,0,0,7],[lx,ly+HL,7,0,0,-7],[lx+WL,ly+HL,-7,0,0,-7]].forEach(([bx,by,ax,ay,cx2,cy2])=>{
    ctx.strokeStyle=`rgba(0,200,80,${.4+sp*.4})`;ctx.lineWidth=0.8;ctx.beginPath();ctx.moveTo(bx+ax,by+ay);ctx.lineTo(bx,by);ctx.lineTo(bx+cx2,by+cy2);ctx.stroke();
  });
  ctx.fillStyle=`rgba(0,200,80,${.7+sp*.3})`;ctx.font='bold 5px "Share Tech Mono",monospace';ctx.textAlign="center";ctx.fillText("SAFEHOUSE",SX,ly+HL+10);
  ctx.font='4px "Share Tech Mono",monospace';ctx.fillStyle=`rgba(0,200,80,0.38)`;ctx.fillText("SECURE DEPOSIT",SX,ly+HL+17);

  // ── VISION CONES (faint before carrying, active after) ────────────────────
  // Before carrying: cameras scan but ignore the player (observing memories, not people)
  const coneBase = carrying ? 1.0 : 0.38; // much more translucent before pickup
  cams.forEach(cam=>{
    const gr=ctx.createRadialGradient(cam.x,cam.y,0,cam.x,cam.y,cam.range);
    gr.addColorStop(0,`rgba(255,59,48,${(detected?0.40:0.22)*coneBase})`);
    gr.addColorStop(.55,`rgba(255,59,48,${(detected?0.18:0.09)*coneBase})`);
    gr.addColorStop(1,"rgba(255,59,48,0)");
    ctx.beginPath();ctx.moveTo(cam.x,cam.y);ctx.arc(cam.x,cam.y,cam.range,cam.a-cam.fov/2,cam.a+cam.fov/2);ctx.closePath();ctx.fillStyle=gr;ctx.fill();
    ctx.beginPath();ctx.moveTo(cam.x,cam.y);ctx.lineTo(cam.x+Math.cos(cam.a-cam.fov/2)*cam.range,cam.y+Math.sin(cam.a-cam.fov/2)*cam.range);
    ctx.moveTo(cam.x,cam.y);ctx.lineTo(cam.x+Math.cos(cam.a+cam.fov/2)*cam.range,cam.y+Math.sin(cam.a+cam.fov/2)*cam.range);
    ctx.strokeStyle=`rgba(255,59,48,${(detected?0.50:0.28)*coneBase})`;ctx.lineWidth=.8;ctx.stroke();
  });

  // ── CAMERAS ───────────────────────────────────────────────────────────────
  cams.forEach(cam=>{
    ctx.fillStyle="#191919";ctx.strokeStyle="#2d2d2d";ctx.lineWidth=.8;
    ctx.fillRect(cam.x-5,cam.y-5,10,10);ctx.strokeRect(cam.x-4.5,cam.y-4.5,9,9);
    ctx.strokeStyle="rgba(255,59,48,0.5)";ctx.lineWidth=.8;
    ctx.beginPath();ctx.moveTo(cam.x,cam.y);ctx.lineTo(cam.x+Math.cos(cam.a)*9,cam.y+Math.sin(cam.a)*9);ctx.stroke();
    ctx.beginPath();ctx.arc(cam.x+3.5,cam.y-3.5,1.5,0,Math.PI*2);ctx.fillStyle=blink?"#FF3B30":"rgba(255,59,48,0.22)";ctx.fill();
    if(blink){const lg=ctx.createRadialGradient(cam.x+3.5,cam.y-3.5,0,cam.x+3.5,cam.y-3.5,8);lg.addColorStop(0,"rgba(255,59,48,0.4)");lg.addColorStop(1,"rgba(255,59,48,0)");ctx.beginPath();ctx.arc(cam.x+3.5,cam.y-3.5,8,0,Math.PI*2);ctx.fillStyle=lg;ctx.fill();}
  });

  // ── PHOTOGRAPH when carried (follows player) ──────────────────────────────
  if(carrying){
    const offX=14, offY=10;
    drawPhotograph(ctx,photoX+offX,photoY+offY,t,1.0,0.9);
  }

  // ── RAIN ──────────────────────────────────────────────────────────────────
  ctx.lineWidth=.6;rain.forEach(r=>{ctx.strokeStyle=`rgba(155,195,240,${r.o})`;ctx.beginPath();ctx.moveTo(r.x,r.y);ctx.lineTo(r.x+r.s*.14,r.y+r.l);ctx.stroke();});

  // ── FOG ───────────────────────────────────────────────────────────────────
  fog.forEach(f=>{const fg=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,f.r);fg.addColorStop(0,`rgba(195,208,220,${f.op})`);fg.addColorStop(1,"rgba(195,208,220,0)");ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fillStyle=fg;ctx.fill();});

  // ── PLAYER ────────────────────────────────────────────────────────────────
  const pc=detected?"255,59,48":"255,255,255";
  const pp=(t*1.5)%1;
  ctx.beginPath();ctx.arc(px,py,PR+pp*20,0,Math.PI*2);ctx.strokeStyle=`rgba(${pc},${.22*(1-pp)})`;ctx.lineWidth=1;ctx.stroke();
  const og=ctx.createRadialGradient(px,py,0,px,py,PR*4.5);og.addColorStop(0,`rgba(${pc},0.22)`);og.addColorStop(1,`rgba(${pc},0)`);ctx.beginPath();ctx.arc(px,py,PR*4.5,0,Math.PI*2);ctx.fillStyle=og;ctx.fill();
  const ig=ctx.createRadialGradient(px,py,0,px,py,PR*1.8);ig.addColorStop(0,`rgba(${pc},0.88)`);ig.addColorStop(1,`rgba(${pc},0)`);ctx.beginPath();ctx.arc(px,py,PR*1.8,0,Math.PI*2);ctx.fillStyle=ig;ctx.fill();
  ctx.beginPath();ctx.arc(px,py,PR,0,Math.PI*2);ctx.fillStyle=detected?"#FF3B30":"#ffffff";ctx.fill();

  // ── VIGNETTE ──────────────────────────────────────────────────────────────
  const vg=ctx.createRadialGradient(LW/2,LH/2,LH*.28,LW/2,LH/2,LH*.72);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,0.55)");ctx.fillStyle=vg;ctx.fillRect(0,0,LW,LH);

  // Subtle red tint when carrying (tension increase)
  if(carrying&&!detected){const tint=Math.min(0.04,(alert-35)/600);ctx.fillStyle=`rgba(60,0,0,${tint})`;ctx.fillRect(0,0,LW,LH);}

  // Detection flash
  if(detected&&alert>70){const fa=(Math.sin(t*8)+1)*.5*(alert-70)/30*.09;ctx.fillStyle=`rgba(255,0,0,${fa})`;ctx.fillRect(0,0,LW,LH);}

  // Win glow
  if(won){ctx.fillStyle="rgba(0,200,80,0.07)";ctx.fillRect(0,0,LW,LH);}

  // Glitch
  if(glitch){ctx.fillStyle=`rgba(255,59,48,${.08+Math.random()*.10})`;ctx.fillRect(0,Math.random()*LH,LW,1+Math.floor(Math.random()*4));ctx.fillStyle=`rgba(0,220,255,${.04+Math.random()*.05})`;ctx.fillRect(0,Math.random()*LH,LW,1+Math.floor(Math.random()*2));}

  ctx.restore();

  // ── MINIMAP ───────────────────────────────────────────────────────────────
  if(mCtx){
    const mw=mCtx.canvas.width,mh=mCtx.canvas.height,sx=mw/LW,sy=mh/LH;
    mCtx.clearRect(0,0,mw,mh);mCtx.fillStyle="rgba(5,5,5,0.97)";mCtx.fillRect(0,0,mw,mh);
    mCtx.strokeStyle="rgba(255,59,48,0.07)";mCtx.lineWidth=0.5;
    for(let i=1;i<4;i++){mCtx.beginPath();mCtx.moveTo(mw/4*i,0);mCtx.lineTo(mw/4*i,mh);mCtx.stroke();}
    for(let i=1;i<3;i++){mCtx.beginPath();mCtx.moveTo(0,mh/3*i);mCtx.lineTo(mw,mh/3*i);mCtx.stroke();}
    OBS.forEach(o=>{mCtx.fillStyle=o.t==="wall"?"#1c1c1c":"#131313";mCtx.fillRect(o.x*sx,o.y*sy,Math.max(1,o.w*sx),Math.max(1,o.h*sy));});
    // Photograph dot (amber, only if not yet carrying)
    if(!carrying){const ms2=0.5+0.5*Math.sin(t*2);mCtx.beginPath();mCtx.arc(PHOTO_ORIG_X*sx,PHOTO_ORIG_Y*sy,3,0,Math.PI*2);mCtx.fillStyle=`rgba(235,195,120,${0.5+ms2*0.3})`;mCtx.fill();}
    // Safehouse
    const ms=0.5+0.5*Math.sin(t*1.8);mCtx.beginPath();mCtx.arc(SX*sx,SY*sy,SR*sx+ms*2,0,Math.PI*2);mCtx.fillStyle=`rgba(0,200,80,${.25+ms*.2})`;mCtx.fill();
    // Cones
    cams.forEach(cam_=>{mCtx.beginPath();mCtx.moveTo(cam_.x*sx,cam_.y*sy);mCtx.arc(cam_.x*sx,cam_.y*sy,cam_.range*sx*.45,cam_.a-cam_.fov/2,cam_.a+cam_.fov/2);mCtx.closePath();mCtx.fillStyle=`rgba(255,59,48,${carrying?0.2:0.1})`;mCtx.fill();mCtx.beginPath();mCtx.arc(cam_.x*sx,cam_.y*sy,1.8,0,Math.PI*2);mCtx.fillStyle=blink?"#FF3B30":"rgba(255,59,48,0.5)";mCtx.fill();});
    // Player
    mCtx.beginPath();mCtx.arc(px*sx,py*sy,3,0,Math.PI*2);mCtx.fillStyle=detected?"#FF3B30":"#ffffff";mCtx.fill();
    // Border
    mCtx.strokeStyle="rgba(255,59,48,0.22)";mCtx.lineWidth=1;mCtx.strokeRect(.5,.5,mw-1,mh-1);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// MEMORY DOSSIER SCREEN
// ═══════════════════════════════════════════════════════════════════════════════

function DossierScreen({ onStart, onBack }:{ onStart:()=>void; onBack:()=>void }) {
  const clock=useClock();
  const [scanY,setScanY]=useState(0);
  const [btnHover,setBtnHover]=useState(false);
  useEffect(()=>{ const id=setInterval(()=>setScanY(y=>(y+0.32)%103),16); return()=>clearInterval(id); },[]);

  const infoRows=[
    {label:"Memory ID",              value:"A-0194",               mono:true},
    {label:"Memory Type",            value:"Family Photograph"},
    {label:"Classification",         value:"Personal Memory"},
    {label:"Status",                 value:"MARKED FOR DELETION",  red:true,stamp:true},
    {label:"Threat Level",           value:"HIGH",                 warn:true},
    {label:"Emotional Significance", value:"96%"},
    {label:"Archive Integrity",      value:"UNKNOWN",              dim:true},
    {label:"Recovery Priority",      value:"IMMEDIATE",            bright:true},
  ];

  const faces=[{x:"19%",y:"27%",id:"FACIAL-01"},{x:"57%",y:"24%",id:"FACIAL-02"},{x:"36%",y:"54%",id:"FACIAL-03"}];

  return (
    <div className="relative w-full h-screen overflow-hidden" style={{background:"#090909",fontFamily:"'Barlow',sans-serif"}}>
      <div className="absolute inset-0" style={{backgroundImage:`url(${dossierBg})`,backgroundSize:"cover",backgroundPosition:"center 22%",zIndex:0}} />
      <div className="absolute inset-0" style={{background:"rgba(4,2,2,0.50)",zIndex:1}} />
      <div className="absolute inset-0" style={{background:"radial-gradient(ellipse at 48% 42%,transparent 12%,rgba(0,0,0,0.48) 62%,rgba(0,0,0,0.88) 100%)",zIndex:2}} />
      <div className="absolute bottom-0 left-0 right-0" style={{height:"38%",background:"linear-gradient(to top,rgba(4,2,2,0.92),transparent)",zIndex:2}} />
      <div className="absolute top-0 left-0 right-0" style={{height:"18%",background:"linear-gradient(to bottom,rgba(4,2,2,0.7),transparent)",zIndex:2}} />
      <ScanLines /><NoiseOverlay /><GridOverlay />
      <div className="scan-bar absolute left-0 right-0 pointer-events-none" style={{height:"1px",background:"linear-gradient(to right,transparent,rgba(255,59,48,0.25),transparent)",zIndex:25}} />
      <div className="relative h-full flex flex-col" style={{zIndex:20,padding:"clamp(1.1rem,2vw,1.7rem)"}}>
        {/* Header */}
        <div className="flex items-start justify-between pb-3 mb-3 flex-shrink-0" style={{borderTop:"1px solid rgba(255,255,255,0.1)"}}>
          <div className="pt-1">
            <div className="flex items-center gap-2.5 mb-1.5"><div className="w-1.5 h-1.5 bg-[#FF3B30]" style={{animation:"blink 2s ease-in-out infinite"}} /><span style={{...MONO,fontSize:"7.5px",letterSpacing:"0.38em",color:"rgba(255,59,48,0.52)",textTransform:"uppercase"}}>Classified // Ministry of Memory Control</span></div>
            <h1 style={{...COND,fontSize:"clamp(1.9rem,4vw,3rem)",fontWeight:900,letterSpacing:"0.06em",textTransform:"uppercase",color:"#ffffff",lineHeight:1}}>Memory Dossier</h1>
          </div>
          <div className="pt-1 text-right">
            <div style={{...MONO,fontSize:"7.5px",letterSpacing:"0.28em",color:"rgba(255,255,255,0.18)",textTransform:"uppercase",marginBottom:4}}>Recovery Mission 01</div>
            <div style={{...MONO,fontSize:"12px",letterSpacing:"0.2em",color:"rgba(255,255,255,0.38)",textTransform:"uppercase"}}>A-0194</div>
            <div style={{...MONO,fontSize:"7px",letterSpacing:"0.2em",color:"rgba(255,59,48,0.38)",marginTop:6}}>{clock} // HTM-2047</div>
            <button onClick={onBack} className="hover:text-white/38 transition-colors" style={{...MONO,fontSize:"7.5px",letterSpacing:"0.25em",color:"rgba(255,255,255,0.14)",textTransform:"uppercase",outline:"none",cursor:"pointer",marginTop:8,display:"block",marginLeft:"auto"}}>◀ Return</button>
          </div>
        </div>
        {/* Main */}
        <div className="flex gap-6 min-h-0 mb-3" style={{flex:"1 1 0"}}>
          {/* Center: photo frame */}
          <div className="flex flex-col" style={{flex:"0 0 38%",minWidth:0}}>
            <div className="flex items-center gap-2 mb-2 flex-shrink-0"><div className="h-px bg-[rgba(255,59,48,0.2)]" style={{width:14}} /><span style={{...MONO,fontSize:"7.5px",letterSpacing:"0.3em",color:"rgba(255,255,255,0.2)",textTransform:"uppercase",whiteSpace:"nowrap"}}>Evidence // Memory Fragment 01</span><div className="h-px flex-1 bg-[rgba(255,59,48,0.1)]" /></div>
            <div className="relative flex-1" style={{minHeight:0}}>
              <div className="absolute" style={{top:0,left:0,zIndex:5}}><div className="flex items-center gap-1 mb-0.5"><div className="w-1 h-1 bg-[#FF3B30]" style={{animation:"blink 1.4s ease-in-out infinite"}} /><span style={{...MONO,fontSize:"6px",letterSpacing:"0.2em",color:"rgba(255,59,48,0.65)",textTransform:"uppercase"}}>Facial Recognition</span></div><span style={{...MONO,fontSize:"7px",letterSpacing:"0.2em",color:"#FF3B30",textTransform:"uppercase",fontWeight:"bold"}}>FAILED</span></div>
              <div className="absolute text-right" style={{top:0,right:0,zIndex:5}}><div className="flex items-center justify-end gap-1 mb-0.5"><span style={{...MONO,fontSize:"6px",letterSpacing:"0.2em",color:"rgba(255,165,50,0.65)",textTransform:"uppercase"}}>Archive Damage</span><div className="w-1 h-1 bg-[#FFA032]" style={{animation:"blink 2.4s ease-in-out infinite 0.6s"}} /></div><span style={{...MONO,fontSize:"7px",letterSpacing:"0.2em",color:"#FFA032",textTransform:"uppercase"}}>DETECTED</span></div>
              <div className="absolute overflow-hidden" style={{top:"1.8rem",left:0,right:0,bottom:"1.8rem",border:"1px solid rgba(255,255,255,0.13)"}}>
                {[{top:-1,left:-1,borderTopWidth:2,borderBottomWidth:0,borderLeftWidth:2,borderRightWidth:0},{top:-1,right:-1,borderTopWidth:2,borderBottomWidth:0,borderLeftWidth:0,borderRightWidth:2},{bottom:-1,left:-1,borderTopWidth:0,borderBottomWidth:2,borderLeftWidth:2,borderRightWidth:0},{bottom:-1,right:-1,borderTopWidth:0,borderBottomWidth:2,borderLeftWidth:0,borderRightWidth:2}].map((cr,i)=>(<div key={i} style={{position:"absolute",width:14,height:14,borderColor:"rgba(255,59,48,0.6)",borderStyle:"solid",...cr}} />))}
                <div style={{position:"absolute",left:0,right:0,top:`${scanY}%`,height:1,background:"linear-gradient(to right,transparent,rgba(255,255,255,0.2),transparent)",zIndex:3,pointerEvents:"none"}} />
                {faces.map(({x,y,id})=>(<div key={id} style={{position:"absolute",left:x,top:y,transform:"translate(-50%,-50%)",zIndex:4}}><div style={{position:"relative",width:16,height:16,border:"1px solid rgba(255,59,48,0.52)"}}><div style={{position:"absolute",top:"50%",left:-5,right:-5,height:1,background:"rgba(255,59,48,0.45)"}} /><div style={{position:"absolute",left:"50%",top:-5,bottom:-5,width:1,background:"rgba(255,59,48,0.45)"}} /></div><div style={{position:"absolute",left:"110%",top:0}}><span style={{...MONO,fontSize:"4.5px",letterSpacing:"0.1em",color:"rgba(255,59,48,0.4)",textTransform:"uppercase",whiteSpace:"nowrap"}}>{id}</span></div></div>))}
                <div style={{position:"absolute",inset:0,backgroundImage:"linear-gradient(rgba(255,255,255,0.012) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.012) 1px,transparent 1px)",backgroundSize:"28px 28px",pointerEvents:"none"}} />
              </div>
              <div className="absolute" style={{bottom:0,left:0,zIndex:5}}><div style={{...MONO,fontSize:"6.5px",letterSpacing:"0.15em",color:"rgba(255,255,255,0.38)",textTransform:"uppercase"}}>Recovery Confidence</div><div style={{...COND,fontSize:"1rem",fontWeight:700,color:"rgba(255,255,255,0.72)",letterSpacing:"0.08em"}}>91%</div></div>
              <div className="absolute text-right" style={{bottom:0,right:0,zIndex:5}}><div style={{...MONO,fontSize:"6.5px",letterSpacing:"0.15em",color:"rgba(255,255,255,0.3)",textTransform:"uppercase"}}>Last Seen</div><div style={{...MONO,fontSize:"7.5px",letterSpacing:"0.1em",color:"rgba(255,255,255,0.55)",textTransform:"uppercase"}}>12 Years Ago</div></div>
            </div>
            <div className="flex-shrink-0 flex items-center justify-between mt-8" style={{borderTop:"1px solid rgba(255,255,255,0.06)",paddingTop:7}}>
              <div className="flex items-end gap-0" style={{height:13,opacity:0.2}}>{Array.from({length:30},(_,i)=>({w:[1,1,2,1,3][i%5],g:[2,1,2,3,1][i%5]})).map((b,i)=>(<div key={i} style={{width:b.w,height:i%4===0?13:8,background:"white",marginRight:b.g}} />))}</div>
              <span style={{...MONO,fontSize:"6.5px",letterSpacing:"0.18em",color:"rgba(255,255,255,0.1)",textTransform:"uppercase"}}>HTM-2047-01-A-0194</span>
            </div>
          </div>
          {/* Archive analysis */}
          <div className="flex flex-col flex-1 min-w-0">
            <div className="flex items-center gap-2.5 mb-4 pb-2 flex-shrink-0" style={{borderBottom:"1px solid rgba(255,59,48,0.2)"}}><div style={{width:3,height:14,background:"#FF3B30",flexShrink:0}} /><span style={{...MONO,fontSize:"9.5px",letterSpacing:"0.3em",color:"#FF3B30",textTransform:"uppercase"}}>Archive Analysis</span><div style={{flex:1}} /><span style={{...MONO,fontSize:"7px",letterSpacing:"0.2em",color:"rgba(255,255,255,0.12)",textTransform:"uppercase"}}>REF: MOC-7734-B2</span></div>
            <div className="flex-1 overflow-y-auto" style={{scrollbarWidth:"none"}}>
              {infoRows.map(({label,value,mono,red,stamp,warn,dim,bright})=>(
                <div key={label} className="flex items-center justify-between py-2.5" style={{borderBottom:"1px solid rgba(255,255,255,0.04)"}}>
                  <span style={{...MONO,fontSize:"7.5px",letterSpacing:"0.15em",color:"rgba(255,255,255,0.28)",textTransform:"uppercase"}}>{label}</span>
                  {stamp?(<div style={{display:"inline-flex",alignItems:"center",gap:6,border:"1px solid rgba(255,59,48,0.55)",padding:"2px 8px 2px 6px"}}><div style={{width:4,height:4,borderRadius:"50%",background:"#FF3B30",animation:"blink 1.2s ease-in-out infinite"}} /><span style={{...MONO,fontSize:"7.5px",letterSpacing:"0.16em",color:"#FF3B30",textTransform:"uppercase"}}>{value}</span></div>)
                  :(<span style={{...(mono?MONO:COND),fontSize:mono?"9px":"0.85rem",fontWeight:bright?600:400,letterSpacing:mono?"0.15em":"0.08em",color:red?"#FF3B30":warn?"#FF9800":dim?"rgba(255,255,255,0.25)":bright?"rgba(255,255,255,0.9)":"rgba(255,255,255,0.65)",textTransform:"uppercase"}}>{value}</span>)}
                </div>
              ))}
              <div className="mt-4 space-y-1.5">{["ARCHIVE REF: MOC-2047-A0194-FAM","INDEX DATE: 2035.04.12 // 14:22:07","DELETION SCHEDULED: 2047.07.01"].map(t=>(<div key={t} style={{...MONO,fontSize:"6.5px",letterSpacing:"0.14em",color:"rgba(255,255,255,0.09)",textTransform:"uppercase"}}>{t}</div>))}</div>
              <div className="flex items-center gap-3 my-4"><div className="h-px flex-1 bg-[rgba(255,255,255,0.05)]" /><span style={{...MONO,fontSize:"6px",letterSpacing:"0.2em",color:"rgba(255,255,255,0.08)",textTransform:"uppercase"}}>AUTHORISATION PENDING</span><div className="h-px flex-1 bg-[rgba(255,255,255,0.05)]" /></div>
              <div style={{display:"inline-block",border:"1.5px solid rgba(255,59,48,0.38)",padding:"4px 14px",...COND,fontSize:"1.4rem",fontWeight:900,letterSpacing:"0.32em",color:"rgba(255,59,48,0.38)",textTransform:"uppercase",transform:"rotate(-5deg)",marginTop:8}}>Classified</div>
            </div>
          </div>
        </div>
        {/* System message */}
        <div className="flex-shrink-0 mb-3" style={{borderLeft:"2px solid rgba(255,59,48,0.38)",paddingLeft:12,paddingTop:5,paddingBottom:5}}>
          <div style={{...MONO,fontSize:"7px",letterSpacing:"0.28em",color:"rgba(255,59,48,0.55)",textTransform:"uppercase",marginBottom:4}}>System Message // Priority: Urgent</div>
          <p style={{...MONO,fontSize:"8.5px",letterSpacing:"0.08em",color:"rgba(255,255,255,0.48)",lineHeight:1.75,margin:0}}>This memory has been excluded from the Central Archive. Retrieve it before permanent deletion. Avoid surveillance at all costs.</p>
        </div>
        {/* Bottom */}
        <div className="flex items-end gap-4 flex-shrink-0" style={{borderTop:"1px solid rgba(255,255,255,0.07)",paddingTop:10}}>
          <div style={{minWidth:175}}>
            <div style={{...MONO,fontSize:"7.5px",letterSpacing:"0.28em",color:"rgba(255,255,255,0.18)",textTransform:"uppercase",marginBottom:8}}>Archive Statistics</div>
            <div className="space-y-1.5">{[{label:"Deleted Today",value:"12,481",color:"rgba(255,59,48,0.8)"},{label:"Recovered",value:"38",color:"rgba(255,255,255,0.52)"},{label:"Pending",value:"214",color:"rgba(255,255,255,0.35)"}].map(({label,value,color})=>(<div key={label} className="flex items-center justify-between gap-4"><span style={{...MONO,fontSize:"7px",letterSpacing:"0.15em",color:"rgba(255,255,255,0.2)",textTransform:"uppercase"}}>{label}</span><span style={{...MONO,fontSize:"9px",letterSpacing:"0.15em",color,fontWeight:"bold"}}>{value}</span></div>))}</div>
          </div>
          <div className="flex-1 flex items-center justify-center gap-4">
            <button onClick={onBack} className="hover:border-white/28 hover:text-white/48 transition-all duration-150" style={{...COND,fontSize:"clamp(0.75rem,1.3vw,0.85rem)",fontWeight:600,letterSpacing:"0.2em",textTransform:"uppercase",color:"rgba(255,255,255,0.25)",border:"1px solid rgba(255,255,255,0.1)",padding:"8px 22px",outline:"none",cursor:"pointer",background:"transparent"}}>Return</button>
            <button onClick={onStart} onMouseEnter={()=>setBtnHover(true)} onMouseLeave={()=>setBtnHover(false)} style={{...COND,fontSize:"clamp(0.9rem,1.7vw,1.08rem)",fontWeight:900,letterSpacing:"0.3em",textTransform:"uppercase",color:btnHover?"#ffffff":"#FF3B30",border:"1px solid #FF3B30",padding:"10px 32px",outline:"none",cursor:"pointer",background:btnHover?"#FF3B30":"transparent",position:"relative",transition:"all 0.18s"}}>
              {[{top:-6,left:-6,bt:1,bb:0,bl:1,br:0},{top:-6,right:-6,bt:1,bb:0,bl:0,br:1},{bottom:-6,left:-6,bt:0,bb:1,bl:1,br:0},{bottom:-6,right:-6,bt:0,bb:1,bl:0,br:1}].map((cr,i)=>(<div key={i} style={{position:"absolute",width:10,height:10,...cr,borderColor:"rgba(255,59,48,0.45)",borderStyle:"solid"}} />))}
              Begin Operation
            </button>
          </div>
          <div className="text-right" style={{minWidth:175}}>
            <div style={{...MONO,fontSize:"7.5px",letterSpacing:"0.28em",color:"rgba(255,255,255,0.18)",textTransform:"uppercase",marginBottom:8}}>System Status</div>
            <div className="space-y-1.5">{[{label:"Monitoring",value:"ACTIVE",dot:true,color:"#FF3B30"},{label:"Archive Network",value:"ONLINE",dot:false,color:"#4CAF50"},{label:"Security Clearance",value:"LEVEL VII",dot:false,color:"rgba(255,255,255,0.52)"}].map(({label,value,dot,color})=>(<div key={label} className="flex items-center justify-end gap-2"><span style={{...MONO,fontSize:"7px",letterSpacing:"0.15em",color:"rgba(255,255,255,0.2)",textTransform:"uppercase"}}>{label}</span><span style={{...MONO,fontSize:"8.5px",letterSpacing:"0.15em",color,fontWeight:"bold",textTransform:"uppercase"}}>{value}</span>{dot&&<div style={{width:5,height:5,borderRadius:"50%",background:color,animation:"blink 1.4s ease-in-out infinite"}} />}</div>))}</div>
          </div>
        </div>
      </div>
      <CornerBrackets />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// OPERATION BRIEFING SCREEN
// ═══════════════════════════════════════════════════════════════════════════════

function BriefingScreen({ onStart, onBack }:{ onStart:()=>void; onBack:()=>void }) {
  const clock=useClock();
  const [btnHover,setBtnHover]=useState(false);
  const [glitch,setGlitch]=useState(false);
  const redBar=(w:string)=>(<div style={{height:7,background:"rgba(18,18,18,0.9)",width:w,borderRadius:1,marginBottom:3}} />);

  useEffect(()=>{ const s=()=>setTimeout(()=>{setGlitch(true);setTimeout(()=>{setGlitch(false);s();},80+Math.random()*110);},3000+Math.random()*5000); s(); },[]);

  const threatRows=[
    {label:"Surveillance Network",value:"HIGH",    color:"#FF9800"},
    {label:"Archive Intelligence",value:"ACTIVE",  color:"#FF3B30"},
    {label:"Deletion Risk",       value:"CRITICAL",color:"#FF3B30"},
    {label:"Behaviour Tracking",  value:"ENABLED", color:"#FF9800"},
  ];

  return (
    <div className="relative w-full h-screen overflow-hidden" style={{background:"#090909",fontFamily:"'Barlow',sans-serif"}}>
      <div className="absolute inset-0" style={{backgroundImage:`url(${briefBg1})`,backgroundSize:"cover",backgroundPosition:"center 38%",zIndex:0}} />
      <div className="absolute inset-0" style={{background:"rgba(3,2,2,0.55)",zIndex:1}} />
      <div className="absolute inset-0" style={{background:"radial-gradient(ellipse at 50% 45%,transparent 12%,rgba(0,0,0,0.46) 62%,rgba(0,0,0,0.88) 100%)",zIndex:2}} />
      <div className="absolute bottom-0 left-0 right-0" style={{height:"36%",background:"linear-gradient(to top,rgba(3,2,2,0.92),transparent)",zIndex:2}} />
      <div className="absolute top-0 left-0 right-0" style={{height:"20%",background:"linear-gradient(to bottom,rgba(3,2,2,0.75),transparent)",zIndex:2}} />
      <ScanLines /><NoiseOverlay /><GridOverlay />
      <div className="scan-bar absolute left-0 right-0 pointer-events-none" style={{height:"1px",background:"linear-gradient(to right,transparent,rgba(255,59,48,0.18),transparent)",zIndex:25}} />
      <div className="relative h-full flex flex-col" style={{zIndex:20,padding:"clamp(1.1rem,2vw,1.7rem)"}}>
        {/* Header */}
        <div className="flex items-start justify-between pb-3 mb-3 flex-shrink-0" style={{borderTop:"1px solid rgba(255,255,255,0.1)"}}>
          <div className="pt-1"><div className="flex items-center gap-2.5 mb-1.5"><div className="w-1.5 h-1.5 bg-[#FF3B30]" style={{animation:"blink 2s ease-in-out infinite"}} /><span style={{...MONO,fontSize:"7.5px",letterSpacing:"0.38em",color:"rgba(255,59,48,0.52)",textTransform:"uppercase"}}>Classified // Recovery Protocol</span></div><h1 style={{...COND,fontSize:"clamp(1.9rem,4vw,3rem)",fontWeight:900,letterSpacing:"0.06em",textTransform:"uppercase",color:"#ffffff",lineHeight:1,textShadow:glitch?"2px 0 rgba(255,59,48,0.55),-2px 0 rgba(0,215,255,0.28)":"none",transition:"text-shadow 0.05s"}}>Operation Briefing</h1></div>
          <div className="pt-1 text-right"><div style={{...MONO,fontSize:"7.5px",letterSpacing:"0.28em",color:"rgba(255,255,255,0.16)",textTransform:"uppercase",marginBottom:4}}>Recovery Protocol // Mission 01</div><div style={{...MONO,fontSize:"11px",letterSpacing:"0.2em",color:"rgba(255,255,255,0.33)",textTransform:"uppercase"}}>Level V Clearance</div><div style={{...MONO,fontSize:"7px",letterSpacing:"0.2em",color:"rgba(255,59,48,0.36)",marginTop:6}}>{clock} // HTM-2047-01</div><button onClick={onBack} className="hover:text-white/38 transition-colors" style={{...MONO,fontSize:"7.5px",letterSpacing:"0.25em",color:"rgba(255,255,255,0.13)",textTransform:"uppercase",outline:"none",cursor:"pointer",marginTop:8,display:"block",marginLeft:"auto"}}>Return</button></div>
        </div>
        {/* Main 2-column */}
        <div className="flex gap-6 min-h-0 mb-3" style={{flex:"1 1 0"}}>
          {/* Center: classified document */}
          <div className="flex-1 relative overflow-hidden" style={{border:"1px solid rgba(255,255,255,0.07)",background:"linear-gradient(160deg,rgba(255,255,255,0.022) 0%,rgba(255,255,255,0.012) 60%,rgba(255,255,255,0.018) 100%)"}}>
            <div className="absolute inset-0 pointer-events-none" style={{backgroundImage:"repeating-linear-gradient(0deg,rgba(255,255,255,0.005) 0px,transparent 1px,transparent 19px,rgba(255,255,255,0.005) 19px)",backgroundSize:"100% 19px",zIndex:1}} />
            <div className="absolute pointer-events-none" style={{bottom:"18%",right:"7%",width:88,height:68,background:"radial-gradient(ellipse,rgba(120,78,28,0.065) 0%,rgba(100,62,18,0.03) 45%,transparent 72%)",borderRadius:"50% 58% 46% 52%",zIndex:1}} />
            <div className="absolute bottom-0 right-0 pointer-events-none" style={{width:22,height:22,background:"linear-gradient(135deg,transparent 50%,rgba(0,0,0,0.28) 50%)",zIndex:1}} />
            <div className="absolute pointer-events-none" style={{top:"8%",left:0,width:14,background:"rgba(255,59,48,0.5)",color:"white",...MONO,fontSize:"5.5px",letterSpacing:"0.14em",textTransform:"uppercase",writingMode:"vertical-rl",textOrientation:"mixed",padding:"6px 3px",zIndex:3}}>EVIDENCE</div>
            <div className="absolute pointer-events-none" style={{top:"11%",right:"5%",border:"2.5px solid rgba(255,59,48,0.4)",padding:"4px 12px",transform:"rotate(-11deg)",color:"rgba(255,59,48,0.4)",...COND,fontSize:"1.25rem",fontWeight:900,letterSpacing:"0.25em",textTransform:"uppercase",zIndex:3}}>Classified</div>
            <div className="absolute pointer-events-none" style={{bottom:"30%",right:"6%",border:"2px solid rgba(255,59,48,0.28)",padding:"3px 10px",transform:"rotate(7deg)",color:"rgba(255,59,48,0.28)",...COND,fontSize:"0.85rem",fontWeight:900,letterSpacing:"0.2em",textTransform:"uppercase",zIndex:3}}>Approved</div>
            <div className="absolute pointer-events-none" style={{top:"48%",left:"5%",border:"1.5px solid rgba(255,59,48,0.2)",padding:"2px 7px",transform:"rotate(-4deg)",color:"rgba(255,59,48,0.2)",...MONO,fontSize:"6.5px",fontWeight:700,letterSpacing:"0.2em",textTransform:"uppercase",zIndex:3}}>EYES ONLY</div>
            <div className="absolute pointer-events-none" style={{top:"33%",left:"16px",transform:"rotate(-2deg)",color:"rgba(210,172,100,0.28)",fontFamily:"'Barlow',sans-serif",fontSize:"7px",fontStyle:"italic",fontWeight:300,zIndex:3}}>verify sector access →</div>
            <div className="absolute pointer-events-none" style={{top:"62%",right:"16px",transform:"rotate(3deg)",color:"rgba(210,172,100,0.25)",fontFamily:"'Barlow',sans-serif",fontSize:"7px",fontStyle:"italic",fontWeight:300,zIndex:3}}>← check exit route</div>
            <div className="absolute pointer-events-none" style={{bottom:"36%",left:"16px",transform:"rotate(-4deg)",color:"rgba(210,172,100,0.22)",fontFamily:"'Barlow',sans-serif",fontSize:"7px",fontStyle:"italic",fontWeight:300,zIndex:3}}>don't get caught</div>
            <div className="h-full overflow-y-auto" style={{scrollbarWidth:"none",padding:"clamp(0.9rem,1.5vw,1.2rem) clamp(1rem,2vw,1.5rem)",paddingLeft:22,position:"relative",zIndex:2}}>
              <div className="mb-3 pb-2" style={{borderBottom:"1px solid rgba(255,255,255,0.06)"}}><div style={{...MONO,fontSize:"6px",letterSpacing:"0.28em",color:"rgba(255,255,255,0.22)",textTransform:"uppercase",marginBottom:3}}>Ministry of Memory Control // Archive Operations Division</div><div style={{...COND,fontSize:"clamp(0.85rem,1.7vw,1.05rem)",fontWeight:900,color:"rgba(255,255,255,0.52)",letterSpacing:"0.06em",textTransform:"uppercase"}}>Operational Recovery Order</div><div className="flex items-center gap-4 mt-1.5 flex-wrap">{["DOC: MOC-2047-REC-01","DATE: 2047.06.28","CLASS: LEVEL V","COPY: 1 OF 1"].map(t=>(<div key={t} style={{...MONO,fontSize:"5.5px",color:"rgba(255,255,255,0.16)",letterSpacing:"0.12em"}}>{t}</div>))}</div></div>
              <div className="mb-3"><div style={{...MONO,fontSize:"6.5px",letterSpacing:"0.22em",color:"rgba(255,59,48,0.5)",textTransform:"uppercase",marginBottom:5}}>01 — Mission Description</div><p style={{...MONO,fontSize:"7px",lineHeight:1.85,color:"rgba(255,255,255,0.35)",letterSpacing:"0.04em",margin:0}}>The bearer of this document is authorized to conduct Recovery Operation REC-01 within Archive Sector 07-B. The target memory fragment, designated A-0194, contains personal documentation scheduled for permanent deletion under Directive 2047-09.</p><div className="mt-2 space-y-1">{redBar("88%")}{redBar("72%")}</div><p style={{...MONO,fontSize:"7px",lineHeight:1.85,color:"rgba(255,255,255,0.32)",letterSpacing:"0.04em",margin:"6px 0 0"}}>All recovered materials must be delivered to the designated Safehouse facility before the operational window expires. No copies are to be made.</p></div>
              <div className="mb-3"><div style={{...MONO,fontSize:"6.5px",letterSpacing:"0.22em",color:"rgba(255,59,48,0.5)",textTransform:"uppercase",marginBottom:5}}>02 — Risk Assessment</div><div style={{border:"1px solid rgba(255,255,255,0.05)",padding:"5px 8px"}}><div className="flex items-center gap-4 pb-1 mb-1" style={{borderBottom:"1px solid rgba(255,255,255,0.04)"}}>{["Factor","Level","Authority"].map(h=>(<span key={h} style={{...MONO,fontSize:"6px",color:"rgba(255,255,255,0.22)",letterSpacing:"0.15em",textTransform:"uppercase",flex:h==="Factor"?1:undefined,minWidth:h==="Factor"?undefined:60}}>{h}</span>))}</div>{[{f:"Surveillance Network",l:"HIGH",a:"Active",c:"#FF9800"},{f:"Archive Intelligence",l:"CRITICAL",a:"Monitoring",c:"#FF3B30"},{f:"Deletion Risk",l:"CRITICAL",a:"Imminent",c:"#FF3B30"},{f:"Behaviour Tracking",l:"ENABLED",a:"[REDACTED]",c:"#FF9800"}].map(({f,l,a,c},i)=>(<div key={i} className="flex items-center gap-4 py-1" style={{borderBottom:i<3?"1px solid rgba(255,255,255,0.03)":"none"}}><span style={{...MONO,fontSize:"6.5px",color:"rgba(255,255,255,0.28)",letterSpacing:"0.08em",flex:1}}>{f}</span><span style={{...MONO,fontSize:"6.5px",color:c,fontWeight:"bold",letterSpacing:"0.1em",minWidth:60}}>{l}</span><span style={{...MONO,fontSize:"6.5px",color:"rgba(255,255,255,0.18)",letterSpacing:"0.06em",minWidth:60}}>{a}</span></div>))}</div></div>
              <div className="mb-3"><div style={{...MONO,fontSize:"6.5px",letterSpacing:"0.22em",color:"rgba(255,59,48,0.5)",textTransform:"uppercase",marginBottom:5}}>03 — Recovery Authorization</div><p style={{...MONO,fontSize:"7px",lineHeight:1.85,color:"rgba(255,255,255,0.28)",letterSpacing:"0.04em",margin:0}}>Authorized under Archive Directive 2047-09 and Emergency Protocol Section 4(b). Any unauthorized disclosure of this document constitutes a violation of the Memory Control Act 2039.</p><div className="mt-2 space-y-1">{redBar("94%")}{redBar("80%")}{redBar("88%")}</div></div>
              <div className="flex items-start gap-8 mt-3">{[{label:"Authorized By",redacted:true},{label:"Counter-Signed",redacted:true},{label:"Archive Director",redacted:false}].map(({label,redacted})=>(<div key={label}><div style={{...MONO,fontSize:"5.5px",color:"rgba(255,255,255,0.18)",letterSpacing:"0.15em",textTransform:"uppercase",marginBottom:5}}>{label}</div>{redacted?<div style={{height:7,background:"rgba(18,18,18,0.9)",width:80,borderRadius:1}} />:<div style={{width:80,borderBottom:"1px solid rgba(255,255,255,0.14)",marginTop:8}} />}</div>))}</div>
              <div className="mt-4"><div className="flex items-end gap-0 opacity-15" style={{height:13}}>{Array.from({length:40},(_,i)=>({w:[1,1,2,1,3][i%5],g:[2,1,2,3,1][i%5]})).map((b,i)=>(<div key={i} style={{width:b.w,height:i%4===0?13:8,background:"white",marginRight:b.g}} />))}</div><div className="flex items-center justify-between mt-1.5"><span style={{...MONO,fontSize:"5.5px",color:"rgba(255,255,255,0.1)",letterSpacing:"0.12em",textTransform:"uppercase"}}>MOC-2047-REC-01-A0194 // ARCHIVE OPERATIONS DIVISION</span><span style={{...MONO,fontSize:"5.5px",color:"rgba(255,255,255,0.08)",letterSpacing:"0.1em"}}>PAGE 1 OF 1</span></div></div>
            </div>
          </div>
          {/* Right: objective + threats */}
          <div className="flex flex-col" style={{flex:"0 0 22%",minWidth:0}}>
            <div className="flex items-center gap-2 mb-3 pb-1.5" style={{borderBottom:"1px solid rgba(255,59,48,0.18)"}}><div style={{width:3,height:12,background:"#FF3B30",flexShrink:0}} /><span style={{...MONO,fontSize:"8.5px",letterSpacing:"0.28em",color:"#FF3B30",textTransform:"uppercase"}}>Mission Objective</span></div>
            <div className="space-y-4 mb-4">{["Recover the classified memory from the archive.","Avoid all active surveillance cameras.","Deliver the memory safely to the Safehouse.","Do not let the archive system detect your route."].map((text,idx)=>(<div key={idx} className="flex gap-2.5"><span style={{...MONO,fontSize:"7.5px",color:"rgba(255,59,48,0.42)",flexShrink:0,marginTop:2}}>{String(idx+1).padStart(2,"0")}</span><span style={{...MONO,fontSize:"8px",lineHeight:1.7,color:"rgba(255,255,255,0.42)",letterSpacing:"0.05em"}}>{text}</span></div>))}</div>
            <div className="h-px mb-4" style={{background:"rgba(255,255,255,0.06)"}} />
            <div className="flex items-center gap-2 mb-3 pb-1.5" style={{borderBottom:"1px solid rgba(255,59,48,0.18)"}}><div style={{width:3,height:12,background:"#FF3B30",flexShrink:0}} /><span style={{...MONO,fontSize:"8.5px",letterSpacing:"0.28em",color:"#FF3B30",textTransform:"uppercase"}}>Threat Assessment</span></div>
            <div>{threatRows.map(({label,value,color})=>(<div key={label} className="py-2.5" style={{borderBottom:"1px solid rgba(255,255,255,0.04)"}}><div style={{...MONO,fontSize:"6.5px",letterSpacing:"0.15em",color:"rgba(255,255,255,0.22)",textTransform:"uppercase",marginBottom:3}}>{label}</div><div style={{...MONO,fontSize:"8.5px",letterSpacing:"0.14em",color,fontWeight:"bold",textTransform:"uppercase"}}>{value}</div></div>))}</div>
            <div style={{display:"inline-block",border:"1.5px solid rgba(255,59,48,0.32)",padding:"4px 12px",...COND,fontSize:"1.15rem",fontWeight:900,letterSpacing:"0.3em",color:"rgba(255,59,48,0.32)",textTransform:"uppercase",transform:"rotate(-5deg)",marginTop:16}}>Classified</div>
          </div>
        </div>
        {/* Bottom */}
        <div className="flex items-end justify-between flex-shrink-0" style={{borderTop:"1px solid rgba(255,255,255,0.07)",paddingTop:10}}>
          <button onClick={onBack} className="hover:text-white/45 transition-colors" style={{...COND,fontSize:"clamp(0.75rem,1.3vw,0.85rem)",fontWeight:600,letterSpacing:"0.2em",textTransform:"uppercase",color:"rgba(255,255,255,0.25)",background:"transparent",border:"none",outline:"none",cursor:"pointer"}}>← Return to Main Menu</button>
          <div className="flex-1 mx-8 text-center"><div style={{...MONO,fontSize:"7px",letterSpacing:"0.28em",color:"rgba(255,59,48,0.45)",textTransform:"uppercase",marginBottom:4}}>Intelligence Note</div><p style={{...MONO,fontSize:"8px",fontStyle:"italic",letterSpacing:"0.06em",color:"rgba(255,255,255,0.32)",lineHeight:1.65,margin:0}}>"The surveillance network does not remember identities. It remembers behaviour."</p></div>
          <button onClick={onStart} onMouseEnter={()=>setBtnHover(true)} onMouseLeave={()=>setBtnHover(false)} style={{...COND,fontSize:"clamp(0.9rem,1.7vw,1.05rem)",fontWeight:900,letterSpacing:"0.3em",textTransform:"uppercase",color:btnHover?"#ffffff":"#FF3B30",border:"1px solid #FF3B30",padding:"10px 36px",outline:"none",cursor:"pointer",background:btnHover?"#FF3B30":"transparent",position:"relative",transition:"all 0.18s"}}>
            {[{top:-6,left:-6,bt:1,bb:0,bl:1,br:0},{top:-6,right:-6,bt:1,bb:0,bl:0,br:1},{bottom:-6,left:-6,bt:0,bb:1,bl:1,br:0},{bottom:-6,right:-6,bt:0,bb:1,bl:0,br:1}].map((cr,i)=>(<div key={i} style={{position:"absolute",width:10,height:10,...cr,borderColor:"rgba(255,59,48,0.45)",borderStyle:"solid"}} />))}
            Begin Operation
          </button>
        </div>
      </div>
      <CornerBrackets />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MISSION INITIALIZATION SCREEN
// ═══════════════════════════════════════════════════════════════════════════════

function MissionInitScreen({ onComplete, onCancel }:{ onComplete:()=>void; onCancel:()=>void }) {
  type Phase="init"|"clearing"|"cursor"|"typing1"|"pause1"|"typing2"|"pause2"|"glitch"|"fade";
  const [progress,setProgress]=useState(0);
  const [phase,setPhase]=useState<Phase>("init");
  const [chars1,setChars1]=useState(0);
  const [chars2,setChars2]=useState(0);
  const clock=useClock();
  const LINE1="MISSION AUTHORIZED";
  const LINE2="YOU ARE NOW BEING OBSERVED.";

  useEffect(()=>{ const id=setInterval(()=>{setProgress(p=>{const next=Math.min(+(p+0.42).toFixed(2),100);if(next>=100)clearInterval(id);return next;});},20); return()=>clearInterval(id); },[]);

  useEffect(()=>{
    if(progress<100) return;
    const tt:ReturnType<typeof setTimeout>[]=[];
    const at=(ms:number,fn:()=>void)=>tt.push(setTimeout(fn,ms));
    at(1300,()=>setPhase("clearing"));at(2100,()=>setPhase("cursor"));at(2900,()=>setPhase("typing1"));
    return()=>tt.forEach(clearTimeout);
  },[progress]);

  useEffect(()=>{if(phase!=="typing1")return;if(chars1>=LINE1.length){const t=setTimeout(()=>setPhase("pause1"),700);return()=>clearTimeout(t);}const t=setTimeout(()=>setChars1(n=>n+1),72);return()=>clearTimeout(t);},[phase,chars1]);
  useEffect(()=>{if(phase!=="pause1")return;const t=setTimeout(()=>setPhase("typing2"),650);return()=>clearTimeout(t);},[phase]);
  useEffect(()=>{if(phase!=="typing2")return;if(chars2>=LINE2.length){const t=setTimeout(()=>setPhase("pause2"),1100);return()=>clearTimeout(t);}const t=setTimeout(()=>setChars2(n=>n+1),68);return()=>clearTimeout(t);},[phase,chars2]);
  useEffect(()=>{if(phase!=="pause2")return;const t=setTimeout(()=>setPhase("glitch"),1000);return()=>clearTimeout(t);},[phase]);
  useEffect(()=>{if(phase!=="glitch")return;const t=setTimeout(()=>setPhase("fade"),330);return()=>clearTimeout(t);},[phase]);
  useEffect(()=>{if(phase!=="fade")return;const t=setTimeout(()=>onComplete(),720);return()=>clearTimeout(t);},[phase]);

  const pct=Math.floor(progress);
  const inTerminal=phase!=="init";
  const isGlitch=phase==="glitch";
  const showLine1=["typing1","pause1","typing2","pause2","glitch","fade"].includes(phase);
  const showLine2=["typing2","pause2","glitch","fade"].includes(phase);
  const showDots=phase==="pause2"||phase==="glitch";

  const missionData=[{label:"Mission",value:"REC-01"},{label:"Recovery Target",value:"Family Photograph"},{label:"Recovery Zone",value:"Sector 07-B"},{label:"Clearance",value:"Level VII"},{label:"Operator Status",value:"AUTHORIZED",green:true}];
  const statusItems=[{label:"Archive Connection",value:"ONLINE",color:"#4CAF50",dot:false},{label:"Memory Integrity",value:"96%",color:"rgba(255,255,255,0.7)",dot:false},{label:"Threat Level",value:"HIGH",color:"#FF9800",dot:false},{label:"Surveillance Network",value:"ACTIVE",color:"#FF3B30",dot:true},{label:"Encryption",value:"ENABLED",color:"#4CAF50",dot:false}];

  return (
    <div className="relative w-full h-screen overflow-hidden" style={{background:"#090909",fontFamily:"'Barlow',sans-serif"}}>
      <ScanLines /><NoiseOverlay /><GridOverlay />
      <div className="scan-bar absolute left-0 right-0 pointer-events-none" style={{height:"1px",background:"linear-gradient(to right,transparent,rgba(255,59,48,0.18),transparent)",zIndex:25}} />
      <div className="absolute bottom-0 left-0 right-0 pointer-events-none" style={{height:"30%",background:"radial-gradient(ellipse at 50% 100%,rgba(255,59,48,0.03),transparent 70%)",zIndex:2}} />

      {/* Main panels (fade on clearing) */}
      <div className="relative h-full flex flex-col" style={{zIndex:20,padding:"clamp(1.1rem,2vw,1.7rem)",opacity:inTerminal?0:1,transition:phase==="clearing"?"opacity 0.75s ease":"none",pointerEvents:inTerminal?"none":"auto"}}>
        <div className="flex items-start justify-between pb-3 mb-4 flex-shrink-0" style={{borderTop:"1px solid rgba(255,255,255,0.1)"}}>
          <div className="pt-1 flex items-center gap-2.5"><div className="w-1.5 h-1.5 bg-[#FF3B30]" style={{animation:"blink 2s ease-in-out infinite"}} /><span style={{...MONO,fontSize:"9.5px",letterSpacing:"0.38em",color:"rgba(255,59,48,0.52)",textTransform:"uppercase"}}>Classified // Archive Operating System v4.7</span></div>
          <div className="pt-1 text-right"><div style={{...MONO,fontSize:"9.5px",letterSpacing:"0.28em",color:"rgba(255,255,255,0.16)",textTransform:"uppercase",marginBottom:4}}>{clock}</div><div style={{...MONO,fontSize:"9px",letterSpacing:"0.2em",color:"rgba(255,59,48,0.35)"}}>NODE 44.227.18.3 // MOC-2047</div></div>
        </div>
        <div className="flex gap-8 min-h-0" style={{flex:"1 1 0",marginBottom:"1rem"}}>
          <div className="flex flex-col" style={{flex:"0 0 20%",minWidth:0}}>
            <div className="flex items-center gap-2 mb-4 pb-1.5 flex-shrink-0" style={{borderBottom:"1px solid rgba(255,59,48,0.18)"}}><div style={{width:3,height:12,background:"#FF3B30",flexShrink:0}} /><span style={{...MONO,fontSize:"9px",letterSpacing:"0.28em",color:"#FF3B30",textTransform:"uppercase"}}>Mission Data</span></div>
            <div className="flex-1">{missionData.map(({label,value,green})=>(<div key={label} className="py-3" style={{borderBottom:"1px solid rgba(255,255,255,0.04)"}}><div style={{...MONO,fontSize:"9px",letterSpacing:"0.18em",color:"rgba(255,255,255,0.24)",textTransform:"uppercase",marginBottom:4}}>{label}</div><div style={{...COND,fontSize:"0.85rem",fontWeight:600,letterSpacing:"0.08em",textTransform:"uppercase",color:green?"#4CAF50":"rgba(255,255,255,0.68)"}}>{value}</div></div>))}</div>
          </div>
          <div className="flex-1 flex flex-col justify-center">
            <div style={{marginBottom:"clamp(1.5rem,3vh,2.5rem)"}}><div style={{...COND,fontSize:"clamp(2rem,4.5vw,3.5rem)",fontWeight:900,letterSpacing:"0.05em",textTransform:"uppercase",color:"#ffffff",lineHeight:1}}>Mission Initialization</div><div className="flex items-center gap-3 mt-3"><div className="h-px bg-[rgba(255,59,48,0.3)]" style={{width:28}} /><span style={{...MONO,fontSize:"10px",letterSpacing:"0.25em",color:"rgba(255,255,255,0.28)",textTransform:"uppercase"}}>Recovery Protocol // Mission 01</span></div></div>
            <div style={{marginBottom:"clamp(1.2rem,2.5vh,2rem)"}}>
              <div className="flex items-center justify-between mb-2"><span style={{...MONO,fontSize:"9px",letterSpacing:"0.25em",color:"rgba(255,255,255,0.28)",textTransform:"uppercase"}}>System Initialization</span><span style={{...MONO,fontSize:"11px",letterSpacing:"0.2em",color:pct>=100?"#4CAF50":"rgba(255,59,48,0.85)",fontWeight:"bold"}}>{pct}%</span></div>
              <div style={{height:3,background:"rgba(255,255,255,0.06)",position:"relative",overflow:"hidden"}}>
                <div style={{position:"absolute",left:0,top:0,bottom:0,width:`${progress}%`,background:pct>=100?"#4CAF50":"#FF3B30",transition:"width 0.05s linear, background 0.5s ease",boxShadow:`0 0 8px ${pct>=100?"rgba(76,175,80,0.5)":"rgba(255,59,48,0.4)"}`}} />
                {pct<100&&<div style={{position:"absolute",top:0,bottom:0,width:8,left:`calc(${progress}% - 4px)`,background:"rgba(255,255,255,0.4)",transition:"left 0.05s linear",filter:"blur(1.5px)"}} />}
              </div>
              <div className="flex justify-between mt-1.5">{[0,25,50,75,100].map(t=>(<span key={t} style={{...MONO,fontSize:"8px",color:pct>=t?"rgba(255,255,255,0.22)":"rgba(255,255,255,0.1)",letterSpacing:"0.1em"}}>{t}%</span>))}</div>
            </div>
            <div style={{border:"1px solid rgba(255,255,255,0.07)",background:"rgba(0,0,0,0.35)",padding:"clamp(10px,1.5vh,14px) 16px",minHeight:150}}>
              <div className="flex items-center justify-between mb-3 pb-2" style={{borderBottom:"1px solid rgba(255,255,255,0.05)"}}><span style={{...MONO,fontSize:"9px",letterSpacing:"0.2em",color:"rgba(255,59,48,0.5)",textTransform:"uppercase"}}>System Log // Archive OS v4.7</span><span style={{...MONO,fontSize:"8px",letterSpacing:"0.15em",color:"rgba(255,255,255,0.18)"}}>{clock}</span></div>
              {[{threshold:0,text:"Establishing secure archive connection..."},{threshold:14,text:"Verifying Safehouse integrity..."},{threshold:28,text:"Encrypting recovery route..."},{threshold:42,text:"Bypassing surveillance network..."},{threshold:57,text:"Securing memory transport protocol..."},{threshold:71,text:"Mission authorization confirmed..."},{threshold:86,text:"Recovery protocol initialized."},{threshold:100,text:"MISSION READY // INITIATING OPERATIONAL CONTROL..."}].filter(m=>m.threshold<=pct).map((msg,i,arr)=>{const isLast=i===arr.length-1,isReady=msg.threshold===100;return(<div key={i} className="flex items-start gap-2.5 mb-2"><span style={{...MONO,fontSize:"9px",color:isLast?"rgba(255,59,48,0.7)":"rgba(255,255,255,0.2)",flexShrink:0,marginTop:1}}>›</span><span style={{...MONO,fontSize:"9.5px",lineHeight:1.65,letterSpacing:"0.05em",color:isReady?"#4CAF50":isLast?"rgba(255,255,255,0.78)":"rgba(255,255,255,0.32)"}}>{msg.text}{isLast&&pct<100&&<span style={{animation:"blink 1s ease-in-out infinite",color:"#FF3B30"}}> ▌</span>}{isLast&&pct>=100&&<span style={{animation:"blink 0.5s ease-in-out infinite",color:"#4CAF50"}}> ●</span>}</span></div>);})}</div>
          </div>
          <div className="flex flex-col" style={{flex:"0 0 20%",minWidth:0}}>
            <div className="flex items-center gap-2 mb-4 pb-1.5 flex-shrink-0" style={{borderBottom:"1px solid rgba(255,59,48,0.18)"}}><div style={{width:3,height:12,background:"#FF3B30",flexShrink:0}} /><span style={{...MONO,fontSize:"9px",letterSpacing:"0.28em",color:"#FF3B30",textTransform:"uppercase"}}>System Status</span></div>
            <div className="flex-1">{statusItems.map(({label,value,color,dot})=>(<div key={label} className="py-3" style={{borderBottom:"1px solid rgba(255,255,255,0.04)"}}><div style={{...MONO,fontSize:"9px",letterSpacing:"0.18em",color:"rgba(255,255,255,0.24)",textTransform:"uppercase",marginBottom:4}}>{label}</div><div className="flex items-center gap-2"><span style={{...COND,fontSize:"0.85rem",fontWeight:600,letterSpacing:"0.08em",textTransform:"uppercase",color}}>{value}</span>{dot&&<div style={{width:5,height:5,borderRadius:"50%",background:color,animation:"blink 1.4s ease-in-out infinite"}} />}</div></div>))}</div>
            <div className="mt-5 flex-shrink-0 space-y-2">{["SRV: 44.227.18.3","PORT: 8443-SEC","UPTIME: 2047.06.28"].map(t=>(<div key={t} style={{...MONO,fontSize:"8.5px",letterSpacing:"0.14em",color:"rgba(255,255,255,0.09)",textTransform:"uppercase"}}>{t}</div>))}</div>
          </div>
        </div>
        <div className="flex items-center justify-between flex-shrink-0" style={{borderTop:"1px solid rgba(255,255,255,0.07)",paddingTop:10}}>
          <button onClick={onCancel} className="hover:text-white/45 transition-colors" style={{...COND,fontSize:"clamp(0.75rem,1.3vw,0.85rem)",fontWeight:600,letterSpacing:"0.2em",textTransform:"uppercase",color:"rgba(255,255,255,0.22)",background:"transparent",border:"none",outline:"none",cursor:"pointer"}}>← Cancel Operation</button>
          <div className="flex-1 mx-8 text-center"><p style={{...MONO,fontSize:"9.5px",fontStyle:"italic",letterSpacing:"0.06em",color:"rgba(255,255,255,0.18)",margin:0}}>"Every movement performed during this mission will be permanently recorded."</p></div>
          <div className="text-right"><div className="flex items-center justify-end gap-2"><div className="w-1.5 h-1.5 rounded-full" style={{background:pct>=100?"#4CAF50":"#FF3B30",animation:"blink 1.2s ease-in-out infinite"}} /><span style={{...MONO,fontSize:"9.5px",letterSpacing:"0.2em",textTransform:"uppercase",color:pct>=100?"#4CAF50":"rgba(255,59,48,0.7)"}}>{pct>=100?"Mission Ready":"Initializing"}</span></div><div style={{...MONO,fontSize:"8.5px",color:"rgba(255,255,255,0.1)",letterSpacing:"0.15em",marginTop:4}}>{clock} // MOC-REC-01</div></div>
        </div>
      </div>

      {/* Terminal overlay */}
      {inTerminal&&(
        <div className="absolute inset-0 flex flex-col items-center justify-center" style={{zIndex:30,animation:phase==="cursor"?"terminalFadeIn 0.6s ease forwards":"none"}}>
          {!showLine1&&<span style={{...MONO,fontSize:"clamp(1.4rem,3vw,2.2rem)",color:"rgba(255,255,255,0.45)",animation:"blink 1.1s ease-in-out infinite",lineHeight:1}}>▌</span>}
          {showLine1&&<div style={{textAlign:"center",...MONO,fontSize:"clamp(1.4rem,3vw,2.2rem)",fontWeight:700,letterSpacing:"0.22em",color:"#ffffff",lineHeight:1,marginBottom:"1.8rem",textShadow:isGlitch?"3px 0 rgba(255,59,48,0.65),-3px 0 rgba(0,215,255,0.35)":"none",transform:isGlitch?"translateX(2px)":"none"}}>{LINE1.slice(0,chars1)}{phase==="typing1"&&<span style={{animation:"blink 0.7s step-end infinite"}}>▌</span>}</div>}
          {showLine2&&<div style={{textAlign:"center",...MONO,fontSize:"clamp(0.9rem,1.9vw,1.2rem)",letterSpacing:"0.16em",color:"rgba(255,255,255,0.52)",lineHeight:1,textShadow:isGlitch?"3px 0 rgba(255,59,48,0.45),-3px 0 rgba(0,215,255,0.25)":"none",transform:isGlitch?"translateX(-1.5px)":"none"}}>{LINE2.slice(0,chars2)}{phase==="typing2"&&<span style={{animation:"blink 0.7s step-end infinite"}}>▌</span>}</div>}
          {showDots&&<div style={{...MONO,fontSize:"10px",letterSpacing:"0.3em",color:"rgba(255,255,255,0.15)",marginTop:"2.5rem",animation:"blink 2.2s ease-in-out infinite"}}>● ● ●</div>}
          {isGlitch&&<><div className="absolute inset-0 pointer-events-none" style={{background:"repeating-linear-gradient(0deg,rgba(0,0,0,0.18) 0px,rgba(0,0,0,0.18) 1px,transparent 1px,transparent 4px)",opacity:0.75,zIndex:1}} /><div className="absolute inset-0 pointer-events-none" style={{background:"rgba(255,255,255,0.025)",zIndex:2}} /></>}
          {phase!=="fade"&&<div className="absolute bottom-8 left-0 right-0 text-center pointer-events-none"><span style={{...MONO,fontSize:"8px",letterSpacing:"0.18em",color:"rgba(255,255,255,0.07)",textTransform:"uppercase"}}>MOC-2047-REC-01 // OPERATOR SESSION ACTIVE // {clock}</span></div>}
        </div>
      )}

      {/* Fade to black */}
      <div className="absolute inset-0 pointer-events-none" style={{zIndex:50,background:"#000000",opacity:phase==="fade"?1:0,transition:phase==="fade"?"opacity 0.72s ease-in":"none"}} />
      <CornerBrackets />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════════════════════
// MISSION COMPLETE SCREEN
// ═══════════════════════════════════════════════════════════════════════════════

function MissionCompleteScreen({ onContinue }:{ onContinue:()=>void }) {
  const clock=useClock();

  // ── visibility flags ────────────────────────────────────────────────────────
  const [vis,setVis]=useState(false);
  const [missionIn,setMissionIn]=useState(false);
  const [checks,setChecks]=useState([false,false,false]);
  const [stats,setStats]=useState([false,false,false]);
  const [div1,setDiv1]=useState(false);
  const [behIn,setBehIn]=useState(false);
  const [behR,setBehR]=useState(Array(7).fill(false));
  const [div2,setDiv2]=useState(false);
  const [learnIn,setLearnIn]=useState(false);
  const [learnR,setLearnR]=useState(Array(4).fill(false));
  const [div3,setDiv3]=useState(false);
  const [finalIn,setFinalIn]=useState(false);
  const [tPhase,setTPhase]=useState<"idle"|"t1"|"p1"|"t2"|"p2"|"t3"|"done">("idle");
  const [c1,setC1]=useState(0);
  const [c2,setC2]=useState(0);
  const [c3,setC3]=useState(0);
  const [redIn,setRedIn]=useState(false);
  const [active,setActive]=useState(false);
  const [btnHov,setBtnHov]=useState(false);

  const LA="The archive successfully preserved the memory.";
  const LB="The archive successfully preserved your behaviour.";
  const LC="The surveillance model has improved.";

  // ── main timing chain ────────────────────────────────────────────────────────
  useEffect(()=>{
    const tt:ReturnType<typeof setTimeout>[]=[];
    const at=(ms:number,fn:()=>void)=>tt.push(setTimeout(fn,ms));
    let t=0;
    const row=(arr:boolean[],set:React.Dispatch<React.SetStateAction<boolean[]>>,i:number)=>
      at(t+=320,()=>set(r=>{const n=[...r];n[i]=true;return n;}));

    at(t+=80, ()=>setVis(true));
    at(t+=320, ()=>setMissionIn(true));
    at(t+=350, ()=>setChecks(c=>{const n=[...c];n[0]=true;return n;}));
    at(t+=300, ()=>setChecks(c=>{const n=[...c];n[1]=true;return n;}));
    at(t+=300, ()=>setChecks(c=>{const n=[...c];n[2]=true;return n;}));
    at(t+=400, ()=>setStats(s=>{const n=[...s];n[0]=true;return n;}));
    at(t+=280, ()=>setStats(s=>{const n=[...s];n[1]=true;return n;}));
    at(t+=280, ()=>setStats(s=>{const n=[...s];n[2]=true;return n;}));
    // behaviour
    at(t+=900, ()=>setDiv1(true));
    at(t+=420, ()=>setBehIn(true));
    for(let i=0;i<7;i++) row(behR,setBehR,i);
    // learning
    at(t+=700, ()=>setDiv2(true));
    at(t+=420, ()=>setLearnIn(true));
    for(let i=0;i<4;i++) row(learnR,setLearnR,i);
    // final
    at(t+=900, ()=>setDiv3(true));
    at(t+=450, ()=>{setFinalIn(true); setTimeout(()=>setTPhase("t1"),350);});

    return()=>tt.forEach(clearTimeout);
  },[]);

  // ── typewriter ───────────────────────────────────────────────────────────────
  useEffect(()=>{if(tPhase!=="t1")return;if(c1>=LA.length){const t=setTimeout(()=>setTPhase("p1"),900);return()=>clearTimeout(t);}const t=setTimeout(()=>setC1(n=>n+1),58);return()=>clearTimeout(t);},[tPhase,c1]);
  useEffect(()=>{if(tPhase!=="p1")return;const t=setTimeout(()=>setTPhase("t2"),100);return()=>clearTimeout(t);},[tPhase]);
  useEffect(()=>{if(tPhase!=="t2")return;if(c2>=LB.length){const t=setTimeout(()=>setTPhase("p2"),900);return()=>clearTimeout(t);}const t=setTimeout(()=>setC2(n=>n+1),55);return()=>clearTimeout(t);},[tPhase,c2]);
  useEffect(()=>{if(tPhase!=="p2")return;const t=setTimeout(()=>setTPhase("t3"),100);return()=>clearTimeout(t);},[tPhase]);
  useEffect(()=>{if(tPhase!=="t3")return;if(c3>=LC.length){const t=setTimeout(()=>setTPhase("done"),1250);return()=>clearTimeout(t);}const t=setTimeout(()=>setC3(n=>n+1),58);return()=>clearTimeout(t);},[tPhase,c3]);
  useEffect(()=>{
    if(tPhase!=="done")return;
    const t1=setTimeout(()=>setRedIn(true),700);
    const t2=setTimeout(()=>setActive(true),1900);
    return()=>{clearTimeout(t1);clearTimeout(t2);};
  },[tPhase]);

  // ── style helpers ─────────────────────────────────────────────────────────────
  const fade=(on:boolean,dy=5):React.CSSProperties=>({
    opacity:on?1:0,
    transform:on?"translateY(0)":`translateY(${dy}px)`,
    transition:"opacity 0.55s ease, transform 0.55s ease",
  });

  const SHead=({label,on,color="rgba(255,59,48,0.65)"}:{label:string;on:boolean;color?:string})=>(
    <div style={{...fade(on),display:"flex",alignItems:"center",gap:10,marginBottom:12,paddingBottom:8,borderBottom:"1px solid rgba(255,59,48,0.12)"}}>
      <div style={{width:3,height:11,background:"#FF3B30",flexShrink:0,opacity:0.7}} />
      <span style={{...MONO,fontSize:"8.5px",letterSpacing:"0.32em",color,textTransform:"uppercase"}}>{label}</span>
    </div>
  );

  const MRow=({label,value,on,vc="rgba(255,255,255,0.7)",dot=false,bold=false}:{label:string;value:string;on:boolean;vc?:string;dot?:boolean;bold?:boolean})=>(
    <div style={{...fade(on),display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 0",borderBottom:"1px solid rgba(255,255,255,0.04)"}}>
      <span style={{...MONO,fontSize:"7px",letterSpacing:"0.16em",color:"rgba(255,255,255,0.22)",textTransform:"uppercase"}}>{label}</span>
      <div style={{display:"flex",alignItems:"center",gap:6}}>
        <span style={{...(bold?COND:MONO),fontSize:bold?"0.9rem":"8.5px",fontWeight:bold?700:400,letterSpacing:bold?"0.1em":"0.12em",color:vc,textTransform:"uppercase"}}>{value}</span>
        {dot&&<div style={{width:4,height:4,borderRadius:"50%",background:vc,animation:"blink 1.8s ease-in-out infinite"}} />}
      </div>
    </div>
  );

  return (
    <div className="relative w-full h-screen overflow-hidden" style={{background:"#090909",fontFamily:"'Barlow',sans-serif",opacity:vis?1:0,transition:"opacity 0.7s ease"}}>

      {/* Scanlines */}
      <div className="absolute inset-0 pointer-events-none" style={{zIndex:35,background:"repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(0,0,0,0.07) 3px,rgba(0,0,0,0.07) 4px)"}} />
      {/* Film grain */}
      <div className="absolute inset-0 pointer-events-none" style={{zIndex:34,opacity:0.038,backgroundImage:`url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,backgroundSize:"120px 120px"}} />
      {/* Vignette */}
      <div className="absolute inset-0 pointer-events-none" style={{zIndex:33,background:"radial-gradient(ellipse at center,transparent 30%,rgba(0,0,0,0.52) 75%,rgba(0,0,0,0.88) 100%)"}} />
      {/* Grid */}
      <div className="absolute inset-0 pointer-events-none" style={{zIndex:3,backgroundImage:"linear-gradient(rgba(255,59,48,0.02) 1px,transparent 1px),linear-gradient(90deg,rgba(255,59,48,0.02) 1px,transparent 1px)",backgroundSize:"80px 80px"}} />
      {/* Scan bar */}
      <div className="scan-bar absolute left-0 right-0 pointer-events-none" style={{height:"1px",background:"linear-gradient(to right,transparent,rgba(255,59,48,0.14),transparent)",zIndex:36}} />
      <CornerBrackets />

      {/* ── LAYOUT ── */}
      <div className="relative h-full flex flex-col" style={{zIndex:20,padding:"clamp(1.4rem,2.5vw,2.2rem)"}}>

        {/* ── HEADER ── */}
        <div className="flex items-start justify-between pb-3 mb-4 flex-shrink-0" style={{borderTop:"1px solid rgba(255,255,255,0.1)"}}>
          <div className="pt-1">
            <div className="flex items-center gap-2.5 mb-1.5">
              <div className="w-1.5 h-1.5 bg-[#FF3B30]" style={{animation:"blink 2s ease-in-out infinite"}} />
              <span style={{...MONO,fontSize:"7.5px",letterSpacing:"0.38em",color:"rgba(255,59,48,0.52)",textTransform:"uppercase"}}>Classified // Ministry of Memory Control</span>
            </div>
            <h1 style={{...COND,fontSize:"clamp(1.9rem,4vw,3rem)",fontWeight:900,letterSpacing:"0.06em",textTransform:"uppercase",color:"#ffffff",lineHeight:1}}>Archive Report</h1>
            <div style={{...MONO,fontSize:"9px",letterSpacing:"0.2em",color:"rgba(255,255,255,0.25)",textTransform:"uppercase",marginTop:4}}>Mission Debrief // Recovery Protocol 01</div>
          </div>
          <div className="pt-1 text-right">
            <div style={{...MONO,fontSize:"7.5px",letterSpacing:"0.3em",color:"rgba(255,255,255,0.18)",textTransform:"uppercase",marginBottom:8}}>Archive Status</div>
            <div className="flex items-center justify-end gap-2 mb-2">
              <span style={{...MONO,fontSize:"10px",letterSpacing:"0.2em",color:"#4CAF50",textTransform:"uppercase",fontWeight:"bold"}}>ONLINE</span>
              <div style={{width:5,height:5,borderRadius:"50%",background:"#4CAF50",animation:"blink 1.8s ease-in-out infinite"}} />
            </div>
            {[{l:"Learning Engine",v:"ACTIVE"},{l:"Behaviour Logging",v:"ENABLED"}].map(({l,v})=>(
              <div key={l} className="flex items-center justify-end gap-2 mb-1">
                <span style={{...MONO,fontSize:"7px",letterSpacing:"0.15em",color:"rgba(255,255,255,0.2)",textTransform:"uppercase"}}>{l}</span>
                <span style={{...MONO,fontSize:"7.5px",letterSpacing:"0.15em",color:"rgba(255,59,48,0.65)",textTransform:"uppercase"}}>{v}</span>
              </div>
            ))}
            <div style={{...MONO,fontSize:"7px",letterSpacing:"0.18em",color:"rgba(255,255,255,0.1)",marginTop:6}}>{clock} // MOC-2047</div>
          </div>
        </div>

        {/* ── DOCUMENT ── */}
        <div className="flex-1 overflow-y-auto" style={{scrollbarWidth:"none"}}>

          {/* ── SECTION: MISSION STATUS ── */}
          <div style={{...fade(missionIn),marginBottom:20}}>
            <div className="flex items-center justify-between mb-4 pb-2" style={{borderBottom:"1px solid rgba(255,59,48,0.15)"}}>
              <div className="flex items-center gap-2.5">
                <div style={{width:3,height:12,background:"#FF3B30",flexShrink:0}} />
                <span style={{...MONO,fontSize:"9px",letterSpacing:"0.32em",color:"rgba(255,59,48,0.7)",textTransform:"uppercase"}}>Mission Status</span>
              </div>
              <div className="flex items-center gap-2">
                <span style={{...COND,fontSize:"1.1rem",fontWeight:900,letterSpacing:"0.18em",color:"#4CAF50",textTransform:"uppercase"}}>SUCCESS</span>
                <div style={{width:5,height:5,borderRadius:"50%",background:"#4CAF50",animation:"blink 2s ease-in-out infinite"}} />
              </div>
            </div>

            {/* Checkmarks */}
            <div className="flex gap-8 mb-4">
              {["Family Photograph Recovered","Safehouse Reached","Archive Transfer Completed"].map((item,i)=>(
                <div key={i} style={{...fade(checks[i]),display:"flex",alignItems:"center",gap:8}}>
                  <div style={{width:16,height:16,flexShrink:0,border:`1px solid ${checks[i]?"#4CAF50":"rgba(76,175,80,0.2)"}`,display:"flex",alignItems:"center",justifyContent:"center",background:checks[i]?"rgba(76,175,80,0.08)":"transparent",transition:"all 0.3s ease"}}>
                    {checks[i]&&<span style={{color:"#4CAF50",fontSize:"9px",lineHeight:1,fontWeight:700}}>✓</span>}
                  </div>
                  <span style={{...MONO,fontSize:"8px",letterSpacing:"0.1em",color:"rgba(255,255,255,0.48)",textTransform:"uppercase"}}>{item}</span>
                </div>
              ))}
            </div>

            {/* Stats row */}
            <div className="flex gap-10">
              {[
                {l:"Operation Time",v:"02:18",on:stats[0],mono:true},
                {l:"Detection Events",v:"0",on:stats[1],vc:"#4CAF50"},
                {l:"Recovery Integrity",v:"96%",on:stats[2],vc:"#4CAF50"},
              ].map(({l,v,on,mono:isM,vc})=>(
                <div key={l} style={{...fade(on)}}>
                  <div style={{...MONO,fontSize:"7px",letterSpacing:"0.16em",color:"rgba(255,255,255,0.22)",textTransform:"uppercase",marginBottom:4}}>{l}</div>
                  <div style={{...(isM?MONO:COND),fontSize:isM?"1.1rem":"1.1rem",fontWeight:700,letterSpacing:"0.1em",color:vc||"rgba(255,255,255,0.75)",textTransform:"uppercase"}}>{v}</div>
                </div>
              ))}
            </div>
          </div>

          {/* DIVIDER 1 */}
          <div style={{...fade(div1),height:1,background:"rgba(255,255,255,0.07)",marginBottom:20,marginTop:4}} />

          {/* ── SECTION: BEHAVIOUR ANALYSIS ── */}
          {behIn&&(
            <div style={{...fade(behIn),marginBottom:20}}>
              <SHead label="Behaviour Analysis" on={behIn} />
              <div className="grid gap-x-10" style={{gridTemplateColumns:"1fr 1fr"}}>
                {[
                  {l:"Movement Samples",    v:"143",          i:0},
                  {l:"Preferred Escape Route",v:"East Corridor",i:1},
                  {l:"Average Reaction Time", v:"0.42 s",     i:2},
                  {l:"Risk Behaviour",       v:"Avoidance",   i:3},
                  {l:"Movement Consistency", v:"94%",         i:4},
                  {l:"Prediction Accuracy",  v:"91%",         i:5},
                ].map(({l,v,i})=><MRow key={l} label={l} value={v} on={behR[i]} />)}
              </div>
              <MRow label="Behaviour Profile" value="GENERATED" on={behR[6]} vc="rgba(255,59,48,0.65)" bold dot />
            </div>
          )}

          {/* DIVIDER 2 */}
          {div2&&<div style={{...fade(div2),height:1,background:"rgba(255,255,255,0.07)",marginBottom:20,marginTop:4}} />}

          {/* ── SECTION: SYSTEM LEARNING ── */}
          {learnIn&&(
            <div style={{...fade(learnIn),marginBottom:20}}>
              <SHead label="System Learning" on={learnIn} />
              <div className="grid gap-x-10" style={{gridTemplateColumns:"1fr 1fr"}}>
                {[
                  {l:"Archive Intelligence",    v:"UPDATED",  i:0,vc:"rgba(255,59,48,0.65)",dot:true,bold:true},
                  {l:"Behaviour Model",         v:"TRAINED",  i:1,vc:"rgba(255,59,48,0.65)",dot:true,bold:true},
                  {l:"Surveillance Confidence", v:"91%",      i:2,vc:"rgba(255,255,255,0.65)"},
                  {l:"Citizen Pattern",         v:"RECORDED", i:3,vc:"rgba(255,59,48,0.65)",bold:true},
                ].map(({l,v,i,vc,dot,bold})=><MRow key={l} label={l} value={v} on={learnR[i]} vc={vc} dot={dot} bold={bold} />)}
              </div>
            </div>
          )}

          {/* DIVIDER 3 */}
          {div3&&<div style={{...fade(div3),height:1,background:"rgba(255,255,255,0.07)",marginBottom:20,marginTop:4}} />}

          {/* ── SECTION: FINAL ENTRY (typewriter) ── */}
          {finalIn&&(
            <div style={{...fade(finalIn),marginBottom:20}}>
              <div className="flex items-center gap-2.5 mb-4 pb-2" style={{borderBottom:"1px solid rgba(255,255,255,0.06)"}}>
                <div style={{width:3,height:11,background:"rgba(255,255,255,0.25)",flexShrink:0}} />
                <span style={{...MONO,fontSize:"8.5px",letterSpacing:"0.32em",color:"rgba(255,255,255,0.28)",textTransform:"uppercase"}}>Final Entry</span>
              </div>
              <div className="space-y-3">
                {c1>0&&<p style={{...MONO,fontSize:"9px",fontStyle:"italic",lineHeight:1.85,letterSpacing:"0.06em",color:"rgba(255,255,255,0.48)",margin:0}}>{LA.slice(0,c1)}{tPhase==="t1"&&<span style={{animation:"blink 0.8s step-end infinite"}}>▌</span>}</p>}
                {c2>0&&<p style={{...MONO,fontSize:"9px",fontStyle:"italic",lineHeight:1.85,letterSpacing:"0.06em",color:"rgba(255,255,255,0.42)",margin:0}}>{LB.slice(0,c2)}{tPhase==="t2"&&<span style={{animation:"blink 0.8s step-end infinite"}}>▌</span>}</p>}
                {c3>0&&<p style={{...MONO,fontSize:"9px",fontStyle:"italic",lineHeight:1.85,letterSpacing:"0.06em",color:"rgba(255,255,255,0.35)",margin:0}}>{LC.slice(0,c3)}{tPhase==="t3"&&<span style={{animation:"blink 0.8s step-end infinite"}}>▌</span>}</p>}
              </div>
            </div>
          )}

          {/* ── RED SECTION: SUBJECT PROFILE UPDATED ── */}
          {redIn&&(
            <div style={{...fade(redIn),border:"1px solid rgba(255,59,48,0.3)",background:"rgba(255,59,48,0.03)",padding:"16px 20px",marginBottom:8}}>
              <div style={{...MONO,fontSize:"7px",letterSpacing:"0.28em",color:"rgba(255,59,48,0.45)",textTransform:"uppercase",marginBottom:8}}>Archive Entry // {clock}</div>
              <div style={{...COND,fontSize:"clamp(1.2rem,2.5vw,1.6rem)",fontWeight:900,letterSpacing:"0.18em",color:"#FF3B30",textTransform:"uppercase",marginBottom:10}}>
                Subject Profile Updated
              </div>
              <div className="flex items-center gap-3">
                <span style={{...MONO,fontSize:"8px",letterSpacing:"0.22em",color:"rgba(255,255,255,0.3)",textTransform:"uppercase"}}>Status</span>
                <span style={{...MONO,fontSize:"10px",letterSpacing:"0.22em",color:"#FF3B30",textTransform:"uppercase",fontWeight:"bold"}}>OBSERVABLE</span>
                <div style={{width:5,height:5,borderRadius:"50%",background:"#FF3B30",animation:"blink 1.1s ease-in-out infinite"}} />
              </div>
            </div>
          )}
        </div>

        {/* ── FOOTER ── */}
        <div className="flex items-end justify-between pt-3 mt-1 flex-shrink-0" style={{borderTop:"1px solid rgba(255,255,255,0.07)"}}>
          <div>
            <div style={{...MONO,fontSize:"7px",letterSpacing:"0.28em",color:"rgba(255,255,255,0.16)",textTransform:"uppercase",marginBottom:6}}>Archive Reference</div>
            <div className="space-y-1">
              <div style={{...MONO,fontSize:"9.5px",letterSpacing:"0.18em",color:"rgba(255,255,255,0.5)",textTransform:"uppercase"}}>AR-0194</div>
              <div style={{...MONO,fontSize:"8px",letterSpacing:"0.16em",color:"rgba(255,255,255,0.25)",textTransform:"uppercase"}}>Security Clearance: Level VII</div>
              <div style={{...MONO,fontSize:"8px",letterSpacing:"0.16em",color:"rgba(255,255,255,0.18)"}}>{clock}</div>
            </div>
          </div>

          <div className="flex items-center gap-3" style={{opacity:active?1:0,transition:"opacity 0.6s ease",pointerEvents:active?"auto":"none"}}>
            {/* NEXT OPERATION - disabled */}
            <div style={{position:"relative",...COND,fontSize:"clamp(0.75rem,1.3vw,0.85rem)",fontWeight:600,letterSpacing:"0.2em",textTransform:"uppercase",color:"rgba(255,255,255,0.14)",border:"1px solid rgba(255,255,255,0.07)",padding:"10px 22px",cursor:"default"}}>
              Next Operation
              <div style={{position:"absolute",top:-7,right:-8,...MONO,fontSize:"5px",letterSpacing:"0.2em",textTransform:"uppercase",background:"rgba(255,59,48,0.75)",color:"white",padding:"2px 6px"}}>COMING SOON</div>
            </div>

            {/* RETURN TO MAIN MENU */}
            <button
              onClick={onContinue}
              onMouseEnter={()=>setBtnHov(true)}
              onMouseLeave={()=>setBtnHov(false)}
              style={{
                ...COND,fontSize:"clamp(0.9rem,1.7vw,1.05rem)",fontWeight:900,letterSpacing:"0.28em",textTransform:"uppercase",
                color:btnHov?"#ffffff":"#FF3B30",
                border:"1px solid #FF3B30",
                background:btnHov?"#FF3B30":"transparent",
                padding:"10px 28px",
                outline:"none",cursor:"pointer",position:"relative",
                transition:"all 0.2s ease",
                boxShadow:btnHov?"0 0 24px rgba(255,59,48,0.32)":"none",
              }}
            >
              {[{top:-5,left:-5,bt:1,bb:0,bl:1,br:0},{top:-5,right:-5,bt:1,bb:0,bl:0,br:1},{bottom:-5,left:-5,bt:0,bb:1,bl:1,br:0},{bottom:-5,right:-5,bt:0,bb:1,bl:0,br:1}].map((cr,i)=>(
                <div key={i} style={{position:"absolute",width:8,height:8,...cr,borderColor:btnHov?"rgba(255,59,48,0.7)":"rgba(255,59,48,0.4)",borderStyle:"solid",transition:"border-color 0.2s"}} />
              ))}
              Return to Main Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// GAMEPLAY SCREEN
// ═══════════════════════════════════════════════════════════════════════════════

function GameplayScreen({ onBack,onWin }:{ onBack:()=>void; onWin?:()=>void }) {
  const cvRef=useRef<HTMLCanvasElement>(null);
  const mmRef=useRef<HTMLCanvasElement>(null);
  const wonFiredRef=useRef(false);

  const stRef=useRef<GameRenderState & {glitchT:number}>({
    px:55,py:440,
    cams:INIT_CAMS.map(c=>({...c})),
    rain:makeRain(),fog:makeBlob(),
    alert:18,detected:false,won:false,t:0,glitch:false,glitchT:1.5,
    carrying:false,
    photoX:PHOTO_ORIG_X,photoY:PHOTO_ORIG_Y,
    photoLiftAnim:0,
  });
  const keysRef=useRef(new Set<string>());
  const rafRef=useRef(0);
  const pausedRef=useRef(false);
  const frameRef=useRef(0);

  const [hud,setHud]=useState({alert:18,detected:false,won:false,carrying:false});
  const [paused,setPaused]=useState(false);
  const [showNotif,setShowNotif]=useState(false);
  const [notifFading,setNotifFading]=useState(false);
  const prevCarryingRef=useRef(false);

  // Navigate to complete screen when won (fires once)
  useEffect(()=>{
    if(hud.won&&onWin&&!wonFiredRef.current){
      wonFiredRef.current=true;
      const t=setTimeout(()=>onWin(),1400);
      return()=>clearTimeout(t);
    }
  },[hud.won]);

  // Notification when memory picked up
  useEffect(()=>{
    if(hud.carrying&&!prevCarryingRef.current){
      setShowNotif(true);setNotifFading(false);
      const t1=setTimeout(()=>setNotifFading(true),1600);
      const t2=setTimeout(()=>{setShowNotif(false);setNotifFading(false);},2500);
      return()=>{clearTimeout(t1);clearTimeout(t2);};
    }
    prevCarryingRef.current=hud.carrying;
  },[hud.carrying]);

  useEffect(()=>{
    const dn=(e:KeyboardEvent)=>{
      if(["w","a","s","d","shift"," "].includes(e.key.toLowerCase()))e.preventDefault();
      keysRef.current.add(e.key.toLowerCase());
      if(e.key==="Escape"){pausedRef.current=!pausedRef.current;setPaused(p=>!p);}
    };
    const up=(e:KeyboardEvent)=>keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener("keydown",dn);window.addEventListener("keyup",up);
    return()=>{window.removeEventListener("keydown",dn);window.removeEventListener("keyup",up);};
  },[]);

  useEffect(()=>{
    const cv=cvRef.current;if(!cv)return;
    const resize=()=>{const dpr=window.devicePixelRatio||1;cv.width=cv.offsetWidth*dpr;cv.height=cv.offsetHeight*dpr;};
    resize();const ro=new ResizeObserver(resize);ro.observe(cv);return()=>ro.disconnect();
  },[]);

  useEffect(()=>{
    const PICKUP_R=18, SHIFT_SPD=1.1;
    const loop=()=>{
      const cv=cvRef.current;
      if(cv&&!pausedRef.current){
        const s=stRef.current;s.t+=0.016;

        // Camera rotation — faster when carrying (archive heightens alertness)
        const camMult=s.carrying?1.45:1.0;
        s.cams.forEach(c=>{c.a+=c.spd*camMult;});

        // Player movement (SHIFT = careful/slow)
        const ks=keysRef.current;
        const spd=ks.has("shift")?SHIFT_SPD:PSPD;
        const nx=s.px+(ks.has("d")?spd:0)-(ks.has("a")?spd:0);
        const ny=s.py+(ks.has("s")?spd:0)-(ks.has("w")?spd:0);
        if(!wallHit(nx,s.py))s.px=Math.max(PR+19,Math.min(LW-PR-19,nx));
        if(!wallHit(s.px,ny))s.py=Math.max(PR+19,Math.min(LH-PR-19,ny));

        // Photograph interaction
        if(!s.carrying){
          const dx=s.px-PHOTO_ORIG_X,dy=s.py-PHOTO_ORIG_Y;
          const dist=Math.sqrt(dx*dx+dy*dy);
          // Lift animation on approach
          s.photoLiftAnim=dist<65?Math.min(1,s.photoLiftAnim+0.025):Math.max(0,s.photoLiftAnim-0.02);
          // Pickup
          if(dist<PICKUP_R){
            s.carrying=true;
            s.alert=35;
            s.photoX=s.px;s.photoY=s.py;
          }
        } else {
          // Photo smoothly follows player (slight lag = weight of carrying a memory)
          s.photoX+=(s.px-s.photoX)*0.07;
          s.photoY+=(s.py-s.photoY)*0.07;
        }

        // Detection — cameras only care about memories, not the person
        // Surveillance ignores the player until they carry something worth protecting
        s.detected=s.carrying&&s.cams.some(c=>inCone(s.px,s.py,c));

        // Alert — fixed at 18 until memory carried; then slowly climbs
        if(!s.carrying){
          s.alert=18;
        } else {
          if(s.detected){s.alert=Math.min(100,s.alert+1.5);}
          else{s.alert=Math.min(100,s.alert+0.045);} // quiet creep even when hidden
        }

        // Win
        const dx=s.px-SX,dy=s.py-SY;
        if(s.carrying&&Math.sqrt(dx*dx+dy*dy)<SR+PR)s.won=true;

        // Particles
        s.rain.forEach(r=>{r.y+=r.s;r.x+=r.s*.12;if(r.y>LH){r.y=-r.l;r.x=Math.random()*LW;}});
        s.fog.forEach(f=>{f.x+=f.vx;f.y+=f.vy;if(f.x<-f.r)f.x=LW+f.r;if(f.x>LW+f.r)f.x=-f.r;if(f.y<-f.r)f.y=LH+f.r;if(f.y>LH+f.r)f.y=-f.r;});

        // Glitch
        s.glitchT-=0.016;
        if(s.glitchT<=0){s.glitch=Math.random()<.28;s.glitchT=.6+Math.random()*2.8;}else s.glitch=false;

        // Render
        const ctx=cv.getContext("2d");const mCtx=mmRef.current?.getContext("2d")??null;
        if(ctx){const dpr=window.devicePixelRatio||1;const cw=cv.width/dpr,ch=cv.height/dpr;const sc=Math.min(cw/LW,ch/LH);const ox=(cw-LW*sc)/2,oy=(ch-LH*sc)/2;ctx.clearRect(0,0,cv.width,cv.height);ctx.fillStyle="#080808";ctx.fillRect(0,0,cv.width,cv.height);ctx.save();ctx.scale(dpr,dpr);renderGame(ctx,mCtx,s,sc,ox,oy);ctx.restore();}

        frameRef.current++;
        if(frameRef.current%8===0)setHud({alert:s.alert,detected:s.detected,won:s.won,carrying:s.carrying});
      }
      rafRef.current=requestAnimationFrame(loop);
    };
    rafRef.current=requestAnimationFrame(loop);return()=>cancelAnimationFrame(rafRef.current);
  },[]);

  const restart=()=>{
    const s=stRef.current;
    s.px=55;s.py=440;s.cams=INIT_CAMS.map(c=>({...c}));
    s.alert=18;s.detected=false;s.won=false;s.t=0;
    s.carrying=false;s.photoX=PHOTO_ORIG_X;s.photoY=PHOTO_ORIG_Y;s.photoLiftAnim=0;
    s.rain=makeRain();s.fog=makeBlob();
    setHud({alert:18,detected:false,won:false,carrying:false});
    prevCarryingRef.current=false;
  };

  const al=hud.alert;
  const alertStatus=al<26?"NORMAL":al<51?"CAUTION":al<76?"ELEVATED":"CRITICAL";
  const alertColor=al<26?"#4CAF50":al<51?"#FFC107":al<76?"#FF9800":"#FF3B30";
  const objective=hud.carrying?"Deliver to Safehouse":"Retrieve the memory";

  return (
    <div className="relative w-full h-screen overflow-hidden" style={{background:"#080808"}}>
      <canvas ref={cvRef} className="absolute inset-0 w-full h-full" />
      <div className="absolute inset-0 pointer-events-none" style={{background:"repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(0,0,0,0.06) 3px,rgba(0,0,0,0.06) 4px)",zIndex:30}} />

      {/* ── TOP LEFT ── */}
      <div className="absolute top-5 left-5" style={{zIndex:40}}>
        <div className="border border-[rgba(255,59,48,0.2)] bg-black/75 p-3" style={{minWidth:230}}>
          <div className="flex items-center gap-2 pb-1.5 mb-1.5 border-b border-[rgba(255,59,48,0.1)]">
            <div className="w-1 h-1 bg-[#FF3B30]" style={{animation:"blink 2s ease-in-out infinite"}} />
            <span style={{...MONO,fontSize:"8px",letterSpacing:"0.3em",color:"rgba(255,59,48,0.6)",textTransform:"uppercase"}}>Mission 01</span>
          </div>
          <div style={{...COND,fontSize:"11px",letterSpacing:"0.12em",color:"rgba(255,255,255,0.85)",textTransform:"uppercase",fontWeight:700,marginBottom:8}}>
            Recover Family Photograph
          </div>
          <div className="flex items-start gap-3">
            <span style={{...MONO,fontSize:"7.5px",letterSpacing:"0.15em",color:"rgba(255,255,255,0.22)",textTransform:"uppercase",flexShrink:0}}>Objective</span>
            <span style={{...MONO,fontSize:"7.5px",letterSpacing:"0.1em",color:"rgba(255,255,255,0.52)",textTransform:"uppercase",transition:"all 0.5s ease"}}>{objective}</span>
          </div>
        </div>
      </div>

      {/* ── TOP RIGHT ── */}
      <div className="absolute top-5 right-5" style={{zIndex:40}}>
        <div className="border border-[rgba(255,59,48,0.2)] bg-black/75 p-3" style={{minWidth:210}}>
          <div style={{...MONO,fontSize:"8px",letterSpacing:"0.3em",color:"rgba(255,59,48,0.55)",textTransform:"uppercase",marginBottom:8}}>Surveillance Level</div>
          <div className="flex items-center gap-0.5 mb-1.5">
            {Array.from({length:20},(_,i)=>(<div key={i} style={{width:8,height:6,background:i<Math.round(al/5)?alertColor:"rgba(255,255,255,0.05)",border:`0.5px solid ${i<Math.round(al/5)?alertColor:"rgba(255,255,255,0.05)"}`}} />))}
          </div>
          <div className="flex items-baseline justify-between mb-2.5">
            <span style={{...MONO,fontSize:"22px",fontWeight:"bold",lineHeight:1,color:alertColor,transition:"color 0.5s"}}>{Math.round(al)}%</span>
            <span style={{...MONO,fontSize:"7px",color:"rgba(255,255,255,0.2)"}}>/ 100</span>
          </div>
          <div className="pt-1.5" style={{borderTop:"1px solid rgba(255,59,48,0.1)"}}>
            <div style={{...MONO,fontSize:"7.5px",letterSpacing:"0.22em",color:"rgba(255,255,255,0.22)",textTransform:"uppercase",marginBottom:4}}>Alert Status</div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full" style={{background:alertColor,animation:"blink 1.4s ease-in-out infinite"}} />
                <span style={{...MONO,fontSize:"11px",letterSpacing:"0.22em",fontWeight:"bold",textTransform:"uppercase",color:alertColor,transition:"color 0.5s"}}>{alertStatus}</span>
              </div>
              <span style={{...MONO,fontSize:"7px",color:"rgba(255,255,255,0.15)"}}>NW-4.12</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── BOTTOM LEFT: Memory Status ── */}
      <div className="absolute bottom-5 left-5" style={{zIndex:40}}>
        <div className="border border-[rgba(255,59,48,0.2)] bg-black/75 p-3" style={{minWidth:160}}>
          <div style={{...MONO,fontSize:"7.5px",letterSpacing:"0.25em",color:"rgba(255,255,255,0.22)",textTransform:"uppercase",marginBottom:8}}>Memory Status</div>
          <div className="flex items-center gap-2 mb-1.5">
            {hud.carrying
              ? <><div className="w-2 h-2 rounded-full bg-white/60" style={{animation:"blink 2s ease-in-out infinite"}} /><span style={{...COND,fontSize:"1rem",fontWeight:700,letterSpacing:"0.15em",color:"rgba(255,255,255,0.85)",textTransform:"uppercase"}}>CARRYING</span></>
              : <><div className="w-2 h-2 rounded-full border border-white/20" /><span style={{...COND,fontSize:"1rem",fontWeight:600,letterSpacing:"0.15em",color:"rgba(255,255,255,0.3)",textTransform:"uppercase"}}>EMPTY</span></>
            }
          </div>
          {hud.carrying&&<div style={{...MONO,fontSize:"7px",letterSpacing:"0.12em",color:"rgba(235,195,120,0.55)",textTransform:"uppercase"}}>Family Photograph</div>}
        </div>
      </div>

      {/* ── BOTTOM CENTER: Controls ── */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2" style={{zIndex:40}}>
        <div className="border border-[rgba(255,59,48,0.15)] bg-black/75 px-4 py-3 flex items-end gap-5">
          <div>
            <div style={{...MONO,fontSize:"7px",letterSpacing:"0.2em",color:"rgba(255,255,255,0.2)",textTransform:"uppercase",marginBottom:6}}>Movement</div>
            <div className="grid gap-0.5" style={{gridTemplateColumns:"repeat(3,17px)"}}>
              {["","W","","A","S","D"].map((k,i)=>(
                <div key={i} className="flex items-center justify-center" style={{width:17,height:15,background:k?"rgba(255,255,255,0.05)":"transparent",border:k?"0.5px solid rgba(255,255,255,0.1)":"none"}}>
                  {k&&<span style={{...MONO,fontSize:"7px",color:"rgba(255,255,255,0.4)"}}>{k}</span>}
                </div>
              ))}
            </div>
          </div>
          <div>
            <div style={{...MONO,fontSize:"7px",letterSpacing:"0.18em",color:"rgba(255,255,255,0.2)",textTransform:"uppercase",marginBottom:6}}>Walk Slowly</div>
            <div className="flex items-center justify-center" style={{width:44,height:15,background:"rgba(255,255,255,0.04)",border:"0.5px solid rgba(255,255,255,0.09)"}}>
              <span style={{...MONO,fontSize:"6.5px",color:"rgba(255,255,255,0.35)"}}>SHIFT</span>
            </div>
          </div>
          <div>
            <div style={{...MONO,fontSize:"7px",letterSpacing:"0.18em",color:"rgba(255,255,255,0.2)",textTransform:"uppercase",marginBottom:6}}>Pause</div>
            <div className="flex items-center justify-center" style={{width:34,height:15,background:"rgba(255,255,255,0.04)",border:"0.5px solid rgba(255,255,255,0.09)"}}>
              <span style={{...MONO,fontSize:"6.5px",color:"rgba(255,255,255,0.35)"}}>ESC</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── BOTTOM RIGHT: Minimap ── */}
      <div className="absolute bottom-5 right-5" style={{zIndex:40}}>
        <div className="border border-[rgba(255,59,48,0.2)] bg-black/75 p-2">
          <div className="flex items-center justify-between mb-1.5 px-0.5">
            <span style={{...MONO,fontSize:"7px",letterSpacing:"0.25em",color:"rgba(255,255,255,0.18)",textTransform:"uppercase"}}>Minimap</span>
            <span style={{...MONO,fontSize:"7px",letterSpacing:"0.2em",color:"rgba(255,59,48,0.35)"}}>SRV-GRID</span>
          </div>
          <canvas ref={mmRef} width={132} height={82} className="block" />
          <div className="flex items-center justify-between mt-1.5 px-0.5">
            <div className="flex items-center gap-2.5">
              {[
                {c:"bg-white/50",l:"YOU"},
                {c:"rounded-full",s:"rgba(0,200,80,0.65)",l:"SAFE"},
                {c:"bg-[#FF3B30]/55 rounded-full",l:"CAM"},
                {s:"rgba(235,195,120,0.6)",l:"MEM",round:true},
              ].map(({c,s,l,round},i)=>(
                <div key={i} className="flex items-center gap-1">
                  <div className={`w-1.5 h-1.5 ${c}${round?" rounded-full":""}`} style={s?{background:s,borderRadius:"50%"}:{}} />
                  <span style={{...MONO,fontSize:"6px",color:"rgba(255,255,255,0.25)",textTransform:"uppercase"}}>{l}</span>
                </div>
              ))}
            </div>
            <button onClick={()=>{pausedRef.current=!pausedRef.current;setPaused(p=>!p);}} className="hover:opacity-60 transition-opacity" style={{outline:"none",cursor:"pointer"}}>
              {paused?<span style={{...MONO,fontSize:"7px",color:"#FF3B30",letterSpacing:"0.15em"}}>▶ RESUME</span>:<span style={{...MONO,fontSize:"7px",color:"rgba(255,255,255,0.18)",letterSpacing:"0.15em"}}>⏸ PAUSE</span>}
            </button>
          </div>
        </div>
      </div>

      {/* ── ESC ── */}
      <div className="absolute top-5 left-1/2 -translate-x-1/2" style={{zIndex:40}}>
        <button onClick={onBack} style={{...MONO,fontSize:"8px",letterSpacing:"0.28em",color:"rgba(255,255,255,0.12)",textTransform:"uppercase",outline:"none",cursor:"pointer"}} className="hover:text-white/35 transition-colors">
          [ESC] Main Menu
        </button>
      </div>

      {/* ── PICKUP NOTIFICATION ── */}
      {showNotif&&(
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none" style={{zIndex:45,opacity:notifFading?0:1,transition:"opacity 0.8s ease",textAlign:"center"}}>
          <div style={{border:"1px solid rgba(255,59,48,0.35)",background:"rgba(0,0,0,0.88)",padding:"12px 28px",marginBottom:8}}>
            <div style={{...COND,fontSize:"1.1rem",fontWeight:900,letterSpacing:"0.25em",color:"rgba(255,255,255,0.9)",textTransform:"uppercase",marginBottom:4}}>
              Memory Retrieved
            </div>
            <div style={{...MONO,fontSize:"8px",letterSpacing:"0.2em",color:"rgba(255,59,48,0.75)",textTransform:"uppercase"}}>
              Archive Visibility Increased
            </div>
          </div>
          <div style={{...MONO,fontSize:"7px",letterSpacing:"0.18em",color:"rgba(255,255,255,0.2)",textTransform:"uppercase"}}>
            Surveillance network now tracking memory
          </div>
        </div>
      )}

      {/* ── DETECTED ── */}
      {hud.detected&&hud.alert>82&&!hud.won&&(
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none" style={{zIndex:45}}>
          <div style={{...COND,fontSize:"1.8rem",fontWeight:900,letterSpacing:"0.25em",textTransform:"uppercase",color:"#FF3B30",animation:"blink 0.45s ease-in-out infinite",textShadow:"0 0 30px rgba(255,59,48,0.8)"}}>DETECTED</div>
        </div>
      )}

      {/* ── WIN OVERLAY (while transition loads) ── */}
      {hud.won&&(
        <div className="absolute inset-0 flex items-center justify-center" style={{zIndex:50,background:"rgba(0,12,0,0.82)"}}>
          <div style={{border:"1px solid rgba(0,200,80,0.35)",background:"rgba(0,0,0,0.92)",padding:"40px",maxWidth:400,textAlign:"center"}}>
            <div style={{...MONO,fontSize:"9px",letterSpacing:"0.45em",color:"rgba(0,200,80,0.55)",textTransform:"uppercase",marginBottom:12}}>Mission Complete</div>
            <div style={{...COND,fontSize:"2.8rem",fontWeight:900,letterSpacing:"0.06em",textTransform:"uppercase",color:"white",textShadow:"0 0 40px rgba(0,200,80,0.3)"}}>Memory Secured</div>
            <div style={{height:1,background:"rgba(0,200,80,0.2)",margin:"16px 0"}} />
            <div style={{...MONO,fontSize:"9px",letterSpacing:"0.12em",color:"rgba(0,200,80,0.55)",lineHeight:1.75,marginBottom:24}}>
              The photograph has been hidden from surveillance.<br/>The archive cannot find what it cannot see.
            </div>
            <div className="flex gap-4 justify-center">
              <button onClick={restart} style={{...MONO,fontSize:"8.5px",letterSpacing:"0.3em",textTransform:"uppercase",color:"rgba(0,200,80,0.65)",border:"1px solid rgba(0,200,80,0.3)",padding:"8px 20px",outline:"none",cursor:"pointer",background:"transparent"}} className="hover:border-[rgba(0,200,80,0.65)] transition-colors">Play Again</button>
              <button onClick={onBack} style={{...MONO,fontSize:"8.5px",letterSpacing:"0.3em",textTransform:"uppercase",color:"rgba(255,255,255,0.28)",border:"1px solid rgba(255,255,255,0.08)",padding:"8px 20px",outline:"none",cursor:"pointer",background:"transparent"}} className="hover:text-white/50 transition-colors">Main Menu</button>
            </div>
          </div>
        </div>
      )}

      {/* ── PAUSED ── */}
      {paused&&(
        <div className="absolute inset-0 flex items-center justify-center" style={{zIndex:50,background:"rgba(0,0,0,0.65)"}}>
          <div style={{border:"1px solid rgba(255,59,48,0.25)",background:"rgba(0,0,0,0.92)",padding:"32px 48px",textAlign:"center"}}>
            <div style={{...MONO,fontSize:"9px",letterSpacing:"0.4em",color:"rgba(255,59,48,0.45)",textTransform:"uppercase",marginBottom:8}}>System Paused</div>
            <div style={{...COND,fontSize:"2rem",fontWeight:900,letterSpacing:"0.08em",textTransform:"uppercase",color:"white",marginBottom:20}}>Operation Suspended</div>
            <div className="flex gap-4 justify-center">
              <button onClick={()=>{pausedRef.current=false;setPaused(false);}} style={{...MONO,fontSize:"8.5px",letterSpacing:"0.3em",textTransform:"uppercase",color:"rgba(255,59,48,0.65)",border:"1px solid rgba(255,59,48,0.3)",padding:"8px 24px",outline:"none",cursor:"pointer",background:"transparent"}} className="hover:border-[rgba(255,59,48,0.65)] transition-colors">Resume</button>
              <button onClick={onBack} style={{...MONO,fontSize:"8.5px",letterSpacing:"0.3em",textTransform:"uppercase",color:"rgba(255,255,255,0.28)",border:"1px solid rgba(255,255,255,0.08)",padding:"8px 24px",outline:"none",cursor:"pointer",background:"transparent"}} className="hover:text-white/50 transition-colors">Exit</button>
            </div>
          </div>
        </div>
      )}

      <CornerBrackets />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// SETTINGS SCREEN
// ═══════════════════════════════════════════════════════════════════════════════

type SettingsState={brightness:number;interfaceNoise:boolean;crtScanlines:boolean;motionBlur:boolean;masterVolume:number;ambientNoise:boolean;sysAnnounce:boolean;alarmVolume:number;subtitleSize:string;highContrast:boolean;reduceGlitch:boolean};
function SegBar({value,max=8,onChange}:{value:number;max?:number;onChange:(v:number)=>void}){return(<div className="flex items-center gap-0.5">{Array.from({length:max},(_,i)=>(<button key={i} onClick={()=>onChange(i+1)} className="transition-all duration-100 hover:scale-110" style={{width:13,height:9,background:i<value?"#FF3B30":"transparent",border:`0.5px solid ${i<value?"#FF3B30":"rgba(255,59,48,0.2)"}`,outline:"none",cursor:"pointer"}} />))}<span className="ml-1.5 text-[8px] text-white/25" style={MONO}>{value}/{max}</span></div>);}
function Toggle({value,onChange}:{value:boolean;onChange:(v:boolean)=>void}){return(<button onClick={()=>onChange(!value)} className="flex items-center gap-2 transition-all duration-150" style={{outline:"none",cursor:"pointer"}}><div className="relative" style={{width:30,height:13,border:`1px solid ${value?"#FF3B30":"rgba(255,255,255,0.12)"}`,background:value?"rgba(255,59,48,0.1)":"transparent",transition:"all 0.15s"}}><div style={{position:"absolute",top:2,left:value?"calc(100% - 11px)":2,width:7,height:7,background:value?"#FF3B30":"rgba(255,255,255,0.2)",transition:"all 0.15s"}} /></div><span className="text-[9px] tracking-[0.2em] uppercase" style={{...MONO,color:value?"#FF3B30":"rgba(255,255,255,0.2)",transition:"color 0.15s"}}>{value?"ON":"OFF"}</span></button>);}
function CycleSel({options,value,onChange}:{options:string[];value:string;onChange:(v:string)=>void}){const i=options.indexOf(value);return(<div className="flex items-center gap-1.5"><button onClick={()=>onChange(options[(i-1+options.length)%options.length])} className="text-white/25 hover:text-[#FF3B30] transition-colors" style={{...MONO,fontSize:"0.65rem",outline:"none"}}>◀</button><span className="text-[9px] tracking-[0.2em] uppercase text-white/60 min-w-[56px] text-center" style={MONO}>{value}</span><button onClick={()=>onChange(options[(i+1)%options.length])} className="text-white/25 hover:text-[#FF3B30] transition-colors" style={{...MONO,fontSize:"0.65rem",outline:"none"}}>▶</button></div>);}
function SRow({label,sub,children}:{label:string;sub?:string;children:React.ReactNode}){return(<div className="flex items-center justify-between py-2.5 group" style={{borderBottom:"1px solid rgba(255,255,255,0.04)"}}><div><div className="text-[10.5px] tracking-[0.15em] uppercase text-white/55 group-hover:text-white/75 transition-colors" style={COND}>{label}</div>{sub&&<div className="text-[7px] tracking-wider text-white/18 mt-0.5" style={MONO}>{sub}</div>}</div><div className="ml-6">{children}</div></div>);}
function SGrp({title,code,children}:{title:string;code:string;children:React.ReactNode}){return(<div className="mb-5"><div className="flex items-center gap-2.5 mb-1 pb-1" style={{borderBottom:"1px solid rgba(255,59,48,0.18)"}}><div className="w-1 h-3 bg-[#FF3B30]" /><span className="text-[10px] tracking-[0.28em] uppercase text-[#FF3B30]" style={MONO}>{title}</span><div className="flex-1 h-px" style={{background:"rgba(255,59,48,0.06)"}} /><span className="text-[7.5px] tracking-widest text-white/12" style={MONO}>{code}</span></div>{children}</div>);}

function SettingsScreen({ onBack }:{ onBack:()=>void }) {
  const clock=useClock();
  const [cfg,setCfg]=useState<SettingsState>({brightness:5,interfaceNoise:true,crtScanlines:true,motionBlur:false,masterVolume:6,ambientNoise:true,sysAnnounce:true,alarmVolume:7,subtitleSize:"Medium",highContrast:false,reduceGlitch:false});
  const [saved,setSaved]=useState(false);
  const set=<K extends keyof SettingsState>(k:K,v:SettingsState[K])=>{setCfg(p=>({...p,[k]:v}));setSaved(false);};
  return (
    <div className="relative w-full h-screen overflow-hidden" style={{background:"#060606",fontFamily:"'Barlow',sans-serif"}}>
      <SceneBackground dim /><GridOverlay /><ScanLines /><NoiseOverlay />
      <div className="scan-bar absolute left-0 right-0 pointer-events-none" style={{height:"1px",background:"linear-gradient(to right,transparent,rgba(255,59,48,0.25),transparent)",zIndex:25}} />
      {saved&&<div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none" style={{zIndex:50,animation:"saveFlash 2.2s ease forwards"}}><div className="px-6 py-3 border border-[#FF3B30]/55 bg-black/92"><span className="text-[10px] tracking-[0.35em] uppercase text-[#FF3B30]" style={MONO}>Configuration Saved</span></div></div>}
      <div className="relative h-full flex flex-col" style={{zIndex:20,padding:"clamp(1.5rem,2.5vw,2rem)"}}>
        <div className="flex items-end justify-between pb-3 mb-4" style={{borderTop:"1px solid rgba(255,255,255,0.12)"}}>
          <div className="pt-1"><div className="flex items-center gap-2.5 mb-0.5"><div className="w-1.5 h-1.5 bg-[#FF3B30]" style={{animation:"blink 2s ease-in-out infinite"}} /><span className="text-[8.5px] tracking-[0.35em] uppercase text-white/28" style={MONO}>System Configuration</span></div><h1 className="text-white leading-none uppercase" style={{...COND,fontSize:"clamp(2rem,4vw,3rem)",fontWeight:900,letterSpacing:"0.06em"}}>Settings</h1></div>
          <div className="text-right"><div className="text-[8px] tracking-[0.3em] text-white/18 uppercase mb-1" style={MONO}>Classified</div><div className="text-[8px] tracking-widest text-[#FF3B30]/38" style={MONO}>Level 5 // HTM-2047</div></div>
        </div>
        <div className="flex-1 overflow-y-auto pr-1" style={{scrollbarWidth:"none"}}>
          <div className="grid gap-x-8" style={{gridTemplateColumns:"repeat(auto-fit,minmax(255px,1fr))"}}>
            <SGrp title="Display" code="MOD-DSP-01"><SRow label="Brightness" sub="PARAM // ENV-LUX"><SegBar value={cfg.brightness} onChange={v=>set("brightness",v)} /></SRow><SRow label="Interface Noise" sub="TEXTURE // OVERLAY"><Toggle value={cfg.interfaceNoise} onChange={v=>set("interfaceNoise",v)} /></SRow><SRow label="CRT Scanlines" sub="VISUAL // FILTER"><Toggle value={cfg.crtScanlines} onChange={v=>set("crtScanlines",v)} /></SRow><SRow label="Motion Blur" sub="RENDER // POST"><Toggle value={cfg.motionBlur} onChange={v=>set("motionBlur",v)} /></SRow></SGrp>
            <SGrp title="Audio" code="MOD-AUD-02"><SRow label="Master Volume" sub="CHANNEL // MAIN-OUT"><SegBar value={cfg.masterVolume} onChange={v=>set("masterVolume",v)} /></SRow><SRow label="Ambient Noise" sub="CHANNEL // ENV"><Toggle value={cfg.ambientNoise} onChange={v=>set("ambientNoise",v)} /></SRow><SRow label="System Announcements" sub="CHANNEL // BROADCAST"><Toggle value={cfg.sysAnnounce} onChange={v=>set("sysAnnounce",v)} /></SRow><SRow label="Alarm Volume" sub="CHANNEL // ALERT"><SegBar value={cfg.alarmVolume} onChange={v=>set("alarmVolume",v)} /></SRow></SGrp>
            <SGrp title="Accessibility" code="MOD-ACC-03"><SRow label="Subtitle Size" sub="TEXT // CAPTION"><CycleSel options={["Small","Medium","Large","X-Large"]} value={cfg.subtitleSize} onChange={v=>set("subtitleSize",v)} /></SRow><SRow label="High Contrast UI" sub="VISUAL // CONTRAST"><Toggle value={cfg.highContrast} onChange={v=>set("highContrast",v)} /></SRow><SRow label="Reduce Screen Glitch" sub="EFFECT // SUPPRESS"><Toggle value={cfg.reduceGlitch} onChange={v=>set("reduceGlitch",v)} /></SRow></SGrp>
          </div>
          <div className="flex items-center gap-4 mt-3 opacity-25"><div className="h-px flex-1 bg-white/10" /><div className="flex items-end gap-0" style={{height:18}}>{Array.from({length:38},(_,i)=>({w:[1,1,2,1,3,1,2,2][i%8],g:[2,1,2,3,1,2,1,2][i%8]})).map((b,i)=>(<div key={i} style={{width:b.w,height:i%5===0?18:12,background:"white",marginRight:b.g}} />))}</div><span className="text-[7px] tracking-widest text-white/20" style={MONO}>HTM-2047-CFG</span><div className="h-px flex-1 bg-white/10" /></div>
        </div>
        <div className="flex items-end justify-between pt-3 mt-1" style={{borderTop:"1px solid rgba(255,255,255,0.07)"}}>
          <button onClick={onBack} className="flex items-center gap-2.5 group transition-all duration-100" style={{outline:"none",cursor:"pointer"}}><span className="text-white/22 group-hover:text-[#FF3B30] transition-colors" style={{...MONO,fontSize:"0.6rem"}}>◀</span><span className="tracking-[0.2em] uppercase text-white/32 group-hover:text-white/65 transition-colors" style={{...COND,fontSize:"clamp(0.7rem,1.2vw,0.85rem)",fontWeight:600}}>Return to Main Menu</span></button>
          <button onClick={()=>{setSaved(true);setTimeout(()=>setSaved(false),2200);}} className="flex items-center gap-2 group transition-all duration-100 px-4 py-2" style={{outline:"none",cursor:"pointer",border:"1px solid rgba(255,59,48,0.28)",background:"rgba(255,59,48,0.05)"}}><span className="text-[8.5px] tracking-[0.25em] uppercase text-[#FF3B30]/65 group-hover:text-[#FF3B30] transition-colors" style={MONO}>Apply Configuration</span></button>
          <div className="text-right"><div className="text-[8.5px] tracking-[0.18em] text-white/18 uppercase mb-0.5" style={MONO}>System Version</div><div className="text-[10px] tracking-[0.14em] text-white/42 uppercase" style={MONO}>Archive OS v4.12</div><div className="flex items-center justify-end gap-1.5 mt-1.5"><span className="text-[7.5px] tracking-widest text-white/18 uppercase" style={MONO}>Status</span><span className="text-[7.5px] tracking-widest text-[#FF3B30] uppercase" style={MONO}>Monitoring Active</span><div className="w-1.5 h-1.5 rounded-full bg-[#FF3B30]" style={{animation:"blink 1.4s ease-in-out infinite"}} /></div><div className="mt-1 text-[7px] tracking-widest text-white/10" style={MONO}>{clock} // NODE 44.227.18.3</div></div>
        </div>
      </div>
      <CornerBrackets />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN MENU
// ═══════════════════════════════════════════════════════════════════════════════

const MENU_ITEMS=[{id:"start-operation",label:"Start Operation"},{id:"continue",label:"Continue"},{id:"archive",label:"Archive"},{id:"settings",label:"Settings"},{id:"op-briefing",label:"Operation Briefing"}];

function MainMenu({ onNavigate }:{ onNavigate:(s:string)=>void }) {
  const [selected,setSelected]=useState("new-game");
  const [hovered,setHovered]=useState<string|null>(null);
  const clock=useClock();
  const pick=(id:string)=>{setSelected(id);if(id==="start-operation"||id==="settings"||id==="op-briefing")setTimeout(()=>onNavigate(id),120);};
  return (
    <div className="relative w-full h-screen overflow-hidden" style={{background:"#060606",fontFamily:"'Barlow',sans-serif"}}>
      <SceneBackground /><ScanLines /><NoiseOverlay />
      <div className="scan-bar absolute left-0 right-0 pointer-events-none" style={{height:"1px",background:"linear-gradient(to right,transparent,rgba(255,59,48,0.25),transparent)",zIndex:25}} />
      <div className="relative h-full flex flex-col" style={{zIndex:20,maxWidth:520,padding:"clamp(1.5rem,3vw,2.5rem)"}}>
        <div className="pt-1 pb-3 mb-auto" style={{borderTop:"1px solid rgba(255,255,255,0.12)"}}><span className="text-white/48 tracking-[0.25em] uppercase" style={{...MONO,fontSize:"0.63rem"}}>1. Main Menu</span></div>
        <div style={{marginBottom:"clamp(1.5rem,4vh,2.5rem)"}}><GlitchTitle>{"HIDE\nTHE MEMORY"}</GlitchTitle><p className="mt-4 text-white/38" style={{fontFamily:"'Barlow',sans-serif",fontWeight:300,fontSize:"clamp(0.75rem,1.4vw,0.875rem)",lineHeight:1.55,letterSpacing:"0.02em"}}>Some memories<br />should never be found.</p></div>
        <nav className="mb-auto"><ul>{MENU_ITEMS.map((item,idx)=>{const isActive=selected===item.id,isHov=hovered===item.id,isDis=item.id==="continue"||item.id==="archive";return(<li key={item.id} style={{animation:`fadeSlideIn 0.5s ease ${0.05+idx*0.1}s both`}}><button onClick={()=>!isDis&&pick(item.id)} onMouseEnter={()=>setHovered(item.id)} onMouseLeave={()=>setHovered(null)} className="relative w-full text-left py-2 transition-all duration-100" style={{outline:"none",cursor:isDis?"default":"pointer"}}>{isActive&&<div className="absolute left-0 top-0 bottom-0 w-0.5 bg-white" style={{opacity:0.9}} />}<span className="block pl-4 tracking-[0.2em] uppercase transition-all duration-100" style={{...COND,fontSize:"clamp(0.8rem,1.6vw,1rem)",fontWeight:isActive?700:400,color:isDis?"rgba(255,255,255,0.16)":isActive?"#ffffff":isHov?"rgba(255,255,255,0.68)":"rgba(255,255,255,0.3)"}}>{item.label}</span>{isDis&&<span className="absolute right-0 top-1/2 -translate-y-1/2 text-[7.5px] tracking-widest text-white/13 pr-2" style={MONO}>LOCKED</span>}</button></li>);})}</ul></nav>
        <div className="pb-2">
          <div className="flex items-center gap-2 mb-1"><div className="w-1.5 h-1.5 rounded-full bg-[#FF3B30]" style={{animation:"blink 1.8s ease-in-out infinite"}} /><span className="text-[8.5px] tracking-[0.2em] text-white/28 uppercase" style={MONO}>System Status</span></div>
          <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-[#FF3B30]" /><span className="text-[10px] tracking-[0.25em] text-[#FF3B30] uppercase font-bold" style={MONO}>Archive Active</span><div className="w-1.5 h-1.5 rounded-full bg-[#FF3B30]" style={{animation:"blink 1.2s ease-in-out infinite"}} /></div>
          <div className="mt-1.5 text-[7.5px] tracking-widest text-white/10" style={MONO}>{clock} // NODE 44.227.18.3</div>
        </div>
      </div>
      <div className="absolute top-6 right-6 text-right pointer-events-none" style={{zIndex:20}}><div className="text-[7.5px] tracking-[0.3em] text-white/18 uppercase mb-1" style={MONO}>Classified</div><div className="text-[7.5px] tracking-widest text-[#FF3B30]/38" style={MONO}>Level 5 // HTM-2047</div></div>
      <div className="absolute bottom-5 right-6 text-right pointer-events-none" style={{zIndex:20}}><div className="text-[7px] tracking-[0.2em] text-white/8 uppercase" style={MONO}>Build 2047.06.27</div></div>
      <CornerBrackets />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ROOT
// ═══════════════════════════════════════════════════════════════════════════════

export default function App() {
  const [screen,setScreen]=useState<"menu"|"dossier"|"briefing"|"settings"|"gameplay"|"init"|"complete">("menu");
  const [fading,setFading]=useState(false);
  const go=(target:"menu"|"dossier"|"briefing"|"settings"|"gameplay"|"init"|"complete")=>{setFading(true);setTimeout(()=>{setScreen(target);setFading(false);},200);};
  const handleNav=(id:string)=>{ if(id==="start-operation")go("dossier"); else if(id==="op-briefing")go("briefing"); else if(id==="settings")go("settings"); };
  return (
    <>
      <style>{`
        @keyframes blink{0%,100%{opacity:1}50%{opacity:0}}
        @keyframes fadeSlideIn{from{opacity:0;transform:translateX(-12px)}to{opacity:1;transform:translateX(0)}}
        @keyframes scanPass{0%{top:-2px;opacity:0}5%{opacity:1}95%{opacity:1}100%{top:100%;opacity:0}}
        @keyframes saveFlash{0%{opacity:0;transform:translate(-50%,-50%) scale(0.95)}10%{opacity:1;transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0}}
        @keyframes terminalFadeIn{from{opacity:0}to{opacity:1}}
        @keyframes missionFadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
        @keyframes dustFloat{0%{transform:translateY(0);opacity:0}15%{opacity:1}85%{opacity:1}100%{transform:translateY(-48px);opacity:0}}
        .scan-bar{animation:scanPass 10s linear infinite}
        ::-webkit-scrollbar{display:none}
      `}</style>
      <div style={{opacity:fading?0:1,transition:"opacity 0.2s ease"}}>
        {screen==="menu"     && <MainMenu      onNavigate={handleNav} />}
        {screen==="dossier"  && <DossierScreen  onStart={()=>go("init")} onBack={()=>go("menu")} />}
        {screen==="briefing" && <BriefingScreen onStart={()=>go("gameplay")} onBack={()=>go("menu")} />}
        {screen==="init"     && <MissionInitScreen onComplete={()=>go("gameplay")} onCancel={()=>go("menu")} />}
        {screen==="gameplay" && <GameplayScreen onBack={()=>go("menu")} onWin={()=>go("complete")} />}
        {screen==="complete" && <MissionCompleteScreen onContinue={()=>go("menu")} />}
        {screen==="settings" && <SettingsScreen onBack={()=>go("menu")} />}
      </div>
    </>
  );
}
