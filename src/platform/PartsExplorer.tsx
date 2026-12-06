import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, Info, Search } from 'lucide-react';
import type { Vehicle } from './VehicleSelector';
import { useLanguage } from '../context/LanguageContext';
import Vehicle3DMap from '../components/Vehicle3DMap';

type Component={id:string;name:string;ref:string;description:string};
type Subsystem={id:string;name:string;description:string;components:Component[]};
type PartNode={id:string;name:string;description:string;children:Subsystem[]};
const systems:PartNode[]=[
 {id:'engine',name:'Engine',description:'Engine assembly, lubrication, cooling and air intake.',children:[
  {id:'cooling',name:'Cooling system',description:'Coolant circulation and engine temperature control.',components:[{id:'water-pump',name:'Water pump',ref:'03F 121 004 E · A/B/D/EX/F · 03F 121 005',description:'Circulates coolant through the engine and radiator.'},{id:'thermostat',name:'Thermostat',ref:'03C 121 110',description:'Controls coolant flow according to temperature.'},{id:'radiator',name:'Radiator',ref:'Sample reference',description:'Transfers heat from engine coolant to ambient air.'}]},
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
const systemPositions=[{x:50,y:19},{x:30,y:34},{x:61,y:27},{x:29,y:67},{x:39,y:22},{x:50,y:82}];
const vehiclePhotoViews=[{key:'technical',label:'Technical / 2D'},{key:'top',label:'Top'},{key:'side',label:'Side'},{key:'threeQuarter',label:'3/4'}] as const;
type VehicleShape={body:string;glass:string;roof?:string;wheelY:[number,number];front:string;rear:string;label:string};
const vehicleShapes:Record<string,VehicleShape>={
 golf6:{label:'VW GOLF VI · HATCHBACK',body:'M180 192 Q188 116 252 82 Q292 58 380 58 Q468 58 508 82 Q572 116 580 192 L580 242 Q572 312 508 332 Q468 350 380 350 Q292 350 252 332 Q188 312 180 242Z',glass:'M260 94 Q380 76 500 94 L535 174 L225 174Z',wheelY:[125,265],front:'M260 75 Q380 55 500 75 L515 95 Q380 78 245 95Z',rear:'M225 286 L535 286 L508 330 Q380 350 252 330Z'},
 golf7:{label:'VW GOLF VII · HATCHBACK',body:'M184 190 Q192 112 258 78 Q300 56 380 56 Q460 56 502 78 Q568 112 576 190 L576 244 Q568 316 502 338 Q460 354 380 354 Q300 354 258 338 Q192 316 184 244Z',glass:'M254 91 Q380 72 506 91 L540 174 L220 174Z',wheelY:[125,265],front:'M254 72 Q380 52 506 72 L520 94 Q380 76 240 94Z',rear:'M220 286 L540 286 L502 336 Q380 356 258 336Z'},
 clio4:{label:'RENAULT CLIO IV · HATCHBACK',body:'M196 194 Q202 126 260 90 Q300 65 380 65 Q460 65 500 90 Q558 126 564 194 L564 240 Q558 302 500 326 Q460 344 380 344 Q300 344 260 326 Q202 302 196 240Z',glass:'M270 103 Q380 83 490 103 L526 176 L234 176Z',wheelY:[128,262],front:'M270 83 Q380 62 490 83 L505 102 Q380 86 255 102Z',rear:'M234 288 L526 288 L500 324 Q380 346 260 324Z'},
 '208':{label:'PEUGEOT 208 I · HATCHBACK',body:'M190 194 Q198 120 260 84 Q302 60 380 60 Q458 60 500 84 Q562 120 570 194 L570 242 Q562 310 500 334 Q458 350 380 350 Q302 350 260 334 Q198 310 190 242Z',glass:'M264 98 Q380 78 496 98 L532 176 L228 176Z',wheelY:[126,264],front:'M264 78 Q380 57 496 78 L512 98 Q380 82 248 98Z',rear:'M228 288 L532 288 L500 332 Q380 352 260 332Z'},
 megane3:{label:'RENAULT MÉGANE III · COMPACT',body:'M174 190 Q184 112 252 78 Q300 54 380 54 Q460 54 508 78 Q576 112 586 190 L586 246 Q576 318 508 342 Q460 358 380 358 Q300 358 252 342 Q184 318 174 246Z',glass:'M250 91 Q380 70 510 91 L548 176 L212 176Z',wheelY:[122,268],front:'M250 70 Q380 50 510 70 L526 93 Q380 75 234 93Z',rear:'M212 290 L548 290 L508 340 Q380 360 252 340Z'},
 i20:{label:'HYUNDAI i20 II · HATCHBACK',body:'M192 192 Q200 120 260 86 Q304 62 380 62 Q456 62 500 86 Q560 120 568 192 L568 242 Q560 308 500 332 Q456 348 380 348 Q304 348 260 332 Q200 308 192 242Z',glass:'M264 99 Q380 80 496 99 L530 176 L230 176Z',wheelY:[126,264],front:'M264 80 Q380 60 496 80 L510 100 Q380 84 250 100Z',rear:'M230 288 L530 288 L500 330 Q380 350 260 330Z'},
 logan:{label:'DACIA LOGAN II · SEDAN',body:'M172 190 Q180 118 246 82 Q286 62 380 62 Q474 62 514 82 Q580 118 588 190 L588 244 Q580 316 514 340 Q474 356 380 356 Q286 356 246 340 Q180 316 172 244Z',glass:'M260 96 L500 96 L520 174 L240 174Z',wheelY:[122,268],front:'M260 76 L500 76 L518 96 L242 96Z',rear:'M240 286 L520 286 L514 338 Q380 358 246 338Z'},
 bmw3:{label:'BMW 3 SERIES F30 · SEDAN',body:'M166 190 Q174 116 244 78 Q286 54 380 54 Q474 54 516 78 Q586 116 594 190 L594 246 Q586 320 516 344 Q474 362 380 362 Q286 362 244 344 Q174 320 166 246Z',glass:'M248 90 L512 90 L544 176 L216 176Z',wheelY:[120,270],front:'M248 70 L512 70 L530 92 L230 92Z',rear:'M216 288 L544 288 L516 342 Q380 364 244 342Z'}
};
function VehicleSchematic({vehicle}:{vehicle:Vehicle}){
 const baseShape=vehicleShapes[vehicle.id]||vehicleShapes.golf7;
 const shape=vehicleShapes[vehicle.id]?baseShape:{...baseShape,label:(vehicle.make+' '+vehicle.model+' '+(vehicle.generation||'')).trim().toUpperCase()+' · VEHICLE VIEW'};
 return <svg className="parts-car-outline parts-car-wireframe" viewBox="0 0 760 430" role="img" aria-label={shape.label+' detailed top-down automotive wireframe schematic'}>
  <defs><linearGradient id="wireBody" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0d5264" stopOpacity=".3"/><stop offset=".5" stopColor="#071d2b" stopOpacity=".08"/><stop offset="1" stopColor="#0b5360" stopOpacity=".25"/></linearGradient><filter id="wireGlow"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
  <g filter="url(#wireGlow)">
   <path d="M380 24 C326 24 285 42 257 72 L224 113 C203 139 194 177 190 222 L190 305 C194 351 222 384 264 398 Q380 430 496 398 C538 384 566 351 570 305 L570 222 C566 177 557 139 536 113 L503 72 C475 42 434 24 380 24Z" fill="url(#wireBody)" stroke="#61dce9" strokeWidth="2.2"/>
   <path d="M257 72 Q380 48 503 72 L532 112 Q380 94 228 112Z M190 305 Q380 326 570 305 L551 354 Q380 391 209 354Z" fill="none" stroke="#39aabd" strokeWidth="1.5"/>
   <path d="M228 113 Q380 91 532 113 L520 196 Q380 209 240 196Z M240 200 Q380 212 520 200 L531 287 Q380 300 229 287Z" fill="#0b3040" fillOpacity=".3" stroke="#4bb9c9" strokeWidth="1.4"/>
   <path d="M252 118 L508 118 M245 190 L515 190 M235 290 L525 290 M380 28 V405" fill="none" stroke="#267f91" strokeDasharray="4 6"/>
   <path d="M270 119 Q380 108 490 119 L475 181 Q380 190 285 181Z M285 211 Q380 220 475 211 L489 276 Q380 286 271 276Z" fill="none" stroke="#3b9eae" strokeWidth="1.1"/>
   <path d="M280 128H350V177H280Z M410 128H480V177H410Z M280 220H350V267H280Z M410 220H480V267H410Z" fill="#0c3949" fillOpacity=".4" stroke="#287e8f"/>
   <path d="M350 128L380 115L410 128V177L380 190L350 177Z M350 220L380 207L410 220V267L380 280L350 267Z" fill="none" stroke="#48b9c8"/>
   <path d="M270 72Q380 55 490 72 M258 84Q380 67 502 84 M242 103Q380 86 518 103 M230 310Q380 329 530 310 M220 328Q380 352 540 328 M250 370Q380 397 510 370" fill="none" stroke="#72e8ee" strokeWidth="1.2"/>
   <path d="M193 156L221 153L234 184L228 218L193 220Z M567 156L539 153L526 184L532 218L567 220Z M193 260L226 260L237 292L220 320L193 315Z M567 260L534 260L523 292L540 320L567 315Z" fill="#07131e" stroke="#58c8d7" strokeWidth="1.6"/>
   <g fill="none" stroke="#4bc4d3" strokeWidth="1.1"><circle cx="252" cy="145" r="11"/><circle cx="508" cy="145" r="11"/><circle cx="252" cy="250" r="11"/><circle cx="508" cy="250" r="11"/><circle cx="252" cy="145" r="5"/><circle cx="508" cy="145" r="5"/><circle cx="252" cy="250" r="5"/><circle cx="508" cy="250" r="5"/><path d="M252 134V156M241 145H263M508 134V156M497 145H519M252 239V261M241 250H263M508 239V261M497 250H519"/></g>
   <g fill="none" stroke="#2e8b9c"><path d="M300 94V112M460 94V112M300 287V310M460 287V310M228 224H250M510 224H532M228 232H250M510 232H532"/></g>
   <path d="M330 45H430 M320 51H440 M332 394H428 M322 388H438" stroke="#72e8ee" strokeWidth="2" strokeLinecap="round"/>
   <g fill="#77e5ee" fontSize="8" fontFamily="monospace" letterSpacing="1"><text x="380" y="15" textAnchor="middle">FRONT / ENGINE BAY</text><text x="380" y="427" textAnchor="middle">REAR AXLE</text></g>
  </g>
  <g fill="none" stroke="#2c8798" strokeWidth="1" opacity=".65"><path d="M115 42V394M109 42H121M109 394H121M645 42V394M639 42H651M639 394H651"/><path d="M145 215H185M575 215H615" strokeDasharray="3 5"/><circle cx="380" cy="215" r="184" strokeDasharray="2 9"/></g>
  <text x="380" y="412" textAnchor="middle" fill="#78dce8" fontSize="9" letterSpacing="2">{shape.label}</text>
 </svg>;
}
export default function PartsExplorer({vehicle,onPartConfirmed}:{vehicle:Vehicle;onPartConfirmed:(part:{system:string;subsystem:string;name:string;ref:string;id:string;systemId:string;subsystemId:string})=>void}){
 const {t}=useLanguage();
 const localized=(key:string,fallback:string)=>{const value=t(key);return value===key?fallback:value;};
 const sysName=(s:PartNode)=>localized('catalog.system.'+s.id,s.name);
 const subName=(s:Subsystem)=>localized('catalog.sub.'+s.id,s.name);
 const partName=(p:Component)=>localized('catalog.part.'+p.id,p.name);
 const sysDescription=(s:PartNode)=>localized('parts.description.'+s.id,s.description);
 const [systemId,setSystemId]=useState<string|null>(null);
 const [subsystemId,setSubsystemId]=useState<string|null>(null);
 const [componentId,setComponentId]=useState<string|null>(null);
 const [hovered,setHovered]=useState<string|null>(null);
 const [search,setSearch]=useState('');
 const [viewMode,setViewMode]=useState<'2d'|'3d'>('3d');
 const [photoView,setPhotoView]=useState<'technical'|'top'|'side'|'threeQuarter'>('technical');
 const selectedPhoto=vehicle.photos?.[photoView]||'';
 const hasTechnicalPhoto=Boolean(vehicle.photos?.technical);
 const hoverTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const active=useMemo(()=>systems.find(s=>s.id===systemId)||null,[systemId]);
 const subsystem=active?.children.find(s=>s.id===subsystemId)||null;
 const component=subsystem?.components.find(c=>c.id===componentId)||null;
 const startHover=(id:string)=>{if(hoverTimer.current)clearTimeout(hoverTimer.current);hoverTimer.current=setTimeout(()=>setHovered(id),450);};
 const stopHover=()=>{if(hoverTimer.current)clearTimeout(hoverTimer.current);setHovered(null);};
 const chooseSystem=(id:string)=>{stopHover();setSystemId(id);setSubsystemId(null);setComponentId(null);setSearch('');};
 const chooseSubsystem=(id:string)=>{setSubsystemId(id);setComponentId(null);setSearch('');};
 const confirmComponent=()=>{if(!active||!subsystem||!component)return;onPartConfirmed({system:active.name,subsystem:subsystem.name,name:component.name,ref:component.ref,id:component.id,systemId:active.id,subsystemId:subsystem.id});};
 const reset=()=>{setSystemId(null);setSubsystemId(null);setComponentId(null);setSearch('');stopHover();};
 const crumb=(label:string,fn:()=>void)=><button onClick={fn}>{label}</button>;
 const mapTitle=!active?t('parts.systems'):!subsystem?t('parts.subassemblies'):t('parts.componentMap');
 const stageTitle=component?partName(component):subsystem?subName(subsystem):active?sysName(active):'Vehicle Explorer';
 const showTechnicalMap=photoView==='technical'&&!hasTechnicalPhoto;
 const visibleComponents=subsystem?.components.filter(c=>(partName(c)+' '+c.name+' '+c.ref).toLowerCase().includes(search.toLowerCase()))||[];
 return <section className="parts-explorer jarvis-explorer">
  <div className="parts-explorer-heading">
   <div className="parts-brand-heading"><span className="garage-kicker">TUNCAR</span><h2>{stageTitle}</h2><p>{vehicle.make} {vehicle.model} {vehicle.generation||''} · {vehicle.year||vehicle.years} · {vehicle.engine||t('parts.engineNotSpecified')}</p></div>
   <div className="parts-heading-actions">
    <div className="parts-view-switch" role="group" aria-label="Choose vehicle map view">
     <button type="button" className={viewMode==='2d'?'active':''} aria-pressed={viewMode==='2d'} onClick={()=>setViewMode('2d')}>2D</button>
     <button type="button" className={viewMode==='3d'?'active':''} aria-pressed={viewMode==='3d'} onClick={()=>setViewMode('3d')}>3D</button>
    </div>
    <span className="map-demo-label"><i className="hud-live-dot"/> {viewMode==='3d'?'ISOMETRIC VIEW':'2D SYSTEM MAP'}</span>
   </div>
  </div>
  {viewMode==='3d'&&<div className="parts-isometric-stage">
   <Vehicle3DMap brand={vehicle.make} model={vehicle.model} year={vehicle.year||vehicle.years} onSystemSelect={id=>chooseSystem(id==='chassis'?'brakes':id)}/>
  </div>}
  {viewMode==='2d'&&<>
  <div className="parts-breadcrumb">{crumb(t('parts.map'),reset)}<ChevronRight size={14}/>{active&&<>{crumb(t('parts.systems'),()=>{setSystemId(null);setSubsystemId(null);setComponentId(null);})}<ChevronRight size={14}/>{crumb(sysName(active),()=>{setSubsystemId(null);setComponentId(null);})}</>}{subsystem&&<>{crumb(subName(subsystem),()=>setComponentId(null))}{component&&<><ChevronRight size={14}/><span>{partName(component)}</span></>}</>}</div>
  <div className="parts-map-toolbar"><div><strong>{mapTitle}</strong><small>{!active?t('parts.hintSystems'):!subsystem?t('parts.hintSub'):t('parts.hintComponent')}</small></div>{subsystem&&<label className="parts-map-search"><Search size={14}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={t('parts.search')}/></label>}</div>
  <div className="parts-map-workspace">
   <div className={'parts-map-canvas jarvis-canvas '+(selectedPhoto?'has-reference-photo':'')}>
    <div className="hud-grid" aria-hidden="true"/><div className="hud-scanline" aria-hidden="true"/><div className="hud-corner hud-corner-tl"/><div className="hud-corner hud-corner-tr"/><div className="hud-corner hud-corner-bl"/><div className="hud-corner hud-corner-br"/><div className="map-canvas-topline"><span><i className="hud-live-dot"/> {t('parts.vehicleInterface')} / {vehicle.make.toUpperCase()} · {vehicle.model.toUpperCase()}</span><span>{t('parts.vehicleProfile')} · {vehicle.id.toUpperCase()}</span></div><div className="hud-coordinate hud-coordinate-left">X: 04.82<br/>Y: 12.06<br/>Z: 00.34</div><div className="hud-coordinate hud-coordinate-right">TUNCAR<br/>{t('parts.systemMap')}<br/>V 1.0</div>
    {selectedPhoto&&<img className={'parts-map-reference-photo '+(photoView==='technical'?'is-technical':'')} src={selectedPhoto} alt={vehicle.make+' '+vehicle.model+' '+vehiclePhotoViews.find(v=>v.key===photoView)?.label+' reference'}/>}\n    {showTechnicalMap&&<VehicleSchematic vehicle={vehicle}/>}
    {active&&<div className="map-focus-label"><span><i className="hud-live-dot"/> {t('parts.activeSystem')}</span><strong>{sysName(active)}</strong><small>{sysDescription(active)}</small></div>}
    {!active?systems.map((s,i)=>{const p=systemPositions[i];return <button key={s.id} className={'map-pin system-pin '+(hovered===s.id?'is-hovered':'')} style={{left:p.x+'%',top:p.y+'%'}} onMouseEnter={()=>startHover(s.id)} onMouseLeave={stopHover} onFocus={()=>startHover(s.id)} onBlur={stopHover} onClick={()=>chooseSystem(s.id)}><i>{String(i+1).padStart(2,'0')}</i><span>{sysName(s)}</span><small>{s.children.length} {t('parts.groups')}</small></button>;})
    :!subsystem?active.children.map((s,i)=>{const p=systemPositions[i%systemPositions.length];return <button key={s.id} className={'map-pin subassembly-pin '+(hovered===s.id?'is-hovered':'')} style={{left:p.x+'%',top:p.y+'%'}} onMouseEnter={()=>startHover(s.id)} onMouseLeave={stopHover} onClick={()=>chooseSubsystem(s.id)}><i>{String(i+1).padStart(2,'0')}</i><span>{subName(s)}</span><small>{s.components.length} {t('parts.parts')}</small></button>;})
    :visibleComponents.map((c,i)=>{const p=systemPositions[i%systemPositions.length];return <button key={c.id} className={'map-pin component-pin '+(componentId===c.id?'is-selected':'')} style={{left:p.x+'%',top:p.y+'%'}} onMouseEnter={()=>startHover(c.id)} onMouseLeave={stopHover} onClick={()=>setComponentId(c.id)}><i>{String(i+1).padStart(2,'0')}</i><span>{partName(c)}</span><small>{c.ref}</small></button>;})}
    {active&&<button className="map-back-chip" onClick={()=>{if(componentId)setComponentId(null);else if(subsystemId)setSubsystemId(null);else reset();}}><ArrowLeft size={14}/> {t('parts.backLevel')}</button>}
   </div>
   <aside className="parts-map-sidebar jarvis-sidebar"><div className="map-photo-rail"><div className="map-photo-rail-heading"><b>REFERENCE VIEWS</b><small>{vehicle.make} {vehicle.model}</small></div>{vehiclePhotoViews.map(photo=>{const src=vehicle.photos?.[photo.key];return <button type="button" key={photo.key} className={'map-photo-view '+(photoView===photo.key?'active':'')} onClick={()=>{setPhotoView(photo.key);if(photo.key==='technical'&&!vehicle.photos?.technical)setViewMode('2d');}}>{src?<img src={src} alt="" loading="lazy"/>:<span className="map-photo-fallback">{photo.key==='technical'?'2D':'—'}</span>}<span>{photo.label}</span></button>;})}</div>
    {!active?<><div className="map-sidebar-heading"><span><i className="hud-live-dot"/> {t('parts.index')}</span><strong>{t('parts.allSystems')}</strong><small>{systems.length} {t('parts.systemsCount')}</small></div>{systems.map((s,i)=><button className="map-index-row" key={s.id} onClick={()=>chooseSystem(s.id)}><i>{String(i+1).padStart(2,'0')}</i><span><b>{sysName(s)}</b><small>{s.children.length} {t('parts.groupsCount')} · {s.children.reduce((n,x)=>n+x.components.length,0)} {t('parts.parts')}</small></span><ArrowRight size={15}/></button>)}</>
    :!subsystem?<><div className="map-sidebar-heading"><span><i className="hud-live-dot"/> {t('parts.activeSystem')}</span><strong>{sysName(active)}</strong><small>{sysDescription(active)}</small></div>{active.children.map((s,i)=><button className="map-index-row" key={s.id} onClick={()=>chooseSubsystem(s.id)}><i>{String(i+1).padStart(2,'0')}</i><span><b>{subName(s)}</b><small>{s.components.length} {t('parts.components')}</small></span><ArrowRight size={15}/></button>)}</>
    :<><div className="map-sidebar-heading"><span><i className="hud-live-dot"/> {t('parts.subassembly')}</span><strong>{subName(subsystem)}</strong><small>{localized('catalog.subdesc.'+subsystem.id,subsystem.description)}</small></div>{visibleComponents.map((c,i)=><button className={'map-index-row '+(componentId===c.id?'active':'')} key={c.id} onClick={()=>setComponentId(c.id)}><i>{String(i+1).padStart(2,'0')}</i><span><b>{partName(c)}</b><small>{c.ref}</small></span><ArrowRight size={15}/></button>)}</>}
   </aside>
  </div>
  {component&&<div className="map-part-detail"><div className="map-part-number">{String(subsystem!.components.findIndex(c=>c.id===component.id)+1).padStart(2,'0')}</div><div><span className="garage-kicker">{t('parts.selected')}</span><h3>{partName(component)}</h3><p>{localized('catalog.partdesc.'+component.id,component.description)}</p><small>{t('parts.ref')}: <b>{component.ref}</b></small></div><button className="primary-btn" onClick={confirmComponent}>{t('parts.showOffers')} <ArrowRight size={15}/></button></div>}
  <div className="explorer-footer"><span><Info size={14}/> {t('parts.disclaimer')}</span>{component&&<button className="ghost-btn" onClick={()=>setComponentId(null)}>{t('parts.clear')}</button>}</div>
  </>}
 </section>;
}
