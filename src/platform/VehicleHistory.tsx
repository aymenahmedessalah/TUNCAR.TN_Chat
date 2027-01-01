import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, BadgeCheck, CarFront, FileImage, History, LoaderCircle, Plus, ShieldCheck, Upload, Wrench } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { useLanguage } from '../context/LanguageContext';

type DecodedVehicle = { make?: string | null; model?: string | null; year?: string | null };
type AccessRequest = { id: string; vehicle_id: string; make: string; model: string; model_year: number | null; status: 'pending'|'approved'|'rejected'|'revoked'; evidence_path: string | null; created_at: string };
type HistoryEvent = { id: string; event_type: string; event_date: string; mileage_km: number | null; title: string; description: string | null; source_type: string; verification_status: string };

const copy = {
  ar: {
    title:'السجلّ التاريخي للسيارة', intro:'ملف واحد مرتبط برقم الهيكل VIN ويبقى مع السيارة مهما تبدّل مالكها أو رقم تسجيلها.',
    vin:'رقم الهيكل VIN', decode:'تحقّق من السيارة', decoding:'جارٍ التحقّق…', login:'يلزم تسجيل الدخول لطلب النفاذ.',
    registration:'صورة بطاقة التسجيل', upload:'إرسال طلب التحقّق', uploading:'جارٍ إرسال الملف…', pending:'طلبك قيد المراجعة. بعد التحقّق ستتمكن من الاطلاع على تاريخ السيارة.',
    approved:'تم التحقّق — يمكنك الاطلاع على سجل السيارة.', rejected:'تم رفض الطلب. راجع البيانات وأعد إرسال طلب صحيح.', revoked:'تم نقل صلاحية الاطلاع إلى المالك الحالي بعد التحقّق من التسجيل.',
    noFile:'اختر صورة واضحة أو PDF لبطاقة التسجيل. الحد الأقصى 10 MB.',
    privacy:'نستعمل البطاقة للتحقّق من حق النفاذ فقط. لا نعرض أسماء المالكين ولا نخزّن أسماءهم في سجل السيارة.',
    history:'تاريخ السيارة', transfers:'تغيّرات التسجيل المُصرّح بها', noEvents:'لا توجد أحداث مسجّلة بعد.',
    add:'إضافة حدث للسجلّ', type:'نوع الحدث', breakdown:'عطب', maintenance:'صيانة', inspection:'فحص', transfer:'تغيير تسجيل',
    date:'التاريخ', mileage:'الكيلومترات', titleField:'العنوان', details:'التفاصيل', save:'إضافة للسجلّ', saving:'جارٍ الحفظ…',
    verified:'موثّق', unverified:'تصريح غير موثّق', source:'مصدر', ownerReport:'تصريح مستخدم', success:'تم تسجيل الحدث.',
    decodeFailed:'تعذّر تحديد السيارة. تأكد من VIN وحاول مجدداً.', genericError:'حدث خطأ. حاول مرة أخرى.',
    make:'الشركة', model:'الموديل', year:'السنة', status:'حالة الطلب', uploadSuccess:'تم إرسال بطاقة التسجيل بنجاح.', reviewQueue:'طلبات التحقّق', approve:'قبول الطلب', reject:'رفض الطلب', viewEvidence:'عرض بطاقة التسجيل',
  },
  fr: {
    title:'Historique du véhicule', intro:'Un dossier unique lié au VIN, conservé avec le véhicule même après un changement de propriétaire ou d’immatriculation.',
    vin:'Numéro VIN', decode:'Vérifier le véhicule', decoding:'Vérification…', login:'Connectez-vous pour demander l’accès.',
    registration:'Carte grise', upload:'Envoyer la demande de vérification', uploading:'Envoi du fichier…', pending:'Votre demande est en cours de vérification.',
    approved:'Vérification approuvée — historique accessible.', rejected:'Demande refusée. Vérifiez les informations et renvoyez une demande.', revoked:'L’accès a été transféré au propriétaire actuel après vérification.',
    noFile:'Choisissez une image claire ou un PDF. Maximum 10 Mo.',
    privacy:'Le document sert uniquement à vérifier le droit d’accès. Les noms des propriétaires ne sont jamais affichés ni enregistrés dans l’historique.',
    history:'Historique du véhicule', transfers:'Changements d’immatriculation déclarés', noEvents:'Aucun événement enregistré.',
    add:'Ajouter un événement', type:'Type', breakdown:'Panne', maintenance:'Entretien', inspection:'Contrôle', transfer:'Changement d’immatriculation',
    date:'Date', mileage:'Kilométrage', titleField:'Titre', details:'Détails', save:'Ajouter', saving:'Enregistrement…',
    verified:'Vérifié', unverified:'Déclaration non vérifiée', source:'Source', ownerReport:'Déclaration utilisateur', success:'Événement enregistré.',
    decodeFailed:'Véhicule non identifié. Vérifiez le VIN.', genericError:'Une erreur est survenue.', make:'Marque', model:'Modèle', year:'Année', status:'Statut', uploadSuccess:'Carte grise envoyée.', reviewQueue:'Demandes à vérifier', approve:'Approuver', reject:'Refuser', viewEvidence:'Voir le document',
  },
  en: {
    title:'Vehicle history', intro:'One permanent record linked to the VIN, staying with the vehicle after ownership or registration changes.',
    vin:'Vehicle VIN', decode:'Verify vehicle', decoding:'Checking…', login:'Sign in to request access.',
    registration:'Registration document', upload:'Submit verification request', uploading:'Uploading…', pending:'Your request is under review. Vehicle history becomes available after verification.',
    approved:'Verified — vehicle history is available.', rejected:'Request rejected. Check the details and submit a valid request.', revoked:'Access was transferred to the current holder after registration verification.',
    noFile:'Choose a clear image or PDF. Maximum 10 MB.',
    privacy:'The document is used only to verify access. Previous and current owner names are never shown or stored in the vehicle history.',
    history:'Vehicle history', transfers:'Reported registration changes', noEvents:'No events recorded yet.',
    add:'Add a history event', type:'Event type', breakdown:'Breakdown', maintenance:'Maintenance', inspection:'Inspection', transfer:'Registration change',
    date:'Date', mileage:'Mileage (km)', titleField:'Title', details:'Details', save:'Add event', saving:'Saving…',
    verified:'Verified', unverified:'Unverified report', source:'Source', ownerReport:'User report', success:'Event added.',
    decodeFailed:'Vehicle could not be identified. Check the VIN and try again.', genericError:'Something went wrong. Please try again.',
    make:'Make', model:'Model', year:'Year', status:'Request status', uploadSuccess:'Registration document submitted.', reviewQueue:'Verification requests', approve:'Approve request', reject:'Reject request', viewEvidence:'View registration document',
  }
} as const;

