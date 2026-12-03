import { useMemo, useState, type MouseEvent } from 'react';
import { ArrowRight, Check, ChevronLeft, MousePointer2, Search } from 'lucide-react';

export type Vehicle = {
 id:string; make:string; model:string; years:string; category:string; image:string;
 generation?:string; year?:string; engine?:string; fuel?:string; transmission?:string;
};
export const vehicleOptions:Vehicle[]=[
 {id:'golf7',make:'Volkswagen',model:'Golf',generation:'VII (Mk7)',years:'2013–2020',category:'Hatchback',image:'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1100&q=85'},
 {id:'golf6',make:'Volkswagen',model:'Golf',generation:'VI (Mk6)',years:'2008–2013',category:'Hatchback',image:'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1100&q=85'},
 {id:'clio4',make:'Renault',model:'Clio',generation:'IV',years:'2012–2019',category:'Hatchback',image:'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1100&q=85'},
 {id:'208',make:'Peugeot',model:'208',generation:'I',years:'2012–2019',category:'Hatchback',image:'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1100&q=85'},
 {id:'megane3',make:'Renault',model:'Mégane',generation:'III',years:'2008–2016',category:'Compact',image:'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1100&q=85'},
 {id:'i20',make:'Hyundai',model:'i20',generation:'II',years:'2014–2020',category:'Hatchback',image:'https://images.unsplash.com/photo-1542362567-b07e54358753?auto=format&fit=crop&w=1100&q=85'},
 {id:'logan',make:'Dacia',model:'Logan',generation:'II',years:'2012–2020',category:'Sedan',image:'https://images.unsplash.com/photo-1507136566006-cfc505b114fc?auto=format&fit=crop&w=1100&q=85'},
 {id:'bmw3',make:'BMW',model:'3 Series',generation:'F30/F31',years:'2012–2018',category:'Sedan',image:'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1100&q=85'}
];
type StepKey='brand'|'model'|'generation'|'year'|'engine'|'details';
const stepLabels:Record<StepKey,string>={brand:'Brand',model:'Model',generation:'Generation',year:'Year',engine:'Engine',details:'Fuel & gearbox'};
const sampleEngines:Record<string,string[]>={Volkswagen:['1.2 TSI','1.4 TSI','1.6 TDI','2.0 TDI','1.6 MPI'],Renault:['0.9 TCe','1.2 16V','1.5 dCi','1.6 16V'],Peugeot:['1.2 PureTech','1.4 HDi','1.6 HDi','1.6 VTi'],Hyundai:['1.2 MPI','1.4 MPI','1.1 CRDi','1.4 CRDi'],Dacia:['1.2 16V','0.9 TCe','1.5 dCi','1.6 MPI'],BMW:['316i','318d','320d','320i']};

