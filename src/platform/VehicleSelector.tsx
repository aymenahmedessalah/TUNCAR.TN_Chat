import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, Search } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import vehicleDatabase from '../data/vehicles.json';

export type Vehicle = {
 id:string; make:string; model:string; years:string; category:string; image:string;
 generation?:string; year?:string; engine?:string; fuel?:string; transmission?:string;
 catalogGeneration?:string; catalogVariant?:string; photos?:Record<string,string>;
};
type Variant = { name:string; energy?:string; phase?:string; engine?:string; ecu?:string };
type GenerationData = { production_years?:string; phases?:{name:string;years?:string}[]; transmissions?:string[]; variants?:Variant[] };
type ModelData = GenerationData & { [key:string]: unknown };
type BrandData = { models:Record<string,ModelData> };
type GenerationOption = { key:string; label:string; years:string; variants:Variant[]; transmissions:string[]; phase?:string };
const database = vehicleDatabase as Record<string,BrandData>;

const knownVehicles:Vehicle[]=[
 {id:'golf7',make:'Volkswagen',model:'Golf',generation:'VII (Mk7)',years:'2013–2020',category:'Hatchback',image:'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1100&q=85'},
 {id:'golf6',make:'Volkswagen',model:'Golf',generation:'VI (Mk6)',years:'2008–2013',category:'Hatchback',image:'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1100&q=85'},
 {id:'clio4',make:'Renault',model:'Clio',generation:'IV',years:'2012–2019',category:'Hatchback',image:'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1100&q=85'},
 {id:'208',make:'Peugeot',model:'208',generation:'I',years:'2012–2019',category:'Hatchback',image:'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1100&q=85'},
 {id:'megane3',make:'Renault',model:'Mégane',generation:'III',years:'2008–2016',category:'Compact',image:'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1100&q=85'},
 {id:'i20',make:'Hyundai',model:'i20',generation:'II',years:'2014–2020',category:'Hatchback',image:'https://images.unsplash.com/photo-1542362567-b07e54358753?auto=format&fit=crop&w=1100&q=85'},
 {id:'logan',make:'Dacia',model:'Logan',generation:'II',years:'2012–2020',category:'Sedan',image:'https://images.unsplash.com/photo-1507136566006-cfc505b114fc?auto=format&fit=crop&w=1100&q=85'},
 {id:'bmw3',make:'BMW',model:'3 Series',generation:'F30/F31',years:'2012–2018',category:'Sedan',image:'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1100&q=85'}
];
export const vehicleOptions:Vehicle[]=knownVehicles;

type StepKey='brand'|'model'|'generation'|'year'|'engine'|'details';
const slug=(value:string)=>value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const brandLogo=(brand:string)=>'/logos/'+slug(brand)+'.svg';
const parseYears=(value?:string)=>{
 if(!value)return [];
 const matches=value.match(/\d{4}/g)?.map(Number)||[];
 if(matches.length===0)return [];
 const start=matches[0],end=matches.length>1?matches[matches.length-1]:start;
 if(end<start||end-start>80)return [String(start)];
 return Array.from({length:end-start+1},(_,i)=>String(end-i));
};
const yearRange=(value?:string)=>{
 const years=parseYears(value);
 return years.length?years[years.length-1]+'–'+years[0]:(value||'Years not specified');
};
const modelGenerations=(model:ModelData):GenerationOption[]=>{
 if(Array.isArray(model.phases)){
  return model.phases.map(phase=>{
   const years=phase.years||phase.name.match(/\(([^)]+)\)/)?.[1]||'';
   const phaseKey=phase.name.split(' (')[0];
   const variants=(model.variants||[]).filter(v=>!v.phase||v.phase===phase.name||v.phase===phaseKey||phase.name.startsWith(v.phase));
   return {key:phase.name,label:phase.name,years,variants,transmissions:model.transmissions||[],phase:phase.name};
  });
 }
 return Object.entries(model).filter(([,value])=>value&&typeof value==='object').map(([key,value])=>{
  const generation=value as GenerationData;
  return {key,label:key,years:generation.production_years||'',variants:generation.variants||[],transmissions:generation.transmissions||model.transmissions||[]};
 });
};
const fuelLabel=(energy?:string)=>energy==='petrol'?'Petrol':energy==='diesel'?'Diesel':energy==='hybrid'?'Hybrid':energy==='electric'?'Electric':energy||'Unknown';
const legacyId=(make:string,model:string,generation:string)=>{
 const aliases:[string,string,string,string][]=[
  ['Volkswagen','Golf','VII (Mk7)','golf7'],['Volkswagen','Golf','VI (Mk6)','golf6'],
  ['Renault','Clio','IV','clio4'],['Peugeot','208','I','208'],['Renault','Mégane','III','megane3'],
  ['Hyundai','i20','II','i20'],['Dacia','Logan','II','logan'],['BMW','3 Series','F30/F31','bmw3']
 ];
 const found=aliases.find(([a,b,c])=>a===make&&b===model&&(generation.includes(c)||c.includes(generation)));
 if(make==='Volkswagen'&&model.includes('Golf')&&model.includes('Mk7'))return 'golf7';
 if(make==='Volkswagen'&&model.includes('Golf')&&model.includes('Mk6'))return 'golf6';
 if(make==='Peugeot'&&model==='208')return '208';
 if(make==='Dacia'&&model.startsWith('Logan')&&model.includes('Mk2'))return 'logan';
 if(make==='BMW'&&model==='3 Series'&&generation==='F30')return 'bmw3';
 return found?found[3]:slug(make)+'-'+slug(model)+'-'+slug(generation);
};

