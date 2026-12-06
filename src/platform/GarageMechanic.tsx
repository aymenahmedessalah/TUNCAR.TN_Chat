import { useEffect, useMemo, useState } from 'react';
import { Bot, BookOpen, CarFront, Check, CircleAlert, Gauge, MessageCircle, Plus, Send, Trash2, Wrench, X } from 'lucide-react';
import VehicleSelector, { type Vehicle } from './VehicleSelector';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../context/LanguageContext';
import AutomotiveLibrary from './AutomotiveLibrary';
import './automotive-library.css';

type GarageCar = {
  id: string; user_id: string; make: string; model: string; generation: string | null;
  year: number | null; engine: string | null; engine_code: string | null; fuel: string | null;
  transmission: string | null; nickname: string | null; mileage_km: number; vin: string | null;
  is_default: boolean; created_at: string;
};
type ChatMessage = { id: string; role: 'user' | 'assistant'; content: string };
type Props = { onLogin: () => void; onVehicleSelect: (vehicle: Vehicle) => void; pendingVehicle?: Vehicle | null };

const words = {
  en: {
    title:'My Garage', subtitle:'Keep your vehicles and get advice based on the exact car you selected.',
    add:'Add a vehicle', limit:'vehicles saved', empty:'Your garage is empty', emptyHelp:'Add your first car to unlock vehicle-specific diagnostics.',
    active:'Active vehicle', setActive:'Use this car', remove:'Remove', mileage:'Mileage (km)', nickname:'Vehicle nickname',
    mechanic:'AI Mechanic', mechanicSub:'Describe a symptom, paste an OBD code or ask about maintenance.',
    choose:'Choose a vehicle first', prompt:'Describe the problem or enter an OBD code…', send:'Send', thinking:'Checking the symptoms…',
    hello:'Hi! I am TUNCAR AI Mechanic. Tell me what you notice, when it happens, and any dashboard warning or OBD code.',
    disclaimer:'AI guidance is preliminary. Confirm critical repairs, torque values and part numbers with reliable vehicle-specific service data. Stop driving if braking, steering, overheating or oil-pressure warnings indicate immediate danger.',
    login:'Sign in to use My Garage', dbError:'Could not load your garage. Apply the TUNCAR Garage database setup first.',
    saveError:'Could not save this vehicle.', deleteConfirm:'Remove this vehicle from your garage?', noKey:'AI service is not configured yet. Add AI_GATEWAY_API_KEY to the Vercel project environment variables.',
    networkError:'The mechanic could not respond. Please try again.', newChat:'New diagnosis', language:'Response language',
    saved:'Saved', year:'Year', engine:'Engine', code:'Engine code', fuel:'Fuel', gearbox:'Gearbox',
    cap:'Maximum 5 vehicles per account', addFirst:'Add your first vehicle'
  },
  fr: {
    title:'Mon garage', subtitle:'Enregistrez vos véhicules et obtenez des conseils adaptés à la voiture sélectionnée.',
    add:'Ajouter un véhicule', limit:'véhicules enregistrés', empty:'Votre garage est vide', emptyHelp:'Ajoutez votre première voiture pour activer le diagnostic personnalisé.',
    active:'Véhicule actif', setActive:'Utiliser ce véhicule', remove:'Supprimer', mileage:'Kilométrage (km)', nickname:'Nom du véhicule',
    mechanic:'Mécanicien IA', mechanicSub:'Décrivez un symptôme, saisissez un code OBD ou posez une question d’entretien.',
    choose:'Choisissez d’abord un véhicule', prompt:'Décrivez le problème ou saisissez un code OBD…', send:'Envoyer', thinking:'Analyse des symptômes…',
    hello:'Bonjour ! Je suis le mécanicien IA TUNCAR. Décrivez les symptômes, leur fréquence et les voyants ou codes OBD éventuels.',
    disclaimer:'Les conseils de l’IA sont préliminaires. Vérifiez les réparations, couples de serrage et références avec une documentation fiable propre au véhicule. Arrêtez-vous en cas de problème de freinage, direction, surchauffe ou pression d’huile.',
    login:'Connectez-vous pour utiliser Mon garage', dbError:'Impossible de charger le garage. Appliquez d’abord le script de base de données TUNCAR Garage.',
    saveError:'Impossible d’enregistrer ce véhicule.', deleteConfirm:'Supprimer ce véhicule du garage ?', noKey:'Le service IA n’est pas configuré. Ajoutez AI_GATEWAY_API_KEY aux variables d’environnement du projet Vercel.',
    networkError:'Le mécanicien ne répond pas. Réessayez.', newChat:'Nouveau diagnostic', language:'Langue de réponse',
    saved:'Enregistré', year:'Année', engine:'Moteur', code:'Code moteur', fuel:'Carburant', gearbox:'Boîte',
    cap:'Maximum 5 véhicules par compte', addFirst:'Ajouter votre premier véhicule'
  },
  ar: {
    title:'كراج سياراتي', subtitle:'سجّل سياراتك وخذ نصائح وتشخيص حسب السيارة المختارة.',
    add:'أضف سيارة', limit:'سيارات مسجلة', empty:'الكراج فارغ', emptyHelp:'أضف أول سيارة باش تبدأ التشخيص الخاص بها.',
    active:'السيارة النشطة', setActive:'اختار السيارة هاذي', remove:'حذف', mileage:'المسافة المقطوعة (كم)', nickname:'اسم السيارة',
    mechanic:'الميكانيكي الذكي', mechanicSub:'اوصف العطل، أدخل كود OBD أو اسأل على الصيانة.',
    choose:'اختار سيارة قبل', prompt:'اوصف المشكل أو أدخل كود OBD…', send:'إرسال', thinking:'قاعدين نحللوا الأعراض…',
    hello:'مرحبا! أنا ميكانيكي TUNCAR الذكي. احكيلي شنوّة تلاحظ، وقتاش يظهر المشكل، وأي ضو تحذير أو كود OBD.',
    disclaimer:'إرشادات الذكاء الاصطناعي أولية ويلزم التثبت من الإصلاحات وعزوم الشد وأرقام القطع من دليل خاص بالسيارة. أوقف السياقة إذا توجد مشكلة خطيرة في الفرامل أو التوجيه أو سخانة المحرك أو ضغط الزيت.',
    login:'سجّل الدخول لاستعمال الكراج', dbError:'ما نجمتش نحمل الكراج. يلزم تطبيق إعداد قاعدة بيانات TUNCAR Garage أولاً.',
    saveError:'ما نجمتش نسجل السيارة.', deleteConfirm:'تحب تحذف السيارة من الكراج؟', noKey:'خدمة الذكاء الاصطناعي موش مهيأة. أضف AI_GATEWAY_API_KEY في إعدادات Vercel.',
    networkError:'الميكانيكي ما جاوبش. عاود حاول.', newChat:'تشخيص جديد', language:'لغة الإجابة',
    saved:'تم الحفظ', year:'السنة', engine:'المحرك', code:'رمز المحرك', fuel:'الوقود', gearbox:'علبة السرعة',
    cap:'أقصى حد 5 سيارات لكل حساب', addFirst:'أضف أول سيارة'
  }
} as const;