async function hashVin(vin: string) {
  const bytes = new TextEncoder().encode(vin.trim().toUpperCase());
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
}

export default function VehicleHistory({ onLogin }: { onLogin: () => void }) {
  const { user, profile } = useSupabaseAuth();
  const { lang } = useLanguage();
  const w = copy[lang as keyof typeof copy] || copy.en;
  const [vin, setVin] = useState('');
  const [vehicle, setVehicle] = useState<DecodedVehicle | null>(null);
  const [request, setRequest] = useState<AccessRequest | null>(null);
  const [events, setEvents] = useState<HistoryEvent[]>([]);
  const [adminRequests, setAdminRequests] = useState<Array<AccessRequest & { user_id: string }>>([]);
  const [evidenceUrls, setEvidenceUrls] = useState<Record<string,string>>({});
  const [file, setFile] = useState<File | null>(null);
  const [eventType, setEventType] = useState('breakdown');
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0,10));
  const [mileage, setMileage] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [details, setDetails] = useState('');
  const [loading, setLoading] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadRequest = useCallback(async (requestId: string) => {
    if (!supabase) return;
    const { data, error: requestError } = await supabase.from('vehicle_access_requests')
      .select('id,vehicle_id,make,model,model_year,status,evidence_path,created_at')
      .eq('id', requestId).maybeSingle();
    if (requestError) throw requestError;
    if (!data) return;
    const row = data as AccessRequest;
    setRequest(row);
    if (row.status === 'approved') {
      const { data: rows, error: historyError } = await supabase.from('vehicle_history_events')
        .select('id,event_type,event_date,mileage_km,title,description,source_type,verification_status')
        .eq('vehicle_id', row.vehicle_id).order('event_date', { ascending: false }).order('created_at', { ascending: false });
      if (historyError) throw historyError;
      setEvents((rows || []) as HistoryEvent[]);
    } else setEvents([]);
  }, []);

  useEffect(() => {
    if (!user || !supabase) { setRequest(null); setEvents([]); return; }
    let alive = true;
    void supabase.from('vehicle_access_requests')
      .select('id,vehicle_id,make,model,model_year,status,evidence_path,created_at')
      .eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle()
      .then(async ({ data, error: queryError }) => {
        if (!alive || queryError || !data) return;
        try { await loadRequest((data as AccessRequest).id); } catch (e) { if (alive) setError(e instanceof Error ? e.message : w.genericError); }
      });
    return () => { alive = false; };
  }, [user?.id, loadRequest, w.genericError]);


  const isAdmin = profile?.role === 'owner' || profile?.role === 'super_admin';
  useEffect(() => {
    if (!isAdmin || !supabase) { setAdminRequests([]); return; }
    let alive = true;
    void supabase.from('vehicle_access_requests')
      .select('id,user_id,vehicle_id,make,model,model_year,status,evidence_path,created_at')
      .eq('status','pending').order('created_at',{ascending:true}).then(({data,error:queryError}) => {
        if (!alive) return;
        if (queryError) { setError(queryError.message); return; }
        setAdminRequests((data || []) as Array<AccessRequest & {user_id:string}>);
      });
    return () => { alive = false; };
  }, [isAdmin]);

  const reviewRequest = async (requestId: string, status: 'approved'|'rejected') => {
    if (!supabase || !isAdmin) return;
    setLoading(true); setError(''); setMessage('');
    const target = adminRequests.find(row => row.id === requestId);
    if (target?.evidence_path) {
      const { error: deleteError } = await supabase.storage.from('vehicle-registration-evidence').remove([target.evidence_path]);
      if (deleteError) { setError(deleteError.message); setLoading(false); return; }
    }
    const { error: reviewError } = await supabase.from('vehicle_access_requests')
      .update({status, evidence_path:null, reviewed_at:new Date().toISOString()}).eq('id',requestId);
    if (reviewError) setError(reviewError.message);
    else {
      setAdminRequests(rows => rows.filter(row => row.id !== requestId));
      setMessage(status === 'approved' ? w.approved : w.rejected);
    }
    setLoading(false);
  };

  const viewEvidence = async (requestId: string, path: string) => {
    if (!supabase || !isAdmin) return;
    const {data,error:signError} = await supabase.storage.from('vehicle-registration-evidence').createSignedUrl(path,120);
    if (signError) { setError(signError.message); return; }
    setEvidenceUrls(current => ({...current,[requestId]:data.signedUrl}));
  };

  const identify = async () => {
    if (!supabase || !user) { onLogin(); return; }
    const clean = vin.trim().toUpperCase();
    if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(clean)) { setError(w.decodeFailed); return; }
    setLoading(true); setError(''); setMessage(''); setRequest(null); setEvents([]);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke('vin-decode', { body: { vin: clean } });
      if (invokeError) throw invokeError;
      if (!data?.success || !data?.decoded?.make || !data?.decoded?.model || !data?.decoded?.year) throw new Error(w.decodeFailed);
      const decoded = data.decoded as DecodedVehicle;
      setVehicle(decoded);
      const fingerprint = await hashVin(clean);
      const { data: requestId, error: rpcError } = await supabase.rpc('request_vehicle_history', {
        p_vin_hash: fingerprint,
        p_make: decoded.make,
        p_model: decoded.model,
        p_model_year: Number(decoded.year) || null
      });
      if (rpcError) throw rpcError;
      await loadRequest(String(requestId));
    } catch (e) { setError(e instanceof Error ? e.message : w.genericError); }
    finally { setLoading(false); }
  };

  const submitEvidence = async () => {
    if (!supabase || !user || !request || !file) return;
    if (file.size > 10 * 1024 * 1024) { setError(w.noFile); return; }
    setLoading(true); setError(''); setMessage('');
    try {
      const extension = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
      const path = user.id + '/' + request.id + '/' + Date.now() + '.' + extension;
      const { error: uploadError } = await supabase.storage.from('vehicle-registration-evidence').upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      const { error: updateError } = await supabase.from('vehicle_access_requests').update({ evidence_path: path }).eq('id', request.id);
      if (updateError) throw updateError;
      setRequest({ ...request, evidence_path: path });
      setFile(null);
      setMessage(w.uploadSuccess);
    } catch (e) { setError(e instanceof Error ? e.message : w.genericError); }
    finally { setLoading(false); }
  };

  const addEvent = async () => {
    if (!supabase || !user || !request || request.status !== 'approved' || !eventTitle.trim()) return;
    setSavingEvent(true); setError(''); setMessage('');
    try {
      const { error: insertError } = await supabase.from('vehicle_history_events').insert({
        vehicle_id: request.vehicle_id, event_type: eventType, event_date: eventDate,
        mileage_km: mileage ? Number(mileage) : null, title: eventTitle.trim(),
        description: details.trim() || null, source_type: 'owner_report',
        verification_status: 'unverified', created_by: user.id
      });
      if (insertError) throw insertError;
      setEventTitle(''); setDetails(''); setMileage('');
      await loadRequest(request.id);
      setMessage(w.success);
    } catch (e) { setError(e instanceof Error ? e.message : w.genericError); }
    finally { setSavingEvent(false); }
  };

  const eventLabel = (type: string) => type === 'breakdown' ? w.breakdown : type === 'maintenance' ? w.maintenance : type === 'inspection' ? w.inspection : w.transfer;
  const transferCount = events.filter(e => e.event_type === 'registration_transfer').length;

  return <div style={{ maxWidth: 900, margin: '32px auto', padding: '0 14px' }}>
    <section className="panel">
      <div className="eyebrow" style={{ color: 'var(--teal)' }}>TUNCAR · VEHICLE HISTORY</div>
      <h1 style={{ font: '800 27px Manrope', margin: '12px 0' }}>{w.title}</h1>
      <p className="muted" style={{ lineHeight: 1.7 }}>{w.intro}</p>
      {!user && <div className="notice" style={{ marginTop: 14 }}><ShieldCheck size={16}/> {w.login} <button className="ghost-btn" onClick={onLogin}>{lang==='ar'?'تسجيل الدخول':'Sign in'}</button></div>}
      <label className="muted" htmlFor="vehicle-history-vin">{w.vin}</label>
      <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
        <input id="vehicle-history-vin" className="field" value={vin} onChange={e=>setVin(e.target.value.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g,'').slice(0,17))} maxLength={17} dir="ltr" placeholder="WVW..." style={{ flex: '1 1 280px', letterSpacing: 2, textTransform: 'uppercase' }}/>
        <button className="primary-btn" disabled={loading || vin.length!==17 || !user} onClick={()=>void identify()}>{loading?<LoaderCircle size={16} className="spin"/>:<CarFront size={16}/>} {loading?w.decoding:w.decode}</button>
      </div>
      {vehicle && <div className="notice" style={{ marginTop: 14 }}><BadgeCheck size={17}/> <strong>{vehicle.make} {vehicle.model}</strong> · {vehicle.year}</div>}
      {error && <div className="notice" role="alert" style={{ marginTop: 14, display: 'flex', gap: 8 }}><AlertCircle size={16}/>{error}</div>}
      {message && <div className="notice" role="status" style={{ marginTop: 14 }}>{message}</div>}
      <p className="muted" style={{ fontSize: 12, marginTop: 12 }}>{w.privacy}</p>
    </section>


    {isAdmin && <section className="panel" style={{ marginTop: 16 }}>
      <h2>{w.reviewQueue} ({adminRequests.length})</h2>
      {!adminRequests.length && <p className="muted">{w.noEvents}</p>}
      {adminRequests.map(item=><article key={item.id} className="panel" style={{marginTop:10,padding:14}}>
        <strong>{item.make} {item.model} {item.model_year || ''}</strong>
        <div className="muted" style={{fontSize:12,marginTop:4}}>Request: {item.id.slice(0,8)} · {new Date(item.created_at).toLocaleDateString()}</div>
        {item.evidence_path ? <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:10}}>
          <button className="ghost-btn" onClick={()=>void viewEvidence(item.id,item.evidence_path!)}>{w.viewEvidence}</button>
          {evidenceUrls[item.id] && <a className="ghost-btn" href={evidenceUrls[item.id]} target="_blank" rel="noreferrer">{w.viewEvidence} ↗</a>}
        </div> : <p className="muted">{w.registration}: —</p>}
        <div style={{display:'flex',gap:8,marginTop:12,flexWrap:'wrap'}}>
          <button className="primary-btn" disabled={loading || !item.evidence_path} onClick={()=>void reviewRequest(item.id,'approved')}>{w.approve}</button>
          <button className="ghost-btn" disabled={loading} onClick={()=>void reviewRequest(item.id,'rejected')}>{w.reject}</button>
        </div>
      </article>)}
    </section>}
    {request && <section className="panel" style={{ marginTop: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div><div className="eyebrow">{w.status}</div><h2 style={{ margin: '8px 0 0' }}>{request.make} {request.model} {request.model_year || ''}</h2></div>
        <span className="notice" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>{request.status === 'approved' ? <BadgeCheck size={16}/> : <History size={16}/>} {request.status === 'approved' ? w.approved : request.status === 'rejected' ? w.rejected : request.status === 'revoked' ? w.revoked : w.pending}</span>
      </div>
      {request.status === 'pending' && <>
        <label className="muted" style={{ display: 'block', marginTop: 18 }}>{w.registration}</label>
        <div className="muted" style={{ fontSize: 12, margin: '5px 0 10px' }}>{w.noFile}</div>
        <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e=>setFile(e.target.files?.[0] || null)} className="field" style={{ width: '100%' }}/>
        {file && <div className="notice" style={{ marginTop: 8 }}><FileImage size={16}/> {file.name}</div>}
        <button className="primary-btn" style={{ marginTop: 12 }} disabled={!file || loading} onClick={()=>void submitEvidence()}><Upload size={16}/> {loading?w.uploading:w.upload}</button>
      </>}
      {request.status === 'approved' && <>
        <div className="layout-two" style={{ marginTop: 16 }}>
          <div className="panel"><small className="muted">{w.transfers}</small><strong style={{ display: 'block', fontSize: 24, marginTop: 5 }}>{transferCount}</strong></div>
          <div className="panel"><small className="muted">{w.history}</small><strong style={{ display: 'block', fontSize: 24, marginTop: 5 }}>{events.length}</strong></div>
        </div>
        <div style={{ marginTop: 18 }}><h3><History size={17} style={{ verticalAlign: 'middle' }}/> {w.history}</h3>
          {!events.length && <p className="muted">{w.noEvents}</p>}
          {events.map(event=><article key={event.id} className="panel" style={{ marginTop: 10, padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}><strong>{event.title}</strong><span className="muted" style={{ fontSize: 12 }}>{new Date(event.event_date+'T12:00:00').toLocaleDateString(lang==='ar'?'ar-TN':lang==='fr'?'fr-FR':'en-GB')}</span></div>
            <div className="muted" style={{ fontSize: 13, marginTop: 5 }}>{eventLabel(event.event_type)} {event.mileage_km!=null?' · '+event.mileage_km.toLocaleString()+' km':''}</div>
            {event.description && <p style={{ margin: '8px 0 0' }}>{event.description}</p>}
            <div className="muted" style={{ fontSize: 11, marginTop: 8 }}>{w.source}: {w.ownerReport} · {event.verification_status==='verified'?w.verified:w.unverified}</div>
          </article>)}
        </div>
        <div className="panel" style={{ marginTop: 18, padding: 16 }}>
          <h3><Wrench size={17} style={{ verticalAlign: 'middle' }}/> {w.add}</h3>
          <label className="muted">{w.type}</label>
          <select className="field" value={eventType} onChange={e=>setEventType(e.target.value)} style={{ width: '100%', marginTop: 5 }}>
            <option value="breakdown">{w.breakdown}</option><option value="maintenance">{w.maintenance}</option><option value="inspection">{w.inspection}</option><option value="registration_transfer">{w.transfer}</option>
          </select>
          <div className="layout-two" style={{ marginTop: 10 }}>
            <label className="muted">{w.date}<input type="date" className="field" value={eventDate} onChange={e=>setEventDate(e.target.value)} style={{ display: 'block', width: '100%', marginTop: 5 }}/></label>
            <label className="muted">{w.mileage}<input type="number" min="0" className="field" value={mileage} onChange={e=>setMileage(e.target.value)} style={{ display: 'block', width: '100%', marginTop: 5 }}/></label>
          </div>
          <label className="muted" style={{ display: 'block', marginTop: 10 }}>{w.titleField}<input className="field" value={eventTitle} onChange={e=>setEventTitle(e.target.value)} style={{ display: 'block', width: '100%', marginTop: 5 }}/></label>
          <label className="muted" style={{ display: 'block', marginTop: 10 }}>{w.details}<textarea className="field" rows={3} value={details} onChange={e=>setDetails(e.target.value)} style={{ display: 'block', width: '100%', marginTop: 5 }}/></label>
          <button className="primary-btn" style={{ marginTop: 12 }} disabled={savingEvent || !eventTitle.trim()} onClick={()=>void addEvent()}>{savingEvent?<LoaderCircle size={16} className="spin"/>:<Plus size={16}/>} {savingEvent?w.saving:w.save}</button>
        </div>
      </>}
    </section>}
  </div>;
}
