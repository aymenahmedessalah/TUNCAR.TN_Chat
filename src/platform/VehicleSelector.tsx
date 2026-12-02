import { useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Search } from 'lucide-react';

export type Vehicle = { id:string; make:string; model:string; years:string; category:string; image:string };
export const vehicleOptions:Vehicle[] = [
{id:'golf7',make:'Volkswagen',model:'Golf VII',years:'2013–2020',category:'Hatchback',image:'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1100&q=85'},
{id:'golf6',make:'Volkswagen',model:'Golf VI',years:'2008–2013',category:'Hatchback',image:'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1100&q=85'},
{id:'clio4',make:'Renault',model:'Clio IV',years:'2012–2019',category:'Hatchback',image:'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1100&q=85'},
{id:'208',make:'Peugeot',model:'208',years:'2012–2019',category:'Hatchback',image:'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1100&q=85'},
{id:'megane3',make:'Renault',model:'Mégane III',years:'2008–2016',category:'Compact',image:'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1100&q=85'},
{id:'i20',make:'Hyundai',model:'i20',years:'2014–2020',category:'Hatchback',image:'https://images.unsplash.com/photo-1542362567-b07e54358753?auto=format&fit=crop&w=1100&q=85'},
{id:'logan',make:'Dacia',model:'Logan',years:'2012–2020',category:'Sedan',image:'https://images.unsplash.com/photo-1507136566006-cfc505b114fc?auto=format&fit=crop&w=1100&q=85'},
{id:'bmw3',make:'BMW',model:'3 Series',years:'2012–2018',category:'Sedan',image:'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1100&q=85'}
];

export default function VehicleSelector({onSelect, selectedId}:{onSelect:(v:Vehicle)=>void;selectedId?:string}) {
 const rail=useRef<HTMLDivElement>(null); const [query,setQuery]=useState(''); const [make,setMake]=useState('all');
 const list=useMemo(()=>vehicleOptions.filter(v=>(make==='all'||v.make===make)&&(!query||[v.make,v.model,v.years].some(x=>x.toLowerCase().includes(query.toLowerCase())))),[make,query]);
 const move=(n:number)=>rail.current?.scrollBy({left:n*330,behavior:'smooth'});
 return <section className="garage-section">
  <div className="garage-heading"><div><span className="garage-kicker">TUNCAR GARAGE · STEP 01</span><h2>Choose your car</h2><p>Pick your vehicle first. We’ll keep the parts catalogue focused and easy to navigate.</p></div><div className="garage-controls"><label className="garage-search"><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search make or model"/></label><select value={make} onChange={e=>setMake(e.target.value)} aria-label="Filter by make"><option value="all">All makes</option>{Array.from(new Set(vehicleOptions.map(v=>v.make))).map(m=><option key={m}>{m}</option>)}</select></div></div>
  <div className="garage-rail-header"><span>{list.length} vehicles</span><div><button onClick={()=>move(-1)} aria-label="Previous cars"><ChevronLeft size={18}/></button><button onClick={()=>move(1)} aria-label="Next cars"><ChevronRight size={18}/></button></div></div>
  <div className="garage-rail" ref={rail} onWheel={e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.currentTarget.scrollLeft+=e.deltaY;e.preventDefault();}}}>{list.map(v=><button key={v.id} className={'garage-car '+(selectedId===v.id?'selected':'')} onClick={()=>onSelect(v)}><div className="garage-car-image" style={{backgroundImage:'linear-gradient(0deg,rgba(7,18,22,.88),rgba(7,18,22,.02) 78%),url('+v.image+')'}}><span>{v.years}</span><div><small>{v.make}</small><strong>{v.model}</strong></div></div><div className="garage-car-meta"><span>{v.category}</span><b>{selectedId===v.id?'Selected':'Choose car'} <ArrowRight size={13}/></b></div></button>)}</div>
  <div className="garage-hint">Swipe or drag horizontally on touchscreens · Use your mouse wheel or arrows on desktop</div>
 </section>;
}
