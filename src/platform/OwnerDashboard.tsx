import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, CarFront, Eye, Package, RefreshCw, ShoppingBag, Store, Users, Globe2, Smartphone, Monitor, Tablet, TrendingUp, Clock3, Database, ShieldCheck } from 'lucide-react';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../context/LanguageContext';
import AdminUserManagement from './AdminUserManagement';

type EventRow = { created_at: string; page_path: string; source: string; visitor_id: string; device_type: string; referrer_host: string | null; utm_source: string | null };
type OrderRow = { order_number: number; status: string; total_tnd: number; created_at: string };
type Snapshot = {
  users:number; sellers:number; makes:number; models:number; generations:number; engines:number; parts:number;
  listings:number; activeListings:number; orders:number; processing:number; completed:number;
  visitsToday:number; visits7d:number; visits30d:number; unique30d:number;
  usersGrowth:number; ordersGrowth:number; listingsGrowth:number;
  sources:Array<{name:string;count:number}>; pages:Array<{name:string;count:number}>;
  daily:Array<{day:string;count:number}>; devices:Array<{name:string;count:number}>;
  recentEvents:EventRow[]; recentOrders:OrderRow[];
};
const zero:Snapshot={users:0,sellers:0,makes:0,models:0,generations:0,engines:0,parts:0,listings:0,activeListings:0,orders:0,processing:0,completed:0,visitsToday:0,visits7d:0,visits30d:0,unique30d:0,usersGrowth:0,ordersGrowth:0,listingsGrowth:0,sources:[],pages:[],daily:[],devices:[],recentEvents:[],recentOrders:[]};
const growth=(current:number,previous:number)=>previous===0?(current>0?100:0):Math.round(((current-previous)/previous)*100);
const dateKey=(date:Date)=>date.toISOString().slice(0,10);
const number=(n:number,locale:string)=>n.toLocaleString(locale);
const relative=(date:string,lang:string)=>{const ms=Date.now()-new Date(date).getTime();const mins=Math.max(0,Math.floor(ms/60000));return mins<1?(lang==='ar'?'الآن':lang==='fr'?'À l’instant':'Just now'):mins<60?(lang==='ar'? 'منذ '+mins+' د':lang==='fr'?'Il y a '+mins+' min':mins+'m ago'):Math.floor(mins/60)<24?(lang==='ar'?'منذ '+Math.floor(mins/60)+' س':lang==='fr'?'Il y a '+Math.floor(mins/60)+' h':Math.floor(mins/60)+'h ago'):(lang==='ar'?'منذ '+Math.floor(mins/1440)+' ي':lang==='fr'?'Il y a '+Math.floor(mins/1440)+' j':Math.floor(mins/1440)+'d ago');};

