import { useMemo, useState } from 'react';
import { Check, ChevronLeft, Search } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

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

const sampleEngines:Record<string,string[]>={Volkswagen:['1.2 TSI','1.4 TSI','1.6 TDI','2.0 TDI','1.6 MPI'],Renault:['0.9 TCe','1.2 16V','1.5 dCi','1.6 16V'],Peugeot:['1.2 PureTech','1.4 HDi','1.6 HDi','1.6 VTi'],Hyundai:['1.2 MPI','1.4 MPI','1.1 CRDi','1.4 CRDi'],Dacia:['1.2 16V','0.9 TCe','1.5 dCi','1.6 MPI'],BMW:['316i','318d','320d','320i']};

export default function VehicleSelector({onSelect}:{onSelect:(v:Vehicle)=>void;selectedId?:string}){
 const {t}=useLanguage();
 const stepLabel=(s:StepKey)=>t('vehicle.'+s);
 const [step,setStep]=useState(0);const [chosen,setChosen]=useState<Partial<Vehicle>>({});const [query,setQuery]=useState('');
 const detailsOptions=[{label:t('vehicle.petrolManual'),fuel:'Petrol',transmission:'Manual'},{label:t('vehicle.petrolAuto'),fuel:'Petrol',transmission:'Automatic'},{label:t('vehicle.dieselManual'),fuel:'Diesel',transmission:'Manual'},{label:t('vehicle.dieselAuto'),fuel:'Diesel',transmission:'Automatic'},{label:t('vehicle.hybridOther'),fuel:'Hybrid',transmission:'Other'},{label:t('vehicle.notSure'),fuel:'Unknown',transmission:'Unknown'}];
 const detailsLabel=(fuel?:string,transmission?:string)=>{const key=fuel==='Petrol'?(transmission==='Manual'?'vehicle.petrolManual':'vehicle.petrolAuto'):fuel==='Diesel'?(transmission==='Manual'?'vehicle.dieselManual':'vehicle.dieselAuto'):fuel==='Hybrid'?'vehicle.hybridOther':'vehicle.notSure';return fuel?t(key):'';};
 const steps:StepKey[]=['brand','model','generation','year','engine','details'];
 const models=useMemo(()=>vehicleOptions.filter(v=>v.make===chosen.make),[chosen.make]);
 const options=useMemo(()=>{
  if(step===0)return [...new Set(vehicleOptions.map(v=>v.make))];
  if(step===1)return [...new Set(models.map(v=>v.model))];
  if(step===2)return models.filter(v=>v.model===chosen.model).map(v=>v.generation||'Standard');
  if(step===3){const v=models.find(x=>x.model===chosen.model&&x.generation===chosen.generation);const [a,b]=(v?.years||'2010–2020').split('–').map(Number);return Array.from({length:b-a+1},(_,i)=>String(b-i));}
  if(step===4)return sampleEngines[chosen.make||'']||[t('vehicle.fallbackPetrol'),t('vehicle.fallbackDiesel'),t('vehicle.fallbackOther')];
  return detailsOptions.map(option=>option.label);
 },[step,models,chosen,t]);
 const currentValue=step===0?chosen.make:step===1?chosen.model:step===2?chosen.generation:step===3?chosen.year:step===4?chosen.engine:[chosen.fuel,chosen.transmission].filter(Boolean).join(' · ');
 const applyChoice=(base:Partial<Vehicle>,value:string):Partial<Vehicle>=>{
  const next={...base};
  if(step===0)return {make:value};
  if(step===1){const v=models.find(x=>x.model===value);return {...next,model:value,generation:v?.generation,id:v?.id,years:v?.years,image:v?.image,category:v?.category};}
  if(step===2){const v=models.find(x=>x.model===chosen.model&&x.generation===value);return {...next,generation:value,id:v?.id,years:v?.years,image:v?.image,category:v?.category};}
  if(step===3)return {...next,year:value};
  if(step===4)return {...next,engine:value};
  const detail=detailsOptions.find(option=>option.label===value);return {...next,fuel:detail?.fuel||'Unknown',transmission:detail?.transmission||'Unknown'};
 };
 const choose=(value:string)=>{
  const next=applyChoice(chosen,value);setChosen(next);setQuery('');
  if(step<5){setStep(step+1);return;}
  const v=vehicleOptions.find(x=>x.id===next.id);
  if(v)onSelect({...v,...next,id:v.id,make:v.make,model:v.model,years:v.years,category:v.category,image:v.image});
 };
 const filtered=options.filter(x=>x.toLowerCase().includes(query.toLowerCase()));
 const reset=()=>{setStep(0);setChosen({});setQuery('');};
 return <section className="garage-wizard">
  <div className="wizard-top"><div><span className="garage-kicker">TUNCAR GARAGE · {t('vehicle.identification')}</span><h2>{t('vehicle.title')}</h2><p>{t('vehicle.subtitle')}</p></div><div className="wizard-step-count">{t('vehicle.step')} {step+1} <span>/ {steps.length}</span></div></div>
  <div className="wizard-progress">{steps.map((s,i)=><button key={s} className={'wizard-progress-step '+(i===step?'active':i<step?'done':'')} onClick={()=>{if(i<=step)setStep(i);}}><span>{i<step?<Check size={13}/>:i+1}</span><small>{stepLabel(s)}</small></button>)}</div>
  <div className="wizard-body" key={step}><div className="wizard-main">
   <div className="wizard-step-heading"><div><span className="eyebrow" style={{color:'var(--teal)'}}>{t('vehicle.step')} {step+1} {t('vehicle.of')} {steps.length}</span><h3>{[t('vehicle.chooseBrand'),t('vehicle.chooseModel'),t('vehicle.chooseGeneration'),t('vehicle.chooseYear'),t('vehicle.chooseEngine'),t('vehicle.chooseDetails')][step]}</h3><p>{[t('vehicle.helpBrand'),t('vehicle.helpModel'),t('vehicle.helpGeneration'),t('vehicle.helpYear'),t('vehicle.helpEngine'),t('vehicle.helpDetails')][step]}</p></div></div>
   <label className="wizard-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t('vehicle.search')+' '+stepLabel(steps[step]).toLowerCase()+'…'}/></label>
   <div className="wizard-options">{filtered.map(value=><button key={value} onClick={()=>choose(value)} className={'wizard-option '+(currentValue===value?'chosen':'')}><span className="wizard-option-icon">{step===0?value.slice(0,2).toUpperCase():step===3?value:step===5?'⚙':'›'}</span><span><strong>{value}</strong><small>{step===0?t('vehicle.manufacturer'):step===1?t('vehicle.modelFamily'):step===2?t('vehicle.platform'):step===3?t('vehicle.modelYear'):step===4?t('vehicle.engineVerify'):t('vehicle.fuelGearbox')}</small></span>{currentValue===value&&<Check size={18}/>}</button>)}</div>
   <div className="wizard-hint"><Check size={14}/> {t('vehicle.autoAdvance')}</div>
  </div><aside className="wizard-confirm-panel"><div className="wizard-preview-car" style={{backgroundImage:chosen.image?'linear-gradient(0deg,rgba(9,28,32,.8),transparent),url('+chosen.image+')':undefined}}><span>{t('vehicle.yourVehicle')}</span><strong>{[chosen.make,chosen.model,chosen.generation].filter(Boolean).join(' ')||t('vehicle.notSelected')}</strong></div><div className="wizard-summary"><span>{t('vehicle.summary')}</span>{steps.map(s=>{const val=s==='brand'?chosen.make:s==='model'?chosen.model:s==='generation'?chosen.generation:s==='year'?chosen.year:s==='engine'?chosen.engine:detailsLabel(chosen.fuel,chosen.transmission);return <div className="wizard-summary-line" key={s}><small>{stepLabel(s)}</small><b>{val||'—'}</b></div>;})}</div><div className="wizard-actions">{step>0&&<button className="ghost-btn" onClick={()=>setStep(step-1)}><ChevronLeft size={15}/> {t('vehicle.back')}</button>}<button className="ghost-btn" onClick={reset}>{t('vehicle.reset')}</button></div><small className="wizard-touch-note">{t('vehicle.noConfirm')}</small></aside></div>
  <div className="wizard-footnote">{t('vehicle.disclaimer')}</div>
 </section>;
}
