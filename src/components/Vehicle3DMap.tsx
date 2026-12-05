import React, { useEffect, useRef, useState } from 'react';
import './Vehicle3DMap.css';

type SystemId = 'engine' | 'transmission' | 'chassis' | 'electrical';
const systems: { id: SystemId; label: string; detail: string }[] = [
  { id: 'engine', label: 'ENGINE & COOLING', detail: 'Engine block · turbo · cooling circuit' },
  { id: 'transmission', label: 'TRANSMISSION', detail: 'Gearbox · clutch · differential' },
  { id: 'chassis', label: 'CHASSIS & BRAKES', detail: 'Suspension · steering · braking' },
  { id: 'electrical', label: 'ELECTRICAL', detail: 'Battery · ECU · sensors · wiring' },
];

export default function Vehicle3DMap({ brand = 'Vehicle', model = '3D Explorer', year = '', onSystemSelect }: { brand?: string; model?: string; year?: string; onSystemSelect?: (id: SystemId) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hovered, setHovered] = useState<SystemId | null>(null);
  const [selected, setSelected] = useState<SystemId | null>(null);
  const [rotation, setRotation] = useState(0);
  const [exploded, setExploded] = useState(false);
  const drag = useRef<{ x: number; rotation: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 1000, h = 620;
    canvas.width = w * dpr; canvas.height = h * dpr; ctx.scale(dpr, dpr);
    const cx = 500, cy = 320, angle = rotation * .008, zoom = selected ? 1.12 : 1;
    const p = (x: number, y: number, z = 0) => {
      const rx = x * Math.cos(angle) - y * Math.sin(angle);
      const ry = x * Math.sin(angle) + y * Math.cos(angle);
      return { x: cx + rx * zoom, y: cy + (ry * .48 - z) * zoom };
    };
    const poly = (pts: {x:number;y:number}[], fill: string, stroke = '#477d91', line = 2) => {
      ctx.beginPath(); pts.forEach((v,i)=>i?ctx.lineTo(v.x,v.y):ctx.moveTo(v.x,v.y)); ctx.closePath();
      ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke();
    };
    ctx.clearRect(0,0,w,h);ctx.fillStyle='#07111d';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='rgba(40,135,165,.13)';ctx.lineWidth=1;
    for(let x=0;x<w;x+=36){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
    for(let y=0;y<h;y+=36){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    ctx.beginPath();ctx.ellipse(cx,cy+68,280,105,-.08,0,Math.PI*2);ctx.fillStyle='#0007';ctx.fill();
    poly([p(-250,-42),p(-205,-120),p(145,-120),p(255,-30),p(225,92),p(-190,105)],'#172d3d','#70c9e4',3);
    poly([p(-215,-5,-10),p(205,-5,-10),p(225,65,-10),p(-200,75,-10)],'#0a1722','#315b70');
    poly([p(-112,-104,68),p(92,-104,68),p(157,-40,68),p(-145,-40,68)],'rgba(40,113,143,.65)','#64c9e8',2);
    poly([p(-95,-95,70),p(-8,-95,70),p(-8,-48,70),p(-125,-48,70)],'#071724','#397d99',1);
    poly([p(4,-95,70),p(84,-95,70),p(140,-48,70),p(4,-48,70)],'#071724','#397d99',1);
    for(const [x,y] of [[-175,-75],[175,-75],[-175,72],[175,72]]){
      const q=p(x,y);ctx.beginPath();ctx.ellipse(q.x,q.y,27,42,-.12+angle*.2,0,Math.PI*2);ctx.fillStyle='#03070c';ctx.fill();ctx.strokeStyle='#7799a8';ctx.lineWidth=3;ctx.stroke();
      ctx.beginPath();ctx.ellipse(q.x,q.y,13,25,-.12+angle*.2,0,Math.PI*2);ctx.strokeStyle='#385c6b';ctx.lineWidth=2;ctx.stroke();
    }
    const offsets: Record<SystemId,[number,number]> = {
      engine: exploded&&selected==='engine'?[0,-110]:[0,0],
      transmission: exploded&&selected==='transmission'?[0,90]:[0,0],
      chassis: exploded&&selected==='chassis'?[0,130]:[0,0],
      electrical: exploded&&selected==='electrical'?[-85,-120]:[0,0]
    };
    systems.forEach(s=>{
      const [dx,dy]=offsets[s.id];
      const coords=s.id==='engine'?[[-92,-58,48],[30,-58,48],[62,-18,48],[-60,-18,48]]
        :s.id==='transmission'?[[-40,-8,32],[90,-8,32],[112,28,32],[-20,28,32]]
        :s.id==='chassis'?[[-170,-90,12],[170,-90,12],[190,80,12],[-190,80,12]]
        :[[-125,-80,58],[-65,-80,58],[-55,-35,58],[-135,-35,58]];
      const pts=coords.map(([x,y,z])=>p(x+dx,y+dy,z));
      const active=hovered===s.id||selected===s.id;
      poly(pts,selected===s.id?'rgba(255,145,35,.88)':hovered===s.id?'rgba(239,55,65,.86)':'rgba(20,135,175,.25)',active?'#ffb15c':'rgba(83,194,226,.8)',active?3:1.5);
    });
    ctx.font='12px ui-monospace,monospace';ctx.fillStyle='#75bcd0';ctx.fillText('TUNCAR / INTERACTIVE VEHICLE SYSTEMS',32,34);
    ctx.fillStyle='#527f91';ctx.fillText('DRAG TO ROTATE  ·  HOVER TO INSPECT  ·  CLICK TO EXPLODE',32,h-26);
  },[hovered,selected,rotation,exploded]);

  const hit = (e: React.MouseEvent<HTMLCanvasElement>): SystemId|null => {
    const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*1000,y=(e.clientY-r.top)/r.height*620;
    if(x>390&&x<535&&y>205&&y<310)return 'engine';
    if(x>470&&x<650&&y>290&&y<390)return 'transmission';
    if(x>290&&x<710&&y>350&&y<505)return 'chassis';
    if(x>350&&x<455&&y>180&&y<270)return 'electrical';
    return null;
  };
  const active=systems.find(s=>s.id===selected);
  return <section className="v3d-shell">
    <header className="v3d-topline"><div><span className="v3d-kicker">TUNCAR / DIGITAL TWIN</span><h2>{brand} {model} {year}</h2><p>Interactive subsystem explorer · Concept prototype</p></div><span className="v3d-live">● 3D LAB</span></header>
    <div className="v3d-stage"><canvas ref={canvasRef} className="v3d-canvas" aria-label="Interactive isometric vehicle model"
      onPointerDown={e=>{drag.current={x:e.clientX,rotation};e.currentTarget.setPointerCapture(e.pointerId);}}
      onPointerMove={e=>{if(drag.current){setRotation(drag.current.rotation+(e.clientX-drag.current.x));return;}setHovered(hit(e));}}
      onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}
      onClick={e=>{const id=hit(e);if(id){setSelected(id);setExploded(true);onSystemSelect?.(id);}}}
      onPointerLeave={()=>{if(!drag.current)setHovered(null);}}/>
      <div className="v3d-hint">↔ DRAG TO ROTATE <span>·</span> HOVER / CLICK A SYSTEM</div>
      {active&&<div className="v3d-selection"><span>SELECTED SUBSYSTEM</span><strong>{active.label}</strong><small>{active.detail}</small><button onClick={()=>{setSelected(null);setExploded(false);}}>← BACK TO VEHICLE</button></div>}
    </div>
    <nav className="v3d-system-row">{systems.map(s=><button key={s.id} className={selected===s.id?'chosen':''} onMouseEnter={()=>setHovered(s.id)} onMouseLeave={()=>setHovered(null)} onClick={()=>{setSelected(s.id);setExploded(true);onSystemSelect?.(s.id);}}><i/>{s.label}<span>↗</span></button>)}</nav>
    <footer className="v3d-footnote">Prototype geometry for interaction testing — not yet an OEM-accurate vehicle assembly.</footer>
  </section>;
}