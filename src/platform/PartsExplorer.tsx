import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, Info, Search } from 'lucide-react';
import type { Vehicle } from './VehicleSelector';

type Component={id:string;name:string;ref:string;description:string};
type Subsystem={id:string;name:string;description:string;components:Component[]};
type PartNode={id:string;name:string;description:string;children:Subsystem[]};
const systems:PartNode[]=[
 {id:'engine',name:'Engine',description:'Engine assembly, lubrication, cooling and air intake.',children:[
  {id:'cooling',name:'Cooling system',description:'Coolant circulation and engine temperature control.',components:[{id:'water-pump',name:'Water pump',ref:'03C 121 004 J',description:'Circulates coolant through the engine and radiator.'},{id:'thermostat',name:'Thermostat',ref:'03C 121 110',description:'Controls coolant flow according to temperature.'},{id:'radiator',name:'Radiator',ref:'Sample reference',description:'Transfers heat from engine coolant to ambient air.'}]},
  {id:'air-intake',name:'Air intake',description:'Air filtration and intake path.',components:[{id:'air-filter',name:'Air filter',ref:'03C 129 620',description:'Filters incoming air.'},{id:'intake-manifold',name:'Intake manifold',ref:'Sample reference',description:'Distributes intake air to cylinders.'}]},
  {id:'engine-mounting',name:'Engine mounting',description:'Mounts and supports the engine assembly.',components:[{id:'engine-mount-right',name:'Right engine mount',ref:'5K0 199 262',description:'Supports the engine and isolates vibration.'}]},
  {id:'lubrication',name:'Lubrication',description:'Oil circulation and filtration.',components:[{id:'oil-filter',name:'Oil filter',ref:'03C 115 561 H',description:'Removes contaminants from engine oil.'}]}
 ]},
 {id:'brakes',name:'Braking system',description:'Hydraulic and friction components for vehicle braking.',children:[
  {id:'front-brakes',name:'Front brakes',description:'Front axle discs, pads and calipers.',components:[{id:'brake-discs',name:'Front brake discs',ref:'5K0 615 301',description:'Friction discs for the front axle.'},{id:'brake-pads',name:'Brake pads',ref:'Sample reference',description:'Friction material pressed against the disc.'}]},
  {id:'rear-brakes',name:'Rear brakes',description:'Rear axle braking components.',components:[{id:'rear-discs',name:'Rear brake discs',ref:'Sample reference',description:'Rear axle brake discs.'}]}
 ]},
 {id:'transmission',name:'Transmission',description:'Gearbox, clutch and drivetrain.',children:[{id:'clutch',name:'Clutch assembly',description:'Clutch actuation and friction components.',components:[{id:'clutch-kit',name:'Clutch kit',ref:'Sample reference',description:'Clutch disc, pressure plate and release bearing.'}]}]},
 {id:'suspension',name:'Suspension & steering',description:'Springs, dampers, arms and steering components.',children:[{id:'front-suspension',name:'Front suspension',description:'Front strut and control arm assembly.',components:[{id:'shock-absorber',name:'Front shock absorber',ref:'Sample reference',description:'Dampens suspension movement.'}]}]},
 {id:'electrical',name:'Electrical',description:'Starting, charging, lighting and electronic systems.',children:[{id:'charging',name:'Charging system',description:'Alternator and belt drive.',components:[{id:'alternator',name:'Alternator',ref:'06F 903 023 F',description:'Generates electrical power and charges the battery.'}]}]},
 {id:'body',name:'Body & interior',description:'Exterior panels, trim and interior components.',children:[{id:'front-body',name:'Front body',description:'Bumper, grille and front lighting.',components:[{id:'headlamp',name:'Headlamp',ref:'Sample reference',description:'Front lighting unit.'}]}]}
];
const systemPositions=[{x:50,y:22},{x:50,y:78},{x:77,y:50},{x:23,y:50},{x:31,y:28},{x:69,y:28}];
export default function PartsExplorer({vehicle,onPartConfirmed}:{vehicle:Vehicle;onPartConfirmed:(part:{system:string;subsystem:string;name:string;ref:string;id:string})=>void}){
 const [systemId,setSystemId]=useState<string|null>(null);
 const [subsystemId,setSubsystemId]=useState<string|null>(null);
 const [componentId,setComponentId]=useState<string|null>(null);
 const [hovered,setHovered]=useState<string|null>(null);
 const [search,setSearch]=useState('');
 const hoverTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const active=useMemo(()=>systems.find(s=>s.id===systemId)||null,[systemId]);
 const subsystem=active?.children.find(s=>s.id===subsystemId)||null;
 const component=subsystem?.components.find(c=>c.id===componentId)||null;
 const startHover=(id:string)=>{if(hoverTimer.current)clearTimeout(hoverTimer.current);hoverTimer.current=setTimeout(()=>setHovered(id),450);};
 const stopHover=()=>{if(hoverTimer.current)clearTimeout(hoverTimer.current);setHovered(null);};
 const chooseSystem=(id:string)=>{stopHover();setSystemId(id);setSubsystemId(null);setComponentId(null);setSearch('');};
 const chooseSubsystem=(id:string)=>{setSubsystemId(id);setComponentId(null);setSearch('');};
 const confirmComponent=()=>{if(!active||!subsystem||!component)return;onPartConfirmed({system:active.name,subsystem:subsystem.name,name:component.name,ref:component.ref,id:component.id});};
 const reset=()=>{setSystemId(null);setSubsystemId(null);setComponentId(null);setSearch('');stopHover();};
 const crumb=(label:string,fn:()=>void)=><button onClick={fn}>{label}</button>;
 const mapTitle=!active?'VEHICLE SYSTEMS':!subsystem?'SYSTEM SUBASSEMBLIES': 'COMPONENT MAP';
 const visibleComponents=subsystem?.components.filter(c=>(c.name+' '+c.ref).toLowerCase().includes(search.toLowerCase()))||[];
 return <section className="parts-explorer jarvis-explorer">
  <div className="parts-explorer-heading"><div><span className="garage-kicker">INTERACTIVE PARTS MAP</span><h2>{component?component.name:subsystem?subsystem.name:active?active.name:'Explore your vehicle'}</h2><p>{vehicle.make} {vehicle.model} {vehicle.generation||''} · {vehicle.year||vehicle.years} · {vehicle.engine||'Engine not specified'}</p></div><span className="map-demo-label"><i className="hud-live-dot"/> SYSTEM ONLINE · SCHEMATIC DATA</span></div>
  <div className="parts-breadcrumb">{crumb('Vehicle map',reset)}<ChevronRight size={14}/>{active&&<>{crumb('Systems',()=>{setSystemId(null);setSubsystemId(null);setComponentId(null);})}<ChevronRight size={14}/>{crumb(active.name,()=>{setSubsystemId(null);setComponentId(null);})}</>}{subsystem&&<>{crumb(subsystem.name,()=>setComponentId(null))}{component&&<><ChevronRight size={14}/><span>{component.name}</span></>}</>}</div>
  <div className="parts-map-toolbar"><div><strong>{mapTitle}</strong><small>{!active?'Select a highlighted zone or use the system index.':!subsystem?'Choose a subassembly in the diagram.':'Select a numbered part to inspect its details.'}</small></div>{subsystem&&<label className="parts-map-search"><Search size={14}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Find a component…"/></label>}</div>
  <div className="parts-map-workspace">
   <div className="parts-map-canvas jarvis-canvas">
    <div className="hud-grid" aria-hidden="true"/><div className="hud-scanline" aria-hidden="true"/><div className="hud-corner hud-corner-tl"/><div className="hud-corner hud-corner-tr"/><div className="hud-corner hud-corner-bl"/><div className="hud-corner hud-corner-br"/><div className="map-canvas-topline"><span><i className="hud-live-dot"/> VEHICLE INTERFACE / {vehicle.make.toUpperCase()} · {vehicle.model.toUpperCase()}</span><span>TACTICAL VIEW · ILLUSTRATIVE DATA</span></div><div className="hud-coordinate hud-coordinate-left">X: 04.82<br/>Y: 12.06<br/>Z: 00.34</div><div className="hud-coordinate hud-coordinate-right">TUNCAR<br/>SYSTEM MAP<br/>V 1.0</div>
    <svg className="parts-car-outline" viewBox="0 0 760 390" role="img" aria-label="Top-down vehicle schematic with interactive component zones">
     <defs>
      <linearGradient id="tuncarBody" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#143a48" stopOpacity=".72"/><stop offset="100%" stopColor="#071c2b" stopOpacity=".9"/></linearGradient>
      <filter id="hudGlow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
     </defs>
     <path d="M160 188 Q175 88 265 66 L495 66 Q585 88 605 188 L605 244 Q585 330 495 344 L265 344 Q175 330 160 244Z" fill="url(#tuncarBody)" stroke="#54d8e8" strokeWidth="2" filter="url(#hudGlow)"/>
     <path d="M250 92 Q380 76 510 92 L552 175 L208 175Z" fill="#0c3040" fillOpacity=".7" stroke="#3aaebe" strokeWidth="1.5"/>
     <path d="M208 215 L552 215 L510 315 Q380 332 250 315Z" fill="#0c3040" fillOpacity=".7" stroke="#3aaebe" strokeWidth="1.5"/>
     <path d="M285 181 L475 181 L475 211 L285 211Z" fill="#164252" stroke="#4bc5d4"/>
     <rect x="90" y="115" width="70" height="80" rx="17" fill="#06131f" stroke="#3aaebe" strokeWidth="2"/><rect x="90" y="230" width="70" height="80" rx="17" fill="#06131f" stroke="#3aaebe" strokeWidth="2"/>
     <rect x="605" y="115" width="70" height="80" rx="17" fill="#263b42"/><rect x="605" y="230" width="70" height="80" rx="17" fill="#263b42"/>
     <path d="M380 80V330" stroke="#3aaebe" strokeDasharray="5 7" opacity=".7"/>
     <path d="M190 195H570 M210 55H550 M210 355H550" stroke="#2b91a4" strokeDasharray="3 8" opacity=".65"/>
     <circle cx="380" cy="195" r="118" fill="none" stroke="#2c91a5" strokeDasharray="2 8" opacity=".55"/>
     <circle cx="380" cy="195" r="145" fill="none" stroke="#2c91a5" strokeDasharray="18 8 3 8" opacity=".35"/>
     <path d="M380 35V52 M380 338V355 M130 195H150 M610 195H630" stroke="#67e7ef" strokeWidth="2" opacity=".8"/>
    </svg>
    {active&&<div className="map-focus-label"><span><i className="hud-live-dot"/> ACTIVE SYSTEM</span><strong>{active.name}</strong><small>{active.description}</small></div>}
    {!active?systems.map((s,i)=>{const p=systemPositions[i];return <button key={s.id} className={'map-pin system-pin '+(hovered===s.id?'is-hovered':'')} style={{left:p.x+'%',top:p.y+'%'}} onMouseEnter={()=>startHover(s.id)} onMouseLeave={stopHover} onFocus={()=>startHover(s.id)} onBlur={stopHover} onClick={()=>chooseSystem(s.id)}><i>{String(i+1).padStart(2,'0')}</i><span>{s.name}</span><small>{s.children.length} groups</small></button>;})
    :!subsystem?active.children.map((s,i)=>{const p=systemPositions[i%systemPositions.length];return <button key={s.id} className={'map-pin subassembly-pin '+(hovered===s.id?'is-hovered':'')} style={{left:p.x+'%',top:p.y+'%'}} onMouseEnter={()=>startHover(s.id)} onMouseLeave={stopHover} onClick={()=>chooseSubsystem(s.id)}><i>{String(i+1).padStart(2,'0')}</i><span>{s.name}</span><small>{s.components.length} parts</small></button>;})
    :visibleComponents.map((c,i)=>{const p=systemPositions[i%systemPositions.length];return <button key={c.id} className={'map-pin component-pin '+(componentId===c.id?'is-selected':'')} style={{left:p.x+'%',top:p.y+'%'}} onMouseEnter={()=>startHover(c.id)} onMouseLeave={stopHover} onClick={()=>setComponentId(c.id)}><i>{String(i+1).padStart(2,'0')}</i><span>{c.name}</span><small>{c.ref}</small></button>;})}
    {active&&<button className="map-back-chip" onClick={()=>{if(componentId)setComponentId(null);else if(subsystemId)setSubsystemId(null);else reset();}}><ArrowLeft size={14}/> Back one level</button>}
   </div>
   <aside className="parts-map-sidebar jarvis-sidebar">
    {!active?<><div className="map-sidebar-heading"><span><i className="hud-live-dot"/> CATALOGUE INDEX</span><strong>All systems</strong><small>{systems.length} main systems</small></div>{systems.map((s,i)=><button className="map-index-row" key={s.id} onClick={()=>chooseSystem(s.id)}><i>{String(i+1).padStart(2,'0')}</i><span><b>{s.name}</b><small>{s.children.length} subsystems · {s.children.reduce((n,x)=>n+x.components.length,0)} parts</small></span><ArrowRight size={15}/></button>)}</>
    :!subsystem?<><div className="map-sidebar-heading"><span><i className="hud-live-dot"/> ACTIVE SYSTEM</span><strong>{active.name}</strong><small>{active.description}</small></div>{active.children.map((s,i)=><button className="map-index-row" key={s.id} onClick={()=>chooseSubsystem(s.id)}><i>{String(i+1).padStart(2,'0')}</i><span><b>{s.name}</b><small>{s.components.length} components</small></span><ArrowRight size={15}/></button>)}</>
    :<><div className="map-sidebar-heading"><span><i className="hud-live-dot"/> SUBASSEMBLY</span><strong>{subsystem.name}</strong><small>{subsystem.description}</small></div>{visibleComponents.map((c,i)=><button className={'map-index-row '+(componentId===c.id?'active':'')} key={c.id} onClick={()=>setComponentId(c.id)}><i>{String(i+1).padStart(2,'0')}</i><span><b>{c.name}</b><small>{c.ref}</small></span><ArrowRight size={15}/></button>)}</>}
   </aside>
  </div>
  {component&&<div className="map-part-detail"><div className="map-part-number">{String(subsystem!.components.findIndex(c=>c.id===component.id)+1).padStart(2,'0')}</div><div><span className="garage-kicker">SELECTED COMPONENT</span><h3>{component.name}</h3><p>{component.description}</p><small>Reference: <b>{component.ref}</b></small></div><button className="primary-btn" onClick={confirmComponent}>Show matching offers <ArrowRight size={15}/></button></div>}
  <div className="explorer-footer"><span><Info size={14}/> Catalogue entries are illustrative until validated against manufacturer data and engine code.</span>{component&&<button className="ghost-btn" onClick={()=>setComponentId(null)}>Clear selection</button>}</div>
 </section>;
}