export default function OwnerDashboard() {
  const { profile } = useSupabaseAuth();
  const { lang } = useLanguage();
  const [data,setData]=useState<Snapshot>(zero);
  const [online,setOnline]=useState(0);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [lastUpdated,setLastUpdated]=useState<Date|null>(null);
  const [range,setRange]=useState<'7'|'30'>('7');
  const locale=lang==='ar'?'ar-TN':lang==='fr'?'fr-TN':'en-TN';
  const ar=lang==='ar', fr=lang==='fr';
  const label=(en:string,frText:string,arText:string)=>ar?arText:fr?frText:en;

  const load=useCallback(async()=>{
    if(!supabase)return;
    const now=new Date();
    const today=new Date(now);today.setHours(0,0,0,0);
    const seven=new Date(now.getTime()-7*86400000);
    const thirty=new Date(now.getTime()-30*86400000);
    const sixty=new Date(now.getTime()-60*86400000);
    const count=(table:string,column='created_at',from?:Date,to?:Date)=>{let q=supabase!.from(table).select('id',{count:'exact',head:true});if(from)q=q.gte(column,from.toISOString());if(to)q=q.lt(column,to.toISOString());return q;};
    const results=await Promise.all([
      count('profiles'),supabase.from('profiles').select('id',{count:'exact',head:true}).eq('role','seller'),
      count('vehicle_makes'),count('vehicle_models'),count('vehicle_generations'),count('vehicle_engines'),count('parts'),
      count('seller_listings'),supabase.from('seller_listings').select('id',{count:'exact',head:true}).eq('status','active'),
      count('orders'),supabase.from('orders').select('id',{count:'exact',head:true}).in('status',['pending','accepted','preparing','shipped','disputed']),
      supabase.from('orders').select('id',{count:'exact',head:true}).in('status',['delivered','completed']),
      count('profiles','created_at',thirty),count('profiles','created_at',sixty,thirty),
      count('orders','created_at',thirty),count('orders','created_at',sixty,thirty),
      count('seller_listings','created_at',thirty),count('seller_listings','created_at',sixty,thirty),
      supabase.from('site_analytics_events').select('created_at,page_path,source,visitor_id,device_type,referrer_host,utm_source').gte('created_at',thirty.toISOString()).order('created_at',{ascending:false}).limit(10000),
      supabase.from('orders').select('order_number,status,total_tnd,created_at').order('created_at',{ascending:false}).limit(6)
    ]);
    const failed=results.find((r:any)=>r.error);
    if(failed?.error){setError(failed.error.message);setLoading(false);return;}
    const events=(results[17] as any).data as EventRow[]||[];
    const orders=(results[18] as any).data as OrderRow[]||[];
    const countVal=(i:number)=>(results[i] as any).count||0;
    const sources=new Map<string,number>(),pages=new Map<string,number>(),devices=new Map<string,number>(),days=new Map<string,number>();
    events.forEach(e=>{
      const source=e.utm_source||e.source||'direct';sources.set(source,(sources.get(source)||0)+1);
      pages.set(e.page_path,(pages.get(e.page_path)||0)+1);
      devices.set(e.device_type,(devices.get(e.device_type)||0)+1);
      const key=dateKey(new Date(e.created_at));days.set(key,(days.get(key)||0)+1);
    });
    const daily=Array.from({length:14},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(13-i));return {day:dateKey(d),count:days.get(dateKey(d))||0};});
    setData({
      users:countVal(0),sellers:countVal(1),makes:countVal(2),models:countVal(3),generations:countVal(4),engines:countVal(5),parts:countVal(6),
      listings:countVal(7),activeListings:countVal(8),orders:countVal(9),processing:countVal(10),completed:countVal(11),
      visitsToday:events.filter(e=>new Date(e.created_at)>=today).length,visits7d:events.filter(e=>new Date(e.created_at)>=seven).length,
      visits30d:events.length,unique30d:new Set(events.map(e=>e.visitor_id)).size,
      usersGrowth:growth(countVal(12),countVal(13)),ordersGrowth:growth(countVal(14),countVal(15)),listingsGrowth:growth(countVal(16),countVal(17)),
      sources:Array.from(sources,([name,count])=>({name,count})).sort((a,b)=>b.count-a.count).slice(0,7),
      pages:Array.from(pages,([name,count])=>({name,count})).sort((a,b)=>b.count-a.count).slice(0,6),
      devices:Array.from(devices,([name,count])=>({name,count})).sort((a,b)=>b.count-a.count),
      daily,recentEvents:events.slice(0,7),recentOrders:orders
    });
    setError('');setLastUpdated(new Date());setLoading(false);
  },[]);
  useEffect(()=>{
    if(profile?.role!=='owner'&&profile?.role!=='super_admin')return;
    void load();
    const timer=window.setInterval(()=>void load(),30000);
    const channel=supabase?.channel('tuncar-owner-live-presence',{config:{presence:{key:'owner-dashboard-'+(profile?.id||'owner')}}});
    channel?.on('presence',{event:'sync'},()=>setOnline(Object.keys(channel.presenceState()).length));
    channel?.subscribe(async status=>{if(status==='SUBSCRIBED'){await channel.track({kind:'owner-dashboard',online_at:new Date().toISOString()});setOnline(Object.keys(channel.presenceState()).length);}});
    return()=>{window.clearInterval(timer);if(channel)supabase?.removeChannel(channel);};
  },[profile?.role,profile?.id,load]);

  if(profile?.role!=='owner'&&profile?.role!=='super_admin')return <section className="panel empty-state"><h2>{label('Owner access required','Accès propriétaire requis','يلزمك صلاحية المالك')}</h2></section>;
  const metricCards=[
    {title:label('Registered users','Utilisateurs inscrits','المستخدمون المسجلون'),value:data.users,icon:Users,growth:data.usersGrowth},
    {title:label('Active sellers','Vendeurs actifs','الباعة'),value:data.sellers,icon:Store},
    {title:label('Online now','En ligne maintenant','متصلون الآن'),value:online,icon:Activity,live:true},
    {title:label('Parts catalogue','Pièces catalogue','قطع الغيار'),value:data.parts,icon:Package},
    {title:label('Vehicle models','Modèles véhicules','موديلات السيارات'),value:data.models,icon:CarFront},
    {title:label('Seller listings','Annonces vendeurs','إعلانات الباعة'),value:data.listings,icon:ShoppingBag,growth:data.listingsGrowth},
    {title:label('Total orders','Commandes totales','مجموع الطلبات'),value:data.orders,icon:ShoppingBag,growth:data.ordersGrowth},
    {title:label('Orders processing','Commandes en cours','طلبات قيد المعالجة'),value:data.processing,icon:Clock3},
    {title:label('Visits · 30 days','Visites · 30 jours','الزيارات · 30 يوماً'),value:data.visits30d,icon:Eye},
    {title:label('Unique visitors · 30d','Visiteurs uniques · 30j','الزوار الفريدون · 30ي'),value:data.unique30d,icon:Globe2}
  ];
  const maxDaily=Math.max(1,...data.daily.map(d=>d.count));
  const maxSource=Math.max(1,...data.sources.map(s=>s.count));
  const maxPage=Math.max(1,...data.pages.map(p=>p.count));
  const maxDevice=Math.max(1,...data.devices.map(d=>d.count));
  const fmt=(n:number)=>number(n,locale);
  const growthText=(n:number)=>`${n>0?'+':''}${n}%`;
  return <div className="owner-dashboard">
    <div className="owner-heading"><div><div className="owner-eyebrow">TUNCAR · CONTROL CENTER</div><h1>{label('Owner command center','Centre de contrôle propriétaire','مركز قيادة المالك')}</h1><p>{label('Live platform operations, marketplace health and traffic intelligence.','Activité en direct, santé de la marketplace et analyse du trafic.','مراقبة مباشرة للمنصة والسوق وتحليل الزيارات.')}</p></div><div className="owner-live-state"><span className="owner-live-dot"/>{label('LIVE DATA','DONNÉES LIVE','بيانات مباشرة')}<button className="ghost-btn" onClick={()=>{setLoading(true);void load();}} title={label('Refresh now','Actualiser','تحديث')}><RefreshCw size={15}/></button></div></div>
    <div className="owner-meta"><span><Activity size={14}/>{label('Auto refresh every 30 seconds','Actualisation toutes les 30 secondes','تحديث آلي كل 30 ثانية')}</span><span>{lastUpdated?label('Updated ','Mis à jour ','آخر تحديث ')+lastUpdated.toLocaleTimeString(locale):label('Connecting…','Connexion…','جاري الاتصال…')}</span></div>
    {error&&<div className="notice" role="alert">{label('Some live metrics could not be loaded: ','Certaines métriques n’ont pas pu être chargées : ','تعذر تحميل بعض المؤشرات: ')}{error}</div>}
    {loading?<section className="panel">{label('Loading live platform data…','Chargement des données…','جاري تحميل بيانات المنصة…')}</section>:<>
      <div className="owner-kpi-grid">{metricCards.map((m,i)=><article className="owner-kpi" key={m.title}><div className="owner-kpi-top"><span>{m.title}</span><m.icon size={17}/></div><strong>{fmt(m.value)}</strong><div className="owner-kpi-foot">{m.live?<span className="owner-live-caption">{label('Live presence','Présence en direct','حضور مباشر')}</span>:m.growth!==undefined?<span className={m.growth>=0?'owner-growth-up':'owner-growth-down'}><TrendingUp size={12}/>{growthText(m.growth)} {label('vs previous 30d','vs 30 j précédents','مقارنة بالـ30 يوماً السابقة')}</span>:<span>{label('Live database count','Compteur base live','عدد مباشر من قاعدة البيانات')}</span>}</div></article>)}</div>
      <div className="owner-section-grid">
        <section className="panel owner-panel"><div className="owner-panel-head"><div><h2>{label('Traffic overview','Vue du trafic','نظرة عامة على الزيارات')}</h2><p>{label('Recorded page views','Pages vues enregistrées','مشاهدات الصفحات المسجلة')}</p></div><div className="owner-range"><button className={range==='7'?'active':''} onClick={()=>setRange('7')}>7D</button><button className={range==='30'?'active':''} onClick={()=>setRange('30')}>30D</button></div></div><div className="owner-traffic-summary"><div><small>{label('Today','Aujourd’hui','اليوم')}</small><b>{fmt(data.visitsToday)}</b></div><div><small>{label('Last 7 days','7 derniers jours','آخر 7 أيام')}</small><b>{fmt(data.visits7d)}</b></div><div><small>{label('Last 30 days','30 derniers jours','آخر 30 يوماً')}</small><b>{fmt(data.visits30d)}</b></div></div><div className="owner-chart" aria-label="Daily traffic chart">{data.daily.slice(range==='7'?7:0).map(d=><div className="owner-chart-col" key={d.day}><div className="owner-chart-bar-wrap"><div className="owner-chart-bar" style={{height:`${Math.max(3,d.count/maxDaily*100)}%`}} title={`${d.day}: ${d.count}`}/></div><small>{new Date(d.day+'T12:00:00').toLocaleDateString(locale,{day:'2-digit',month:'short'})}</small></div>)}</div></section>
        <section className="panel owner-panel"><div className="owner-panel-head"><div><h2>{label('Traffic sources','Sources de trafic','مصادر الزيارات')}</h2><p>{label('Where visitors came from · 30 days','Origine des visiteurs · 30 jours','من أين جاء الزوار · 30 يوماً')}</p></div><Globe2 size={18}/></div>{data.sources.length?data.sources.map(s=><div className="owner-bar-row" key={s.name}><span title={s.name}>{s.name}</span><div className="owner-bar-track"><i style={{width:`${s.count/maxSource*100}%`}}/></div><b>{fmt(s.count)}</b></div>):<div className="owner-empty">{label('No traffic data yet. Page views will appear after tracking starts.','Aucune donnée pour le moment. Les visites apparaîtront après activation du suivi.','لا توجد بيانات بعد. ستظهر الزيارات بعد تفعيل التتبع.')}</div>}</section>
      </div>
      <div className="owner-section-grid">
        <section className="panel owner-panel"><div className="owner-panel-head"><div><h2>{label('Popular pages','Pages populaires','الصفحات الأكثر زيارة')}</h2><p>{label('Most viewed routes','Pages les plus consultées','الصفحات الأكثر مشاهدة')}</p></div><Eye size={18}/></div>{data.pages.length?data.pages.map(p=><div className="owner-bar-row" key={p.name}><span title={p.name}>{p.name}</span><div className="owner-bar-track"><i style={{width:`${p.count/maxPage*100}%`}}/></div><b>{fmt(p.count)}</b></div>):<div className="owner-empty">—</div>}</section>
        <section className="panel owner-panel"><div className="owner-panel-head"><div><h2>{label('Devices','Appareils','الأجهزة')}</h2><p>{label('Visitor device split','Répartition des appareils','توزيع أجهزة الزوار')}</p></div><Monitor size={18}/></div>{data.devices.map(d=><div className="owner-bar-row" key={d.name}><span>{d.name==='mobile'?<Smartphone size={13}/>:d.name==='tablet'?<Tablet size={13}/>:<Monitor size={13}/>} {d.name}</span><div className="owner-bar-track"><i style={{width:`${d.count/maxDevice*100}%`}}/></div><b>{fmt(d.count)}</b></div>)}{!data.devices.length&&<div className="owner-empty">—</div>}</section>
      </div>
      <div className="owner-section-grid">
        <section className="panel owner-panel"><div className="owner-panel-head"><div><h2>{label('Recent visits','Visites récentes','آخر الزيارات')}</h2><p>{label('Latest tracked page views','Dernières pages vues','أحدث مشاهدات الصفحات')}</p></div><Eye size={18}/></div><div className="owner-activity-list">{data.recentEvents.map((e,i)=><div className="owner-activity-row" key={e.created_at+'-'+i}><span className="owner-activity-icon"><Eye size={14}/></span><div><b>{e.page_path}</b><small>{e.source} · {e.device_type}</small></div><time>{relative(e.created_at,lang)}</time></div>)}{!data.recentEvents.length&&<div className="owner-empty">{label('No visits recorded yet.','Aucune visite enregistrée.','لم يتم تسجيل زيارات بعد.')}</div>}</div></section>
        <section className="panel owner-panel"><div className="owner-panel-head"><div><h2>{label('Latest orders','Dernières commandes','آخر الطلبات')}</h2><p>{label('Real orders from the database','Commandes réelles de la base','الطلبات الحقيقية من قاعدة البيانات')}</p></div><ShoppingBag size={18}/></div><div className="owner-activity-list">{data.recentOrders.map(o=><div className="owner-activity-row" key={o.order_number}><span className="owner-activity-icon"><ShoppingBag size={14}/></span><div><b>#{o.order_number} · {o.status}</b><small>{Number(o.total_tnd||0).toLocaleString(locale)} TND</small></div><time>{relative(o.created_at,lang)}</time></div>)}{!data.recentOrders.length&&<div className="owner-empty">{label('No real orders yet. Demo orders are not included in live metrics.','Aucune commande réelle. Les commandes démo sont exclues.','لا توجد طلبات حقيقية بعد. الطلبات التجريبية غير محتسبة.')}</div>}</div></section>
      </div>
      <section className="panel owner-panel owner-catalog-health"><div className="owner-panel-head"><div><h2>{label('Catalogue and platform health','État du catalogue et de la plateforme','حالة الكتالوج والمنصة')}</h2><p>{label('Live totals from production database','Totaux réels de la base de production','الأعداد الحقيقية من قاعدة الإنتاج')}</p></div><Database size={18}/></div><div className="owner-health-grid"><div><span>{label('Vehicle makes','Marques','الماركات')}</span><b>{fmt(data.makes)}</b></div><div><span>{label('Vehicle generations','Générations','الأجيال')}</span><b>{fmt(data.generations)}</b></div><div><span>{label('Engine variants','Motorisations','المحركات')}</span><b>{fmt(data.engines)}</b></div><div><span>{label('Active listings','Annonces actives','الإعلانات النشطة')}</span><b>{fmt(data.activeListings)}</b></div><div><span>{label('Completed orders','Commandes terminées','الطلبات المكتملة')}</span><b>{fmt(data.completed)}</b></div><div><span>{label('Conversion · 30d','Conversion · 30j','التحويل · 30ي')}</span><b>{data.unique30d?((data.orders/data.unique30d)*100).toFixed(1)+'%':'—'}</b></div></div><div className="owner-security-note"><ShieldCheck size={15}/>{label('Analytics is owner-only. Visitor IDs are random and no IP addresses are stored.','Les statistiques sont réservées au propriétaire. Identifiants aléatoires, sans stockage des adresses IP.','التحليلات للمالك فقط. معرّفات عشوائية دون تخزين عناوين IP.')}</div></section>
    </>}
    <div className="owner-admin-users"><AdminUserManagement/></div>
  </div>;
}