export default function GarageMechanic({ onLogin, onVehicleSelect, pendingVehicle }: Props) {
  const { user, session } = useSupabaseAuth();
  const { lang } = useLanguage();
  const t = words[lang];
  const [workspaceTab, setWorkspaceTab] = useState<'garage'|'library'>('garage');
  const [cars, setCars] = useState<GarageCar[]>([]);
  const [activeCarId, setActiveCarId] = useState('');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [nickname, setNickname] = useState('');
  const [mileage, setMileage] = useState('0');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const [language, setLanguage] = useState<'ar'|'fr'|'en'>(lang);

  const activeCar = useMemo(() => cars.find(car => car.id === activeCarId) || cars.find(car => car.is_default) || cars[0], [cars, activeCarId]);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    if (!supabase) { setError(t.dbError); setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    void supabase.from('user_vehicles').select('*').order('is_default', { ascending:false }).order('created_at', { ascending:true })
      .then(({ data, error: loadError }) => {
        if (cancelled) return;
        if (loadError) setError(t.dbError);
        else {
          const rows = (data || []) as GarageCar[];
          setCars(rows);
          setActiveCarId(rows.find(car => car.is_default)?.id || rows[0]?.id || '');
        }
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [user?.id]);

  useEffect(() => {
    const client = supabase;
    if (!client || !user || !activeCar) { setMessages([]); setConversationId(''); return; }
    let cancelled = false;
    const welcome:ChatMessage = { id:'welcome-'+activeCar.id, role:'assistant', content:t.hello };
    setMessages([welcome]); setConversationId(''); setChatError('');
    const loadConversation = async () => {
      const { data: rows, error: conversationError } = await client.from('mechanic_conversations')
        .select('id').eq('user_id',user.id).eq('vehicle_id',activeCar.id)
        .order('updated_at',{ascending:false}).limit(1);
      if (cancelled) return;
      if (conversationError) { setChatError(conversationError.message); return; }
      let id = rows?.[0]?.id as string | undefined;
      if (!id) {
        const { data: created, error: createError } = await client.from('mechanic_conversations')
          .insert({user_id:user.id,vehicle_id:activeCar.id,title:'New diagnosis'}).select('id').single();
        if (cancelled) return;
        if (createError) { setChatError(createError.message); return; }
        id = created?.id;
      }
      if (!id) return;
      setConversationId(id);
      const { data: history, error: historyError } = await client.from('mechanic_messages')
        .select('id,role,content').eq('conversation_id',id).order('created_at',{ascending:true}).limit(60);
      if (cancelled) return;
      if (!historyError && history?.length) setMessages([welcome,...history.map(row=>({id:row.id,role:row.role as 'user'|'assistant',content:row.content}))]);
    };
    void loadConversation();
    return () => { cancelled = true; };
  }, [activeCar?.id, user?.id, lang]);

  const toVehicle = (car: GarageCar): Vehicle => ({
    id: car.id, make: car.make, model: car.model, generation: car.generation || undefined,
    years: car.year ? String(car.year) : '—', year: car.year ? String(car.year) : undefined,
    engine: car.engine || undefined, fuel: car.fuel || undefined, transmission: car.transmission || undefined,
    category:'Vehicle', image:'', 
  });

  const addVehicle = async (vehicle: Vehicle) => {
    if (!user) { onLogin(); return; }
    if (!supabase) { setError(t.dbError); return; }
    setError('');
    const year = Number(vehicle.year || vehicle.years?.match(/\d{4}/)?.[0]);
    const row = {
      user_id:user.id, make:vehicle.make, model:vehicle.model, generation:vehicle.generation || null,
      year:Number.isFinite(year) && year > 1900 && year < 2200 ? year : null,
      engine:vehicle.engine || null, engine_code:vehicle.catalogVariant || null, fuel:vehicle.fuel || null,
      transmission:vehicle.transmission || null, nickname:nickname.trim() || (vehicle.make+' '+vehicle.model),
      mileage_km:Math.max(0, Math.floor(Number(mileage)||0)), is_default:cars.length===0
    };
    const { data, error: insertError } = await supabase.from('user_vehicles').insert(row).select('*').single();
    if (insertError) { setError(insertError.message.includes('five vehicles') ? t.cap : insertError.message); return; }
    const next = [...cars, data as GarageCar];
    setCars(next); setActiveCarId((data as GarageCar).id); setAdding(false); setNickname(''); setMileage('0');
    onVehicleSelect(toVehicle(data as GarageCar));
  };

  useEffect(() => {
    if (!pendingVehicle) return;
    if (!user) { onLogin(); return; }
    if (loading) return;
    const existing = cars.find(car => car.make === pendingVehicle.make && car.model === pendingVehicle.model && (car.generation || '') === (pendingVehicle.generation || ''));
    if (existing) { setActiveCarId(existing.id); onVehicleSelect(toVehicle(existing)); return; }
    void addVehicle(pendingVehicle);
  }, [pendingVehicle?.id, pendingVehicle?.make, pendingVehicle?.model, pendingVehicle?.generation, pendingVehicle?.engine, user?.id, loading]);

  const removeVehicle = async (id:string) => {
    if (!supabase || !window.confirm(t.deleteConfirm)) return;
    const { error: deleteError } = await supabase.from('user_vehicles').delete().eq('id',id);
    if (deleteError) { setError(deleteError.message); return; }
    const next = cars.filter(car=>car.id!==id);
    setCars(next); if (activeCarId===id) setActiveCarId(next[0]?.id||'');
  };

  const startNewChat = async () => {
    if (!supabase || !user || !activeCar) return;
    const {data,error:newError}=await supabase.from('mechanic_conversations').insert({user_id:user.id,vehicle_id:activeCar.id,title:'New diagnosis'}).select('id').single();
    if (newError) { setChatError(newError.message); return; }
    setConversationId(data.id); setMessages([{id:'welcome-'+data.id,role:'assistant',content:t.hello}]); setChatError('');
  };
  const send = async () => {
    const content = draft.trim();
    if (!content || !activeCar || sending || !session) return;
    const userMessage:ChatMessage = { id:'u-'+Date.now(), role:'user', content };
    const next = [...messages, userMessage];
    setMessages(next); setDraft(''); setSending(true); setChatError('');
    if (supabase && conversationId && user) {
      const {error:saveUserError}=await supabase.from('mechanic_messages').insert({conversation_id:conversationId,user_id:user.id,role:'user',content});
      if (saveUserError) setChatError(saveUserError.message);
      await supabase.from('mechanic_conversations').update({updated_at:new Date().toISOString()}).eq('id',conversationId);
    }
    try {
      const response = await fetch('/api/mechanic', {
        method:'POST',
        headers:{ 'Content-Type':'application/json', Authorization:'Bearer '+session.access_token },
        body:JSON.stringify({
          language, vehicle:{make:activeCar.make,model:activeCar.model,generation:activeCar.generation,year:activeCar.year,engine:activeCar.engine,engine_code:activeCar.engine_code,fuel:activeCar.fuel,transmission:activeCar.transmission,mileage_km:activeCar.mileage_km},
          messages:next.filter(message=>message.id.startsWith('u-')||message.role==='assistant').slice(-16).map(({role,content})=>({role,content}))
        })
      });
      const payload = await response.json().catch(()=>({}));
      if (!response.ok) throw new Error(payload.error || t.networkError);
      const reply = String(payload.reply || '').trim();
      if (!reply) throw new Error(t.networkError);
      setMessages(current=>[...current,{id:'a-'+Date.now(),role:'assistant',content:reply}]);
      if (supabase && conversationId && user) await supabase.from('mechanic_messages').insert({conversation_id:conversationId,user_id:user.id,role:'assistant',content:reply});
    } catch (err) {
      setChatError(err instanceof Error?err.message:t.networkError);
    } finally { setSending(false); }
  };

  if (!user) return <section className="garage-page"><div className="garage-login panel"><CarFront size={30}/><h2>{t.title}</h2><p>{t.login}</p><button className="primary-btn" onClick={onLogin}>{t.login}</button></div></section>;

  return <section className="garage-page">
    <header className="garage-page-head"><div><span className="garage-kicker">TUNCAR · PERSONAL WORKSPACE</span><h1>{t.title}</h1><p>{t.subtitle}</p></div><div className="garage-head-count"><strong>{cars.length}/5</strong><span>{t.limit}</span></div></header>
    <div className="garage-workspace-tabs"><button className={'tab '+(workspaceTab==='garage'?'active':'')} onClick={()=>setWorkspaceTab('garage')}><CarFront size={15}/> My Garage + AI Mechanic</button><button className={'tab '+(workspaceTab==='library'?'active':'')} onClick={()=>setWorkspaceTab('library')}><BookOpen size={15}/> Technical Library</button></div>
    {workspaceTab === 'library' ? <AutomotiveLibrary/> : <div className="garage-layout">
      <section className="garage-panel">
        <div className="garage-panel-head"><div><h2><CarFront size={19}/>{t.title}</h2><small>{t.cap}</small></div><button className="primary-btn" disabled={cars.length>=5||adding} onClick={()=>setAdding(true)}><Plus size={16}/>{t.add}</button></div>
        {error&&<div className="garage-error"><CircleAlert size={16}/>{error}</div>}
        {loading?<p className="garage-muted">Loading…</p>:cars.length===0&&!adding?<div className="garage-empty"><CarFront size={34}/><strong>{t.empty}</strong><span>{t.emptyHelp}</span><button className="primary-btn" onClick={()=>setAdding(true)}>{t.addFirst}</button></div>:null}
        {adding&&}
        <div className="garage-car-list">{cars.map(car=><article key={car.id} className={'garage-car-card '+(activeCar?.id===car.id?'active':'')}>
          <button className="garage-car-select" onClick={()=>{setActiveCarId(car.id);onVehicleSelect(toVehicle(car));}}><div className="garage-car-icon"><CarFront size={22}/></div><div className="garage-car-info"><strong>{car.nickname||car.make+' '+car.model}</strong><span>{car.make} {car.model} {car.generation||''}</span><small>{[car.year,car.engine,car.fuel,car.transmission].filter(Boolean).join(' · ')}</small><small><Gauge size={12}/>{(car.mileage_km||0).toLocaleString()} km</small></div>{activeCar?.id===car.id&&<Check size={18} className="garage-selected-check"/>}</button>
          <button className="garage-remove" title={t.remove} onClick={()=>void removeVehicle(car.id)}><Trash2 size={15}/></button>
        </article>)}</div>
      </section>
      <section className="mechanic-panel">
        <div className="mechanic-head"><div className="mechanic-icon"><Bot size={21}/></div><div><h2>{t.mechanic}</h2><p>{t.mechanicSub}</p></div><button className="ghost-btn" onClick={startNewChat} title={t.newChat}><MessageCircle size={16}/></button></div>
        <div className="mechanic-vehicle">{activeCar?<><CarFront size={16}/><span>{activeCar.nickname||activeCar.make+' '+activeCar.model} · {activeCar.year||'—'} · {activeCar.engine||'Engine not specified'}</span></>:<span>{t.choose}</span>}</div>
        <div className="mechanic-controls"><label>{t.language}<select value={language} onChange={e=>setLanguage(e.target.value as 'ar'|'fr'|'en')}><option value="ar">تونسي / العربية</option><option value="fr">Français</option><option value="en">English</option></select></label></div>
        <div className="mechanic-messages">{messages.map(message=><div key={message.id} className={'mechanic-message '+message.role}><span>{message.role==='assistant'?<Bot size={14}/>:<CarFront size={14}/>}</span><p>{message.content}</p></div>)}{sending&&<div className="mechanic-thinking"><span className="mechanic-pulse"/>{t.thinking}</div>}</div>
        {chatError&&<div className="garage-error"><CircleAlert size={15}/>{chatError}</div>}
        <form className="mechanic-compose" onSubmit={e=>{e.preventDefault();void send();}}><textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder={activeCar?t.prompt:t.choose} disabled={!activeCar||sending} rows={2}/><button className="primary-btn" type="submit" disabled={!activeCar||!draft.trim()||sending}><Send size={16}/>{t.send}</button></form>
        <div className="mechanic-disclaimer"><Wrench size={14}/>{t.disclaimer}</div>
      </section>
    </div>}
    {adding&&<div className="garage-selector-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setAdding(false);}}>
      <section className="garage-selector-modal" role="dialog" aria-modal="true" aria-label="Add vehicle to garage">
        <div className="garage-selector-modal-head"><div><span className="garage-kicker">TUNCAR GARAGE</span><h2>{t.add}</h2><p>Select the exact vehicle details, then confirm to save it to your garage.</p></div><button type="button" className="ghost-btn" onClick={()=>setAdding(false)} aria-label="Close vehicle selector"><X size={18}/></button></div>
        <div className="garage-add-meta"><label>{t.nickname}<input value={nickname} onChange={e=>setNickname(e.target.value)} placeholder="Golf 6 / My car"/></label><label>{t.mileage}<input type="number" min="0" value={mileage} onChange={e=>setMileage(e.target.value)}/></label></div>
        <VehicleSelector onSelect={vehicle=>void addVehicle(vehicle)}/>
      </section>
    </div>}
  </section>;
}
