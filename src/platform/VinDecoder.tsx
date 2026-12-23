import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { AlertCircle, ArrowRight, BadgeCheck, CarFront, CheckCircle2, LoaderCircle, Search } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Vehicle } from './VehicleSelector';
import { useLanguage } from '../context/LanguageContext';

type DecodeResult = {
  success:boolean; cached?:boolean; provider?:string; confidence?:string;
  decoded?:{
    make:string|null; model:string|null; year:string|null; manufacturer:string|null;
    vehicleType:string|null; body:string|null; series:string|null; trim:string|null;
    engine:string|null; engineCode:string|null; displacement:string|null; cylinders:string|null;
    fuel:string|null; transmission:string|null; drive:string|null; plantCountry:string|null; source:string;
  };
  engine?:{id:string;engine_code:string;display_name:string;displacement_cc:number|null;fuel:string|null;power_kw:number|null;gearbox:string|null;production_from:number|null;production_to:number|null;generation_id:string}|null;
  compatibleParts?:Array<{id:string;part_id:string;verification_status:string;match_method:string|null;confidence_score:number|null;parts:{id:string;name:string;manufacturer_reference:string|null;oem_references:string[]|null;brand:string|null}|null}>;
  error?:string; message?:string;
};
const label=(value:string|null|undefined,fallback='Not provided by decoder')=>value||fallback;
export default function VinDecoder({initialVin,onVehicleSelect,onManualSelect}:{initialVin?:string;onVehicleSelect:(vehicle:Vehicle)=>void;onManualSelect:()=>void}){
  const {lang}=useLanguage();
  const ar=lang==='ar', fr=lang==='fr';
  const wmiLoadingText=ar?'جارٍ تحديد الشركة المصنّعة…':fr?'Recherche du constructeur…':'Looking up manufacturer…';
  const wmiErrorText=ar?'تعذّر تحديد الشركة من المصدر الحالي لهذا الرمز.':fr?'Aucun constructeur trouvé pour ce code WMI.':'No manufacturer record found for this WMI in the current source.';
  const wmiUnavailableText=ar?'خدمة تحديد الشركة غير متاحة مؤقتاً.':fr?'La recherche du constructeur est temporairement indisponible.':'Live manufacturer lookup is temporarily unavailable.';
  const wmiLiveText=ar?'تحديد مباشر للشركة المصنّعة':fr?'Identification constructeur en direct':'Live manufacturer identification';
  const words=ar?{title:'تحديد السيارة برقم الهيكل',help:'أدخل رقم VIN من 17 خانة. سنفكّ البيانات المتاحة ثم نطابق المحرك والقطع المؤكدة.',label:'رقم تعريف السيارة VIN',decode:'حلّل VIN',decoding:'جارٍ التحليل…',invalid:'الأحرف I وO وQ غير مقبولة في رقم VIN.',result:'نتيجة التحليل',identified:'تم تحديد السيارة',partial:'تحديد جزئي',year:'سنة الصنع',generation:'الفئة / الجيل',body:'نوع الهيكل',engine:'المحرك',engineCode:'رمز المحرك',displacement:'السعة',fuel:'الوقود',transmission:'ناقل الحركة',drive:'نظام الدفع',country:'بلد التجميع',fit:'مطابقة القطع المؤكدة',exact:'تمت مطابقة المحرك بدقة في قاعدة TUNCAR.',none:'لم يرجع المصدر رمز محرك مطابقاً. لن نعتبر أي قطعة متوافقة قبل تأكيد المحرك.',parts:'قطع مؤكدة متوافقة',confirm:'تأكيد السيارة ومواصلة البحث',manual:'اختيار السيارة يدوياً',fallback:'إذا لم يتعرف المصدر على السيارة المستوردة، يمكنك اختيارها يدوياً.',missing:'غير متوفر في بيانات المصدر',source:'مصدر البيانات',stored:'لا نخزن رقم VIN الأصلي؛ يتم حفظ بصمته المشفرة فقط.'}:fr?{title:'Identifier le véhicule par VIN',help:'Saisissez le VIN de 17 caractères. Nous décodons les données disponibles puis vérifions le moteur et les pièces compatibles.',label:'Numéro d’identification VIN',decode:'Décoder le VIN',decoding:'Décodage…',invalid:'Les caractères I, O et Q ne sont pas autorisés dans un VIN.',result:'Résultat du décodage',identified:'Véhicule identifié',partial:'Identification partielle',year:'Année modèle',generation:'Série / génération',body:'Carrosserie',engine:'Moteur',engineCode:'Code moteur',displacement:'Cylindrée',fuel:'Carburant',transmission:'Transmission',drive:'Transmission intégrale',country:'Pays d’assemblage',fit:'Compatibilité des pièces vérifiées',exact:'Le moteur exact a été trouvé dans la base TUNCAR.',none:'Le décodeur n’a pas fourni de code moteur correspondant. Aucune pièce ne sera déclarée compatible avant confirmation.',parts:'Pièces compatibles vérifiées',confirm:'Confirmer le véhicule et continuer',manual:'Choisir le véhicule manuellement',fallback:'Si le VIN du véhicule importé ne peut pas être identifié, sélectionnez-le manuellement.',missing:'Non fourni par le décodeur',source:'Source des données',stored:'Le VIN brut n’est pas enregistré ; seul son hash est mis en cache.'}:{title:'Identify your vehicle',help:'Enter the 17-character VIN. We decode available data, then match the exact engine and verified compatible parts.',label:'Vehicle Identification Number',decode:'Decode VIN',decoding:'Decoding…',invalid:'I, O and Q are not valid VIN characters.',result:'Decode result',identified:'Vehicle identified',partial:'Partial identification',year:'Model year',generation:'Generation / series',body:'Body',engine:'Engine',engineCode:'Engine code',displacement:'Displacement',fuel:'Fuel',transmission:'Transmission',drive:'Drive',country:'Assembly country',fit:'Verified parts matching',exact:'Exact engine record matched in TUNCAR.',none:'The decoder did not return an exact engine code matching TUNCAR. No part will be marked compatible until the engine is confirmed.',parts:'Verified compatible parts',confirm:'Confirm vehicle and continue',manual:'Select vehicle manually',fallback:'If the VIN provider cannot identify your imported vehicle, choose it manually.',missing:'Not provided by decoder',source:'Data source',stored:'Raw VIN is not stored; only its one-way hash is cached.'};
  const [vin,setVin]=useState((initialVin||'').toUpperCase().padEnd(17,' ').slice(0,17));
  const vinRefs=useRef<Array<HTMLInputElement|null>>([]);
  const rtl=ar;
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [result,setResult]=useState<DecodeResult|null>(null);
  const [wmi,setWmi]=useState<{make:string;manufacturer:string;vehicleType:string}|null>(null);
  const [wmiLoading,setWmiLoading]=useState(false);
  const [wmiError,setWmiError]=useState('');
  const [confirmedDisplacement,setConfirmedDisplacement]=useState('');
  const [confirmedFuel,setConfirmedFuel]=useState('');
  useEffect(()=>{if(initialVin)setVin(initialVin.toUpperCase().padEnd(17,' ').slice(0,17));},[initialVin]);
  const normalized=vin.toUpperCase().padEnd(17,' ').slice(0,17);
  const wmiPrefix=normalized.slice(0,3);
  const hasWmi=/^[A-HJ-NPR-Z0-9]{3}$/.test(wmiPrefix);
  const filledCount=normalized.replace(/\s/g,'').length;
  useEffect(()=>{
    setWmi(null);setWmiError('');
    if(!hasWmi)return;
    const controller=new AbortController();
    const timer=window.setTimeout(async()=>{
      setWmiLoading(true);
      try{
        const response=await fetch('https://vpic.nhtsa.dot.gov/api/vehicles/DecodeWMI/'+encodeURIComponent(wmiPrefix)+'?format=json',{signal:controller.signal});
        if(!response.ok)throw new Error('WMI lookup unavailable');
        const payload=await response.json();
        const row=payload?.Results?.[0];
        if(row&&(row.Make||row.ManufacturerName))setWmi({make:row.Make||'',manufacturer:row.ManufacturerName||'',vehicleType:row.VehicleType||''});
        else setWmiError(wmiErrorText);
      }catch(error){if(!controller.signal.aborted)setWmiError(wmiUnavailableText);}
      finally{if(!controller.signal.aborted)setWmiLoading(false);}
    },250);
    return ()=>{window.clearTimeout(timer);controller.abort();};
  },[wmiPrefix,hasWmi,wmiErrorText,wmiUnavailableText]);
  const valid=/^[A-HJ-NPR-Z0-9]{17}$/.test(normalized);
  const updateVin=(value:string)=>{setVin(value.slice(0,17));setResult(null);setError('');};
  const focusVin=(index:number)=>{if(index>=0&&index<17)vinRefs.current[index]?.focus();};
  const handleVinChange=(index:number,raw:string)=>{
    const clean=raw.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g,'');
    if(clean.length>1){
      const pasted=normalized.split('');
      clean.split('').forEach((ch,i)=>{if(index+i<17)pasted[index+i]=ch;});
      updateVin(pasted.join('').slice(0,17));focusVin(Math.min(index+clean.length,16));return;
    }
    const chars=normalized.split('');
    chars[index]=clean||' ';
    updateVin(chars.join(''));
    if(clean&&index<16)focusVin(index+1);
  };
  const handleVinKeyDown=(index:number,e:KeyboardEvent<HTMLInputElement>)=>{
    if(e.key==='Backspace'&&normalized[index]===' '){e.preventDefault();if(index>0){const chars=normalized.split('');chars[index-1]=' ';updateVin(chars.join(''));focusVin(index-1);}}
    else if(e.key==='ArrowLeft'){e.preventDefault();focusVin(index+(rtl?1:-1));}
    else if(e.key==='ArrowRight'){e.preventDefault();focusVin(index+(rtl?-1:1));}
    else if(e.key==='Delete'){const chars=normalized.split('');chars[index]=' ';updateVin(chars.join(''));}
  };
  const handleVinPaste=(e:ClipboardEvent<HTMLInputElement>)=>{
    const pasted=e.clipboardData.getData('text').toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g,'');
    if(pasted.length>1){e.preventDefault();updateVin(pasted.slice(0,17));focusVin(Math.min(pasted.length,16));}
  };
  const decode=async()=>{
    if(!valid||!supabase)return;
    setLoading(true);setError('');setResult(null);
    try{
      const {data,error:invokeError}=await supabase.functions.invoke('vin-decode',{body:{vin:normalized}});
      if(invokeError)throw invokeError;
      const decoded=data as DecodeResult;
      if(!decoded?.success)throw new Error(decoded?.message||'The VIN could not be identified by the current provider.');
      setResult(decoded);
      setConfirmedDisplacement(decoded.engine?.displacement_cc?String(decoded.engine.displacement_cc):decoded.decoded?.displacement||'');
      setConfirmedFuel(decoded.engine?.fuel||decoded.decoded?.fuel||'');
    }catch(e){setError(e instanceof Error?e.message:'VIN decoding failed. Please try again.');}
    finally{setLoading(false);}
  };
  const choose=()=>{
    if(!result?.decoded)return;
    const d=result.decoded,engine=result.engine;
    const vehicle:Vehicle={
      id:engine?.id||('vin-'+normalized.slice(-6).toLowerCase()),
      make:d.make||d.manufacturer||'Unknown make',
      model:d.model||'Vehicle identified by VIN',
      generation:d.series||d.trim||'Generation not confirmed',
      years:d.year||'Year not confirmed',
      year:d.year||undefined,
      category:d.body||d.vehicleType||'Vehicle',
      image:'',
      engine:engine?.engine_code||d.engineCode||d.engine||undefined,
      fuel:confirmedFuel||engine?.fuel||d.fuel||undefined,
      transmission:engine?.gearbox||d.transmission||undefined,
      catalogGeneration:engine?.generation_id,
      catalogVariant:engine?.engine_code||d.engineCode||undefined,
      displacement:confirmedDisplacement||undefined
    };
    onVehicleSelect(vehicle);
  };
  const d=result?.decoded;
  return <div style={{maxWidth:760,margin:'35px auto'}}>
    <div className="panel">
      <div className="eyebrow" style={{color:'var(--teal)'}}>TUNCAR · VIN IDENTIFICATION</div>
      <h1 style={{font:'800 27px Manrope',margin:'12px 0'}}>{words.title}</h1>
      <p className="muted" style={{lineHeight:1.7,marginBottom:20}}>{words.help}</p>
      <label className="muted" htmlFor="tuncar-vin">{words.label}</label>
      <div style={{marginTop:10}}>
        <div role="group" aria-label={words.label} dir={rtl?'rtl':'ltr'} style={{display:'grid',gridTemplateColumns:'repeat(17,minmax(0,1fr))',gap:'clamp(2px,0.65vw,6px)',width:'100%'}}>
          {Array.from({length:17},(_,index)=><input key={index} ref={node=>{vinRefs.current[index]=node;}} aria-label={(ar?'الخانة ':'VIN character ')+(index+1)} className="field" value={normalized[index]===' '?'':normalized[index]} onChange={e=>handleVinChange(index,e.target.value)} onKeyDown={e=>handleVinKeyDown(index,e)} onPaste={handleVinPaste} maxLength={1} autoComplete="off" autoCapitalize="characters" spellCheck={false} inputMode="text" style={{width:'100%',minWidth:0,height:'clamp(38px,7vw,48px)',padding:0,textAlign:'center',fontSize:'clamp(11px,2.5vw,16px)',fontWeight:800,direction:'ltr',borderColor:normalized[index]?'var(--teal)':'var(--line,#dce5e7)',borderRadius:7}}/>)}
        </div>
        <div className="form-row" style={{marginTop:12,justifyContent:'space-between',alignItems:'center',flexWrap:'wrap'}}>
          <span className="muted" style={{fontSize:12}}>{filledCount}/17 · {words.invalid}</span>
          <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
            <button type="button" className="ghost-btn" onClick={()=>{updateVin(' '.repeat(17));focusVin(0);}} disabled={!normalized.length}>{ar?'مسح الكل':fr?'Effacer':'Clear'}</button>
            <button type="button" className="primary-btn" disabled={!valid||loading||!supabase} onClick={()=>void decode()}>{loading?<LoaderCircle size={16} className="spin"/>:<Search size={16}/>} {loading?words.decoding:words.decode}</button>
          </div>
        </div>
      </div>
      <div className="muted" style={{fontSize:12,marginTop:8}}>{normalized.length}/17 · {words.invalid}</div>
      {hasWmi&&<div className="notice" aria-live="polite" style={{marginTop:12}}>
        {wmiLoading?<span>{wmiLoadingText}</span>:wmi?<><strong>{wmi.make||wmi.manufacturer}</strong>{wmi.vehicleType?' · '+wmi.vehicleType:''}<small style={{display:'block',marginTop:3}}>WMI {normalized.slice(0,3)} · {wmiLiveText}</small></>:wmiError?<span>{wmiError}</span>:<span>Checking manufacturer…</span>}
      </div>}
      {error&&<div className="notice" role="alert" style={{marginTop:14,display:'flex',gap:8,alignItems:'center'}}><AlertCircle size={17}/>{error}</div>}
      {d&&<section style={{marginTop:22,borderTop:'1px solid var(--line,#dce5e7)',paddingTop:20}}>
        <div style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'center',flexWrap:'wrap'}}>
          <div><span className="eyebrow" style={{color:'var(--teal)'}}>{words.result}</span><h2 style={{margin:'7px 0'}}>{d.make||d.manufacturer||'Unknown manufacturer'} {d.model||''}</h2></div>
          <span className="notice" style={{display:'inline-flex',alignItems:'center',gap:6}}><BadgeCheck size={15}/>{result.confidence==='basic_vehicle_identified'?words.identified:words.partial}</span>
        </div>
        <div className="layout-two" style={{marginTop:14}}>
          {[
            [words.year,d.year],[words.generation,d.series],[words.body,d.body],[words.engine,result.engine?.display_name||d.engine],[words.engineCode,result.engine?.engine_code||d.engineCode],[words.displacement,d.displacement],[words.fuel,result.engine?.fuel||d.fuel],[words.transmission,result.engine?.gearbox||d.transmission],[words.drive,d.drive],[words.country,d.plantCountry]
          ].map(([k,v])=><div className="panel" key={String(k)} style={{padding:12}}><small className="muted">{k}</small><strong style={{display:'block',marginTop:4,fontSize:14}}>{label(v as string|null,words.missing)}</strong></div>)}
        </div>
        <div className="panel" style={{marginTop:14,padding:14}}>
          <strong>{ar?'تأكيد معلومات المحرك':fr?'Confirmer les données moteur':'Confirm engine details'}</strong>
          <p className="muted" style={{fontSize:12,margin:'5px 0 12px'}}>{ar?'راجع السعة والوقود وصحّح القيم إذا لزم قبل اعتماد السيارة.':fr?'Vérifiez la cylindrée et le carburant avant de confirmer le véhicule.':'Review displacement and fuel, and correct them if needed before confirming the vehicle.'}</p>
          <div className="layout-two">
            <label className="muted">{words.displacement}<input className="field" style={{display:'block',width:'100%',marginTop:5}} value={confirmedDisplacement} onChange={e=>setConfirmedDisplacement(e.target.value)} placeholder={words.missing}/></label>
            <label className="muted">{words.fuel}<input className="field" style={{display:'block',width:'100%',marginTop:5}} value={confirmedFuel} onChange={e=>setConfirmedFuel(e.target.value)} placeholder={words.missing}/></label>
          </div>
        </div>
        <div className="notice" style={{marginTop:14}}>
          <div style={{display:'flex',alignItems:'center',gap:8}}><CheckCircle2 size={17}/><strong>{words.fit}</strong></div>
          {result.engine
            ? <p style={{margin:'7px 0 0'}}>{words.exact} {result.compatibleParts?.length||0} {words.parts.toLowerCase()}.</p>
            : <p style={{margin:'7px 0 0'}}>{words.none}</p>}
          {!!result.compatibleParts?.length&&<ul style={{margin:'10px 0 0',paddingInlineStart:20}}>{result.compatibleParts.map(p=><li key={p.id}>{p.parts?.name||'Part'} · {p.parts?.manufacturer_reference||p.parts?.oem_references?.[0]||'Reference not provided'} · {p.match_method||'Verified fitment'}</li>)}</ul>}
        </div>
        <div className="muted" style={{fontSize:12,marginTop:10}}>{words.source}: {result.provider||'VIN decoder'}{result.cached?' · cached result':''}. {words.stored}</div>
        <button className="primary-btn" style={{marginTop:16}} onClick={choose}><CarFront size={16}/> {words.confirm} <ArrowRight size={15}/></button>
      </section>}
      <div style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'center',flexWrap:'wrap',marginTop:20}}>
        <span className="muted" style={{fontSize:12}}>{words.fallback}</span>
        <button className="ghost-btn" onClick={onManualSelect}>{words.manual}</button>
      </div>
    </div>
  </div>;
}
