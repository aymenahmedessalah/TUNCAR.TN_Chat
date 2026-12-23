import { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, BadgeCheck, CarFront, CheckCircle2, LoaderCircle, Search } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Vehicle } from './VehicleSelector';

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
const label=(value:string|null|undefined)=>value||'Not provided by decoder';
export default function VinDecoder({initialVin,onVehicleSelect,onManualSelect}:{initialVin?:string;onVehicleSelect:(vehicle:Vehicle)=>void;onManualSelect:()=>void}){
  const [vin,setVin]=useState(initialVin||'');
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [result,setResult]=useState<DecodeResult|null>(null);
  useEffect(()=>{if(initialVin)setVin(initialVin.toUpperCase());},[initialVin]);
  const normalized=vin.toUpperCase().replace(/\s+/g,'');
  const valid=/^[A-HJ-NPR-Z0-9]{17}$/.test(normalized);
  const decode=async()=>{
    if(!valid||!supabase)return;
    setLoading(true);setError('');setResult(null);
    try{
      const {data,error:invokeError}=await supabase.functions.invoke('vin-decode',{body:{vin:normalized}});
      if(invokeError)throw invokeError;
      const decoded=data as DecodeResult;
      if(!decoded?.success)throw new Error(decoded?.message||'The VIN could not be identified by the current provider.');
      setResult(decoded);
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
      fuel:engine?.fuel||d.fuel||undefined,
      transmission:engine?.gearbox||d.transmission||undefined,
      catalogGeneration:engine?.generation_id,
      catalogVariant:engine?.engine_code||d.engineCode||undefined
    };
    onVehicleSelect(vehicle);
  };
  const d=result?.decoded;
  return <div style={{maxWidth:760,margin:'35px auto'}}>
    <div className="panel">
      <div className="eyebrow" style={{color:'var(--teal)'}}>TUNCAR · VIN IDENTIFICATION</div>
      <h1 style={{font:'800 27px Manrope',margin:'12px 0'}}>Identify your vehicle</h1>
      <p className="muted" style={{lineHeight:1.7,marginBottom:20}}>Enter the 17-character VIN. We decode the available manufacturer data, then match the exact engine and only show parts with verified fitment records.</p>
      <label className="muted" htmlFor="tuncar-vin">Vehicle Identification Number</label>
      <div className="form-row" style={{marginTop:7}}>
        <input id="tuncar-vin" className="field grow" maxLength={17} autoComplete="off" spellCheck={false} value={vin} onChange={e=>{setVin(e.target.value.toUpperCase().replace(/\s+/g,'').replace(/[^A-HJ-NPR-Z0-9]/g,''));setResult(null);setError('');}} placeholder="e.g. 1HGCM82633A004352"/>
        <button className="primary-btn" disabled={!valid||loading||!supabase} onClick={()=>void decode()}>{loading?<LoaderCircle size={16} className="spin"/>:<Search size={16}/>} {loading?'Decoding…':'Decode VIN'}</button>
      </div>
      <div className="muted" style={{fontSize:12,marginTop:8}}>{normalized.length}/17 · I, O and Q are not valid VIN characters.</div>
      {error&&<div className="notice" role="alert" style={{marginTop:14,display:'flex',gap:8,alignItems:'center'}}><AlertCircle size={17}/>{error}</div>}
      {d&&<section style={{marginTop:22,borderTop:'1px solid var(--line,#dce5e7)',paddingTop:20}}>
        <div style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'center',flexWrap:'wrap'}}>
          <div><span className="eyebrow" style={{color:'var(--teal)'}}>DECODE RESULT</span><h2 style={{margin:'7px 0'}}>{d.make||d.manufacturer||'Unknown manufacturer'} {d.model||''}</h2></div>
          <span className="notice" style={{display:'inline-flex',alignItems:'center',gap:6}}><BadgeCheck size={15}/>{result.confidence==='basic_vehicle_identified'?'Vehicle identified':'Partial identification'}</span>
        </div>
        <div className="layout-two" style={{marginTop:14}}>
          {[
            ['Model year',d.year],['Generation / series',d.series],['Body',d.body],['Engine',result.engine?.display_name||d.engine],['Engine code',result.engine?.engine_code||d.engineCode],['Displacement',d.displacement],['Fuel',result.engine?.fuel||d.fuel],['Transmission',result.engine?.gearbox||d.transmission],['Drive',d.drive],['Assembly country',d.plantCountry]
          ].map(([k,v])=><div className="panel" key={k} style={{padding:12}}><small className="muted">{k}</small><strong style={{display:'block',marginTop:4,fontSize:14}}>{label(v as string|null)}</strong></div>)}
        </div>
        <div className="notice" style={{marginTop:14}}>
          <div style={{display:'flex',alignItems:'center',gap:8}}><CheckCircle2 size={17}/><strong>Verified parts matching</strong></div>
          {result.engine
            ? <p style={{margin:'7px 0 0'}}>Exact engine record matched in TUNCAR. {result.compatibleParts?.length||0} verified part fitments found.</p>
            : <p style={{margin:'7px 0 0'}}>The decoder did not return an exact engine code that matches TUNCAR's engine catalogue. No part will be marked compatible until the engine is confirmed.</p>}
          {!!result.compatibleParts?.length&&<ul style={{margin:'10px 0 0',paddingInlineStart:20}}>{result.compatibleParts.map(p=><li key={p.id}>{p.parts?.name||'Part'} · {p.parts?.manufacturer_reference||p.parts?.oem_references?.[0]||'Reference not provided'} · {p.match_method||'Verified fitment'}</li>)}</ul>}
        </div>
        <div className="muted" style={{fontSize:12,marginTop:10}}>Data source: {result.provider||'VIN decoder'}{result.cached?' · cached result':''}. Raw VIN is not stored; only a one-way hash is cached.</div>
        <button className="primary-btn" style={{marginTop:16}} onClick={choose}><CarFront size={16}/> Confirm vehicle and continue <ArrowRight size={15}/></button>
      </section>}
      <div style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'center',flexWrap:'wrap',marginTop:20}}>
        <span className="muted" style={{fontSize:12}}>If the VIN provider cannot identify your imported vehicle, choose it manually.</span>
        <button className="ghost-btn" onClick={onManualSelect}>Select vehicle manually</button>
      </div>
    </div>
  </div>;
}