export default function VehicleSelector({onSelect}:{onSelect:(v:Vehicle)=>void;selectedId?:string}){
 const [step,setStep]=useState(0);const [chosen,setChosen]=useState<Partial<Vehicle>>({});const [query,setQuery]=useState('');
 const steps:StepKey[]=['brand','model','generation','year','engine','details'];
 const models=useMemo(()=>vehicleOptions.filter(v=>v.make===chosen.make),[chosen.make]);
 const options=useMemo(()=>{
  if(step===0)return [...new Set(vehicleOptions.map(v=>v.make))];
  if(step===1)return [...new Set(models.map(v=>v.model))];
  if(step===2)return models.filter(v=>v.model===chosen.model).map(v=>v.generation||'Standard');
  if(step===3){const v=models.find(x=>x.model===chosen.model&&x.generation===chosen.generation);const [a,b]=(v?.years||'2010–2020').split('–').map(Number);return Array.from({length:b-a+1},(_,i)=>String(b-i));}
  if(step===4)return sampleEngines[chosen.make||'']||['Petrol engine','Diesel engine','Other / not sure'];
  return ['Petrol · Manual','Petrol · Automatic','Diesel · Manual','Diesel · Automatic','Hybrid / Other','Not sure'];
 },[step,models,chosen]);
 const currentValue=step===0?chosen.make:step===1?chosen.model:step===2?chosen.generation:step===3?chosen.year:step===4?chosen.engine:[chosen.fuel,chosen.transmission].filter(Boolean).join(' · ');
 const applyChoice=(base:Partial<Vehicle>,value:string):Partial<Vehicle>=>{
  const next={...base};
  if(step===0)return {make:value};
  if(step===1){const v=models.find(x=>x.model===value);return {...next,model:value,generation:v?.generation,id:v?.id,years:v?.years,image:v?.image,category:v?.category};}
  if(step===2){const v=models.find(x=>x.model===chosen.model&&x.generation===value);return {...next,generation:value,id:v?.id,years:v?.years,image:v?.image,category:v?.category};}
  if(step===3)return {...next,year:value};
  if(step===4)return {...next,engine:value};
  const [fuel,transmission]=value.split(' · ');return {...next,fuel,transmission};
 };
 const choose=(value:string)=>setChosen(applyChoice(chosen,value));
 const confirm=()=>{if(!currentValue)return;if(step<5){setStep(step+1);setQuery('');return;}const v=vehicleOptions.find(x=>x.id===chosen.id);if(v)onSelect({...v,...chosen,id:v.id,make:v.make,model:v.model,years:v.years,category:v.category,image:v.image});};
 const onOptionContext=(e:MouseEvent,value:string)=>{e.preventDefault();const next=applyChoice(chosen,value);setChosen(next);if(step<5)setStep(step+1);else{const v=vehicleOptions.find(x=>x.id===next.id);if(v)onSelect({...v,...next,id:v.id,make:v.make,model:v.model,years:v.years,category:v.category,image:v.image});}};
 const filtered=options.filter(x=>x.toLowerCase().includes(query.toLowerCase()));
 const reset=()=>{setStep(0);setChosen({});setQuery('');};
 return <section className="garage-wizard">
  <div className="wizard-top"><div><span className="garage-kicker">TUNCAR GARAGE · VEHICLE IDENTIFICATION</span><h2>Build your vehicle</h2><p>Choose each specification to narrow the parts catalogue to the correct fitment.</p></div><div className="wizard-step-count">STEP {step+1} <span>/ {steps.length}</span></div></div>
  <div className="wizard-progress">{steps.map((s,i)=><button key={s} className={'wizard-progress-step '+(i===step?'active':i<step?'done':'')} onClick={()=>{if(i<=step)setStep(i);}}><span>{i<step?<Check size={13}/>:i+1}</span><small>{stepLabels[s]}</small></button>)}</div>
  <div className="wizard-body" key={step}><div className="wizard-main">
   <div className="wizard-step-heading"><div><span className="eyebrow" style={{color:'var(--teal)'}}>STEP {step+1} OF {steps.length}</span><h3>{['Choose a brand','Choose a model','Choose a generation','Choose the production year','Choose an engine','Confirm fuel and transmission'][step]}</h3><p>{['Start with the vehicle manufacturer.','Select the exact model family.','Choose the correct generation or chassis.','Select the model year of your vehicle.','Choose the engine version. If unsure, choose the closest option and verify later.','Select the fuel type and gearbox.'][step]}</p></div></div>
   <label className="wizard-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={'Search '+stepLabels[steps[step]].toLowerCase()+'…'}/></label>
   <div className="wizard-options">{filtered.map(value=><button key={value} onClick={()=>choose(value)} onContextMenu={e=>onOptionContext(e,value)} className={'wizard-option '+(currentValue===value?'chosen':'')}><span className="wizard-option-icon">{step===0?value.slice(0,2).toUpperCase():step===3?value:step===5?'⚙':'›'}</span><span><strong>{value}</strong><small>{step===0?'Vehicle manufacturer':step===1?'Model family':step===2?'Platform / generation':step===3?'Model year':step===4?'Engine option · verify engine code':'Fuel and transmission'}</small></span>{currentValue===value&&<Check size={18}/>}</button>)}</div>
   <div className="wizard-hint"><MousePointer2 size={14}/> Left-click to select · Right-click to confirm and continue · Touch users: use the button</div>
  </div><aside className="wizard-confirm-panel"><div className="wizard-preview-car" style={{backgroundImage:chosen.image?'linear-gradient(0deg,rgba(9,28,32,.8),transparent),url('+chosen.image+')':undefined}}><span>YOUR VEHICLE</span><strong>{[chosen.make,chosen.model,chosen.generation].filter(Boolean).join(' ')||'Not selected yet'}</strong></div><div className="wizard-summary"><span>SELECTION SUMMARY</span>{steps.map(s=>{const val=s==='brand'?chosen.make:s==='model'?chosen.model:s==='generation'?chosen.generation:s==='year'?chosen.year:s==='engine'?chosen.engine:[chosen.fuel,chosen.transmission].filter(Boolean).join(' · ');return <div className="wizard-summary-line" key={s}><small>{stepLabels[s]}</small><b>{val||'—'}</b></div>;})}</div><div className="wizard-actions">{step>0&&<button className="ghost-btn" onClick={()=>setStep(step-1)}><ChevronLeft size={15}/> Back</button>}<button className="primary-btn" disabled={!currentValue} onClick={confirm}>{step===5?'Confirm vehicle':'Confirm & continue'} <ArrowRight size={16}/></button></div><small className="wizard-touch-note">Right-click an option to confirm instantly. On mobile, select then tap Confirm & continue.</small></aside></div>
  <div className="wizard-footnote">Vehicle and engine options are an initial catalogue sample. Exact fitment must be validated against engine code, VIN and manufacturer data before purchase.</div>
 </section>;
}