export default function VehicleSelector({onSelect}:{onSelect:(v:Vehicle)=>void;selectedId?:string}){
 const {t}=useLanguage();
 const [step,setStep]=useState(0);
 const [chosen,setChosen]=useState<Partial<Vehicle>&{catalogGeneration?:string;catalogVariant?:string}>({});
 const [query,setQuery]=useState('');
 const [modelPhotos,setModelPhotos]=useState<Record<string,string>>({});
 const [photoLoading,setPhotoLoading]=useState(false);
 const [activePhoto,setActivePhoto]=useState('threeQuarter');
 const photoTypes=[
  {key:'top',label:'Top view',query:'top view'},
  {key:'side',label:'Side view',query:'side view'},
  {key:'threeQuarter',label:'3/4 view',query:'three quarter view'},
  {key:'technical',label:'Technical drawing',query:'technical drawing'}
 ] as const;
 const photoKey=(make:string,model:string,generation:string)=>[make,model,generation].join('|').toLowerCase();
 useEffect(()=>{
  if(!chosen.make||!chosen.model)return;
  const generation=chosen.generation||'';
  const key=photoKey(chosen.make,chosen.model,generation);
  const saved=localStorage.getItem('tuncar:vehicle-photos:'+key);
  if(saved){try{setModelPhotos(JSON.parse(saved));}catch{setModelPhotos({});}}
  else setModelPhotos({});
  let cancelled=false;
  setPhotoLoading(true);
  const searchPhoto=async(view:string)=>{
   const searchText=(chosen.make+' '+chosen.model+' '+generation+' car '+view).trim();
   const url='https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch='+encodeURIComponent('filetype:bitmap '+searchText)+'&gsrnamespace=6&gsrlimit=1&prop=imageinfo&iiprop=url&iiurlwidth=1000&format=json&origin=*';
   try{
    const response=await fetch(url);
    if(!response.ok)return null;
    const data=await response.json();
    const page=Object.values(data.query?.pages||{})[0] as any;
    const info=page?.imageinfo?.[0];
    return info?.thumburl||info?.url||null;
   }catch{return null;}
  };
  Promise.all(photoTypes.map(async item=>[item.key,await searchPhoto(item.query)] as const)).then(results=>{
   if(cancelled)return;
   const photos=Object.fromEntries(results.filter(([,url])=>!!url)) as Record<string,string>;
   setModelPhotos(photos);
   if(Object.keys(photos).length)localStorage.setItem('tuncar:vehicle-photos:'+key,JSON.stringify(photos));
   setPhotoLoading(false);
  });
  return()=>{cancelled=true;};
 },[chosen.make,chosen.model,chosen.generation]);
 const activeImage=modelPhotos[activePhoto]||modelPhotos.threeQuarter||modelPhotos.side||modelPhotos.top||modelPhotos.technical||chosen.image||'';

 const stepLabel=(s:StepKey)=>t('vehicle.'+s);
 const brands=useMemo(()=>Object.keys(database).sort((a,b)=>a.localeCompare(b)),[]);
 const modelNames=useMemo(()=>Object.keys(database[chosen.make||'']?.models||{}).sort((a,b)=>a.localeCompare(b)),[chosen.make]);
 const selectedModel=chosen.make&&chosen.model?database[chosen.make]?.models[chosen.model]:undefined;
 const generations=useMemo(()=>selectedModel?modelGenerations(selectedModel):[],[selectedModel]);
 const selectedGeneration=generations.find(g=>g.key===chosen.catalogGeneration)||generations.find(g=>g.label===chosen.generation);
 const yearOptions=useMemo(()=>parseYears(selectedGeneration?.years),[selectedGeneration]);
 const variants=useMemo(()=>{
  if(!selectedGeneration)return [];
  return selectedGeneration.variants;
 },[selectedGeneration]);
 const engineOptions=useMemo(()=>[...new Set(variants.map(v=>v.name).filter(Boolean))],[variants]);
 const detailOptions=useMemo(()=>{
  const fuels=[...new Set(variants.map(v=>fuelLabel(v.energy)))];
  const transmissions=selectedGeneration?.transmissions||[];
  const fuelsToShow=fuels.length?fuels:['Unknown'];
  const gears=transmissions.length?transmissions:['Unknown'];
  return fuelsToShow.flatMap(fuel=>gears.map(transmission=>({label:fuel+' · '+transmission,fuel,transmission})));
 },[variants,selectedGeneration]);
 const steps:StepKey[]=['brand','model','generation','year','engine','details'];
 const options=useMemo(()=>{
  if(step===0)return brands;
  if(step===1)return modelNames;
  if(step===2)return generations.map(g=>g.label);
  if(step===3)return yearOptions.length?yearOptions:['Not specified'];
  if(step===4)return engineOptions.length?engineOptions:['Engine not listed'];
  return detailOptions.map(option=>option.label);
 },[step,brands,modelNames,generations,yearOptions,engineOptions,detailOptions]);
 const currentValue=step===0?chosen.make:step===1?chosen.model:step===2?chosen.generation:step===3?chosen.year:step===4?chosen.engine:[chosen.fuel,chosen.transmission].filter(Boolean).join(' · ');
 const choose=(value:string)=>{
  setQuery('');
  if(step===0){setChosen({make:value});setStep(1);return;}
  if(step===1){setChosen({...chosen,model:value,generation:undefined,catalogGeneration:undefined,year:undefined,engine:undefined});setStep(2);return;}
  if(step===2){
   const generation=generations.find(g=>g.label===value);
   setChosen({...chosen,generation:value,catalogGeneration:generation?.key,years:generation?yearRange(generation.years):'',year:undefined,engine:undefined});
   setStep(3);return;
  }
  if(step===3){setChosen({...chosen,year:value==='Not specified'?'':value,engine:undefined});setStep(4);return;}
  if(step===4){setChosen({...chosen,engine:value==='Engine not listed'?'':value});setStep(5);return;}
  const detail=detailOptions.find(option=>option.label===value);
  const make=chosen.make||'',model=chosen.model||'',generation=chosen.generation||'';
  const legacy=knownVehicles.find(v=>v.id===legacyId(make,model,generation));
  const variant=variants.find(v=>v.name===chosen.engine);
  const finalVehicle:Vehicle={
   id:legacy?.id||legacyId(make,model,generation),make,model,generation,
   years:chosen.years||'Years not specified',year:chosen.year,engine:chosen.engine,
   fuel:detail?.fuel||'Unknown',transmission:detail?.transmission||'Unknown',
   category:legacy?.category||'Vehicle',image:activeImage||legacy?.image||'',photos:modelPhotos,
   catalogGeneration:chosen.catalogGeneration,catalogVariant:variant?.engine||variant?.name
  };
  onSelect(finalVehicle);
 };
 const filtered=options.filter(x=>x.toLowerCase().includes(query.toLowerCase()));
 const reset=()=>{setStep(0);setChosen({});setQuery('');};
 return <section className="garage-wizard">
  <div className="wizard-top"><div><span className="garage-kicker">TUNCAR GARAGE · {t('vehicle.identification')}</span><h2>{t('vehicle.title')}</h2><p>{t('vehicle.subtitle')}</p></div><div className="wizard-step-count">{t('vehicle.step')} {step+1} <span>/ {steps.length}</span></div></div>
  <div className="wizard-progress">{steps.map((s,i)=><button key={s} className={'wizard-progress-step '+(i===step?'active':i<step?'done':'')} onClick={()=>{if(i<=step)setStep(i);}}><span>{i<step?<Check size={13}/>:i+1}</span><small>{stepLabel(s)}</small></button>)}</div>
  <div className="wizard-body" key={step}><div className="wizard-main">
   <div className="wizard-step-heading"><div><span className="eyebrow" style={{color:'var(--teal)'}}>{t('vehicle.step')} {step+1} {t('vehicle.of')} {steps.length}</span><h3>{[t('vehicle.chooseBrand'),t('vehicle.chooseModel'),t('vehicle.chooseGeneration'),t('vehicle.chooseYear'),t('vehicle.chooseEngine'),t('vehicle.chooseDetails')][step]}</h3><p>{[t('vehicle.helpBrand'),t('vehicle.helpModel'),t('vehicle.helpGeneration'),t('vehicle.helpYear'),t('vehicle.helpEngine'),t('vehicle.helpDetails')][step]}</p></div></div>
   <label className="wizard-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t('vehicle.search')+' '+stepLabel(steps[step]).toLowerCase()+'…'}/></label>
   <div className="wizard-options">{filtered.map(value=><button key={value} onClick={()=>choose(value)} className={'wizard-option '+(currentValue===value?'chosen':'')}>
    <span className={'wizard-option-icon '+(step===0?'wizard-brand-icon':'')}>{step===0?<img className="wizard-brand-logo" src={brandLogo(value)} alt={value+' logo'} loading="lazy"/>:step===3?value:step===5?'⚙':'›'}</span>
    <span><strong>{value}</strong><small>{step===0?t('vehicle.manufacturer'):step===1?t('vehicle.modelFamily'):step===2?t('vehicle.platform'):step===3?t('vehicle.modelYear'):step===4?t('vehicle.engineVerify'):t('vehicle.fuelGearbox')}</small></span>{currentValue===value&&<Check size={18}/>}</button>)}</div>
   <div className="wizard-hint"><Check size={14}/> {t('vehicle.autoAdvance')}</div>
  </div><aside className="wizard-confirm-panel"><div className="wizard-preview-car" style={{backgroundImage:activeImage?'linear-gradient(0deg,rgba(9,28,32,.82),rgba(9,28,32,.08)),url('+activeImage+')':undefined,backgroundSize:'cover',backgroundPosition:'center'}}><span>{t('vehicle.yourVehicle')}</span><strong>{[chosen.make,chosen.model,chosen.generation].filter(Boolean).join(' ')||t('vehicle.notSelected')}</strong>{photoLoading&&<small className="vehicle-photo-status">Loading vehicle photos…</small>}</div>
   {(chosen.make&&chosen.model)&&<div className="vehicle-photo-picker"><div className="vehicle-photo-heading"><b>Vehicle reference images</b><small>{chosen.make} {chosen.model} {chosen.generation||''}</small></div><div className="vehicle-photo-tabs">{photoTypes.map(photo=><button type="button" key={photo.key} className={activePhoto===photo.key?'active':''} onClick={()=>setActivePhoto(photo.key)}>{photo.label}</button>)}</div><div className="vehicle-photo-grid">{photoTypes.map(photo=><button type="button" key={photo.key} className={'vehicle-photo-tile '+(activePhoto===photo.key?'active':'')} onClick={()=>setActivePhoto(photo.key)}>{modelPhotos[photo.key]?<img src={modelPhotos[photo.key]} alt={chosen.make+' '+chosen.model+' '+photo.label} loading="lazy"/>:<span className="vehicle-photo-placeholder">{photoLoading?'Searching…':'No image found'}</span>}<small>{photo.label}</small></button>)}</div><small className="vehicle-photo-attribution">Prototype images from Wikimedia Commons search. Verify model accuracy and image licence before production use.</small></div>}
   <div className="wizard-summary"><span>{t('vehicle.summary')}</span>{steps.map(s=>{const val=s==='brand'?chosen.make:s==='model'?chosen.model:s==='generation'?chosen.generation:s==='year'?chosen.year:s==='engine'?chosen.engine:[chosen.fuel,chosen.transmission].filter(Boolean).join(' · ');return <div className="wizard-summary-line" key={s}><small>{stepLabel(s)}</small><b>{val||'—'}</b></div>;})}</div><div className="wizard-actions">{step>0&&<button className="ghost-btn" onClick={()=>setStep(step-1)}><ChevronLeft size={15}/> {t('vehicle.back')}</button>}<button className="ghost-btn" onClick={reset}>{t('vehicle.reset')}</button></div><small className="wizard-touch-note">{t('vehicle.noConfirm')}</small></aside></div>
  <div className="wizard-footnote">{t('vehicle.disclaimer')}</div>
 </section>;
}
