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
const systemPositions=[{x:22,y:48},{x:31,y:78},{x:44,y:53},{x:68,y:78},{x:49,y:32},{x:76,y:47}];
const mapPositions:Record<string,{x:number;y:number}>={cooling:{x:22,y:50},'air-intake':{x:24,y:39},'engine-mounting':{x:38,y:65},lubrication:{x:31,y:57},'front-brakes':{x:31,y:78},'rear-brakes':{x:76,y:78},clutch:{x:46,y:64},'front-suspension':{x:31,y:76},charging:{x:49,y:34},'front-body':{x:14,y:45},'water-pump':{x:24,y:51},thermostat:{x:21,y:44},radiator:{x:14,y:53},'air-filter':{x:25,y:39},'intake-manifold':{x:31,y:45},'engine-mount-right':{x:38,y:65},'oil-filter':{x:32,y:57},'brake-discs':{x:31,y:78},'brake-pads':{x:33,y:76},'rear-discs':{x:76,y:78},'clutch-kit':{x:46,y:64},'shock-absorber':{x:31,y:76},alternator:{x:43,y:38},headlamp:{x:13,y:46}};
const mapPosition=(id:string,index:number)=>mapPositions[id]||systemPositions[index%systemPositions.length];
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
function SideVehicleSchematic({vehicle}:{vehicle:Vehicle}){
 const sedan=/sedan|saloon|series/i.test(vehicle.category||vehicle.model);
 const label=(vehicle.make+' '+vehicle.model+' '+(vehicle.generation||'')).trim().toUpperCase();
 return <svg className="parts-car-outline parts-car-side" viewBox="0 0 1000 430" role="img" aria-label={label+' side profile 2D vehicle map'}>
  <defs><linearGradient id="sideBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d7280" stopOpacity=".35"/><stop offset="1" stopColor="#0b2734" stopOpacity=".12"/></linearGradient></defs>
  <path d={sedan?"M90 286 L115 245 Q145 222 220 215 L330 196 Q380 110 475 96 L650 96 Q730 110 790 190 L875 214 Q920 230 930 270 L930 300 L90 300Z":"M90 286 L112 244 Q150 215 238 210 L330 190 Q390 102 480 94 L650 94 Q740 104 800 198 L884 218 Q925 235 930 272 L930 300 L90 300Z"} fill="url(#sideBody)" stroke="#65d8e5" strokeWidth="4" strokeLinejoin="round"/>
  <path d={sedan?"M345 190 L400 115 Q430 105 475 105 L560 105 L560 190Z M580 105 L645 105 Q715 116 770 190 L580 190Z":"M350 184 L410 112 Q435 103 485 103 L565 103 L565 184Z M585 103 L650 103 Q722 116 775 190 L585 184Z"} fill="#17495a" fillOpacity=".55" stroke="#49b7c8" strokeWidth="2"/>
  <path d="M90 286H930 M220 215L238 190 M800 198L820 215 M330 190H800" fill="none" stroke="#54bdcb" strokeWidth="2"/>
  <path d="M115 246H205 M815 246H900 M470 198V280 M580 198V280" stroke="#3c91a2" strokeWidth="2" fill="none"/>
  <g fill="#071722" stroke="#62d7e3" strokeWidth="4"><circle cx="280" cy="294" r="61"/><circle cx="280" cy="294" r="30"/><circle cx="760" cy="294" r="61"/><circle cx="760" cy="294" r="30"/></g>
  <g fill="none" stroke="#55bdcb" strokeWidth="2"><circle cx="280" cy="294" r="13"/><circle cx="760" cy="294" r="13"/><path d="M280 264V324M250 294H310M760 264V324M730 294H790"/></g>
  <path d="M120 280L170 280 M860 280L910 280" stroke="#8ceaf0" strokeWidth="6" strokeLinecap="round"/>
  <text x="500" y="375" textAnchor="middle" fill="#79dce8" fontSize="17" letterSpacing="3">{label} · SIDE ELEVATION</text>
  <text x="130" y="228" fill="#77dfe9" fontSize="12">FRONT</text><text x="850" y="228" fill="#77dfe9" fontSize="12">REAR</text>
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
 const [viewMode,setViewMode]=useState<'2d'|'3d'>('2d');
 const selectedPhoto=vehicle.photos?.side||'';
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
 const showTechnicalMap=!selectedPhoto;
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
   <div className={'parts-map-canvas jarvis-canvas '+(selectedPhoto?'has-side-photo':'')}>
    <div className="hud-grid" aria-hidden="true"/><div className="hud-scanline" aria-hidden="true"/><div className="hud-corner hud-corner-tl"/><div className="hud-corner hud-corner-tr"/><div className="hud-corner hud-corner-bl"/><div className="hud-corner hud-corner-br"/><div className="map-canvas-topline"><span><i className="hud-live-dot"/> {t('parts.vehicleInterface')} / {vehicle.make.toUpperCase()} · {vehicle.model.toUpperCase()}</span><span>{t('parts.vehicleProfile')} · {vehicle.id.toUpperCase()}</span></div><div className="hud-coordinate hud-coordinate-left">X: 04.82<br/>Y: 12.06<br/>Z: 00.34</div><div className="hud-coordinate hud-coordinate-right">TUNCAR<br/>{t('parts.systemMap')}<br/>V 1.0</div>
    {selectedPhoto&&<img className="parts-map-side-photo" src={selectedPhoto} alt={vehicle.make+' '+vehicle.model+' side profile'}/>}
     {showTechnicalMap&&<SideVehicleSchematic vehicle={vehicle}/ >}
    {active&&<div className="map-focus-label"><span><i className="hud-live-dot"/> {t('parts.activeSystem')}</span><strong>{sysName(active)}</strong><small>{sysDescription(active)}</small></div>}
    {!active?systems.map((s,i)=>{const p=systemPositions[i];return <button key={s.id} className={'map-pin system-pin '+(hovered===s.id?'is-hovered':'')} style={{left:p.x+'%',top:p.y+'%'}} onMouseEnter={()=>startHover(s.id)} onMouseLeave={stopHover} onFocus={()=>startHover(s.id)} onBlur={stopHover} onClick={()=>chooseSystem(s.id)}><i>{String(i+1).padStart(2,'0')}</i><span>{sysName(s)}</span><small>{s.children.length} {t('parts.groups')}</small></button>;})
    :!subsystem?active.children.map((s,i)=>{const p=systemPositions[i%systemPositions.length];return <button key={s.id} className={'map-pin subassembly-pin '+(hovered===s.id?'is-hovered':'')} style={{left:p.x+'%',top:p.y+'%'}} onMouseEnter={()=>startHover(s.id)} onMouseLeave={stopHover} onClick={()=>chooseSubsystem(s.id)}><i>{String(i+1).padStart(2,'0')}</i><span>{subName(s)}</span><small>{s.components.length} {t('parts.parts')}</small></button>;})
    :visibleComponents.map((c,i)=>{const p=systemPositions[i%systemPositions.length];return <button key={c.id} className={'map-pin component-pin '+(componentId===c.id?'is-selected':'')} style={{left:p.x+'%',top:p.y+'%'}} onMouseEnter={()=>startHover(c.id)} onMouseLeave={stopHover} onClick={()=>setComponentId(c.id)}><i>{String(i+1).padStart(2,'0')}</i><span>{partName(c)}</span><small>{c.ref}</small></button>;})}
    {active&&<button className="map-back-chip" onClick={()=>{if(componentId)setComponentId(null);else if(subsystemId)setSubsystemId(null);else reset();}}><ArrowLeft size={14}/> {t('parts.backLevel')}</button>}
   </div>
   <aside className="parts-map-sidebar jarvis-sidebar">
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
