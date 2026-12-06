import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Clock3, FileText, Package, RefreshCw, ShieldCheck, Truck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';

type OrderRow = {
  id: string; order_number: number; status: string; subtotal_tnd: number; shipping_tnd: number; total_tnd: number;
  shipping_name: string; shipping_phone: string; shipping_governorate: string; shipping_address: string;
  created_at: string; updated_at: string; delivered_at: string | null; seller_id: string;
};
type ItemRow = { id: string; order_id: string; title_snapshot: string; reference_snapshot: string | null; quantity: number; unit_price_tnd: number; warranty_months: number | null; warranty_terms_snapshot: string | null };
type EventRow = { id: string; order_id: string; event_type: string; note: string | null; created_at: string };
type InvoiceRow = { id: string; order_id: string; invoice_number: string; storage_path: string; issued_at: string; total_tnd: number };
type OrderBundle = { order: OrderRow; items: ItemRow[]; events: EventRow[]; invoices: InvoiceRow[]; isDemo?: boolean };

const words = {
  en: { title:'My orders', subtitle:'Track your purchases, warranty coverage and invoices in one place.', refresh:'Refresh', loading:'Loading your orders…', failed:'Could not load your orders. Please try again.', empty:'No orders yet', emptyHint:'Your confirmed purchases will appear here with live status updates.', order:'Order', placed:'Placed', total:'Total', details:'View order', back:'All orders', current:'Current step', timeline:'Order progress', item:'Items', delivery:'Delivery details', recipient:'Recipient', address:'Address', phone:'Phone', warranty:'Warranty', warrantyNone:'No warranty period was specified for this item by the seller.', warrantyStarts:'Warranty starts on delivery', warrantyEnds:'Coverage ends', warrantyActive:'Warranty active', warrantyExpired:'Warranty expired', warrantyWaiting:'Starts when delivery is confirmed', daysLeft:'days remaining', invoices:'Invoices', invoice:'Invoice', invoiceNone:'No invoice has been issued for this order yet.', download:'Download PDF', downloadError:'The invoice file is not available. Contact the seller.', subtotal:'Subtotal', shipping:'Shipping', status:{pending:'Awaiting seller',accepted:'Accepted',preparing:'Preparing',shipped:'Shipped',delivered:'Delivered',completed:'Completed',cancelled:'Cancelled',disputed:'Under dispute',refunded:'Refunded'}, steps:['Order placed','Seller accepted','Preparing','Shipped','Delivered'], unknown:'Update', seller:'Seller', warrantyTerms:'Warranty terms', noTerms:'No additional terms provided.', demo:'DEMO ORDER', demoHint:'Sample orders are shown for testing only. They are not real purchases.' },
  fr: { title:'Mes commandes', subtitle:'Suivez vos achats, garanties et factures au même endroit.', refresh:'Actualiser', loading:'Chargement de vos commandes…', failed:'Impossible de charger les commandes. Réessayez.', empty:'Aucune commande', emptyHint:'Vos achats confirmés apparaîtront ici avec leur statut.', order:'Commande', placed:'Passée le', total:'Total', details:'Voir la commande', back:'Toutes les commandes', current:'Étape actuelle', timeline:'Suivi de commande', item:'Articles', delivery:'Livraison', recipient:'Destinataire', address:'Adresse', phone:'Téléphone', warranty:'Garantie', warrantyNone:'Aucune durée de garantie n’a été renseignée par le vendeur.', warrantyStarts:'La garantie commence à la livraison', warrantyEnds:'Fin de couverture', warrantyActive:'Garantie active', warrantyExpired:'Garantie expirée', warrantyWaiting:'Démarre après confirmation de livraison', daysLeft:'jours restants', invoices:'Factures', invoice:'Facture', invoiceNone:'Aucune facture n’a encore été émise pour cette commande.', download:'Télécharger PDF', downloadError:'Fichier de facture indisponible. Contactez le vendeur.', subtotal:'Sous-total', shipping:'Livraison', status:{pending:'En attente du vendeur',accepted:'Acceptée',preparing:'En préparation',shipped:'Expédiée',delivered:'Livrée',completed:'Terminée',cancelled:'Annulée',disputed:'Litige en cours',refunded:'Remboursée'}, steps:['Commande passée','Acceptée','Préparation','Expédiée','Livrée'], unknown:'Mise à jour', seller:'Vendeur', warrantyTerms:'Conditions de garantie', noTerms:'Aucune condition supplémentaire.', demo:'COMMANDE TEST', demoHint:'Des commandes exemples sont affichées pour tester le suivi. Elles ne sont pas réelles.' },
  ar: { title:'طلباتي', subtitle:'تابع مشترياتك والضمان والفواتير من مكان واحد.', refresh:'تحديث', loading:'جاري تحميل الطلبات…', failed:'تعذر تحميل الطلبات. حاول مجدداً.', empty:'لا توجد طلبات بعد', emptyHint:'ستظهر مشترياتك المؤكدة هنا مع تحديث حالة الطلب.', order:'طلب', placed:'تاريخ الطلب', total:'الإجمالي', details:'عرض الطلب', back:'كل الطلبات', current:'المرحلة الحالية', timeline:'مراحل الطلب', item:'المنتجات', delivery:'بيانات التوصيل', recipient:'المستلم', address:'العنوان', phone:'الهاتف', warranty:'الضمان', warrantyNone:'لم يحدد البائع مدة ضمان لهذا المنتج.', warrantyStarts:'يبدأ الضمان عند التسليم', warrantyEnds:'نهاية التغطية', warrantyActive:'الضمان ساري', warrantyExpired:'انتهى الضمان', warrantyWaiting:'يبدأ بعد تأكيد التسليم', daysLeft:'أيام متبقية', invoices:'الفواتير', invoice:'فاتورة', invoiceNone:'لم تصدر فاتورة لهذا الطلب بعد.', download:'تحميل PDF', downloadError:'ملف الفاتورة غير متاح. تواصل مع البائع.', subtotal:'المجموع الفرعي', shipping:'التوصيل', status:{pending:'بانتظار البائع',accepted:'تم القبول',preparing:'قيد التحضير',shipped:'تم الشحن',delivered:'تم التسليم',completed:'مكتمل',cancelled:'ملغى',disputed:'قيد النزاع',refunded:'تم الاسترجاع'}, steps:['تم إنشاء الطلب','قبله البائع','قيد التحضير','تم الشحن','تم التسليم'], unknown:'تحديث', seller:'البائع', warrantyTerms:'شروط الضمان', noTerms:'لا توجد شروط إضافية.', demo:'طلب تجريبي', demoHint:'هذه طلبات وهمية للاختبار فقط وليست مشتريات حقيقية.' }
} as const;

const statusOrder = ['pending','accepted','preparing','shipped','delivered','completed'];
const dateText = (value: string, lang: string) => new Intl.DateTimeFormat(lang==='ar'?'ar-TN':lang==='fr'?'fr-TN':'en-GB',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));
const dateOnly = (value: Date, lang: string) => new Intl.DateTimeFormat(lang==='ar'?'ar-TN':lang==='fr'?'fr-TN':'en-GB',{dateStyle:'medium'}).format(value);
const createDemoOrders = (): OrderBundle[] => {
  const now = Date.now();
  const fixtures = [
    {number:90003,status:'shipped',days:1,title:'INA water pump · Demo',ref:'538 0075 10',price:298,events:['order_placed','status_accepted','status_preparing','status_shipped']},
    {number:90002,status:'preparing',days:3,title:'Brake discs set · Demo',ref:'DEMO-BRK-220',price:185,events:['order_placed','status_accepted','status_preparing']},
    {number:90001,status:'pending',days:5,title:'Oil filter · Demo',ref:'DEMO-OIL-001',price:32,events:['order_placed']}
  ];
  return fixtures.map(fixture=>{
    const createdAt=new Date(now-fixture.days*86400000).toISOString();
    const id='demo-order-'+fixture.number;
    const order:OrderRow={id,order_number:fixture.number,status:fixture.status,subtotal_tnd:fixture.price,shipping_tnd:8,total_tnd:fixture.price+8,shipping_name:'Demo Customer',shipping_phone:'+216 20 000 000',shipping_governorate:'Tunis',shipping_address:'Demo address · Test data',created_at:createdAt,updated_at:new Date(now-(fixture.days-0.5)*86400000).toISOString(),delivered_at:null,seller_id:'demo-seller'};
    const items:ItemRow[]=[{id:id+'-item',order_id:id,title_snapshot:fixture.title,reference_snapshot:fixture.ref,quantity:1,unit_price_tnd:fixture.price,warranty_months:12,warranty_terms_snapshot:'Demo warranty terms for UI testing only.'}];
    const events:EventRow[]=fixture.events.map((event,index)=>({id:id+'-event-'+index,order_id:id,event_type:event,note:null,created_at:new Date(new Date(createdAt).getTime()+index*3*3600000).toISOString()}));
    return {order,items,events,invoices:[],isDemo:true};
  });
};

export default function CustomerOrders({ lang='en', formatMoney, onLogin }: { lang?: 'en'|'fr'|'ar'; formatMoney: (value:number)=>string; onLogin?:()=>void }) {
  const { user } = useSupabaseAuth();
  const t = words[lang];
  const [orders,setOrders] = useState<OrderBundle[]>([]);
  const [selectedId,setSelectedId] = useState<string|null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [downloading,setDownloading] = useState<string|null>(null);
  const load = useCallback(async () => {
    if (!user) { setOrders([]); setLoading(false); return; }
    if (!supabase) { setOrders(createDemoOrders()); setLoading(false); return; }
    setLoading(true); setError('');
    const {data: rows,error: orderError} = await supabase.from('orders').select('*').eq('buyer_id',user.id).order('created_at',{ascending:false});
    if (orderError) { setOrders(createDemoOrders()); setError(orderError.message); setLoading(false); return; }
    const list = (rows||[]) as OrderRow[];
    const demoOrders=createDemoOrders();
    if (!list.length) { setOrders(demoOrders); setLoading(false); return; }
    const ids = list.map(o=>o.id);
    const [itemResult,eventResult,invoiceResult] = await Promise.all([
      supabase.from('order_items').select('*').in('order_id',ids),
      supabase.from('order_events').select('*').in('order_id',ids).order('created_at',{ascending:true}),
      supabase.from('order_invoices').select('*').in('order_id',ids).order('issued_at',{ascending:false})
    ]);
    if (itemResult.error || eventResult.error || invoiceResult.error) {
      setOrders(demoOrders);
      setError((itemResult.error||eventResult.error||invoiceResult.error)?.message || t.failed);
      setLoading(false); return;
    }
    setOrders([...list.map(order=>({order,items:((itemResult.data||[]) as ItemRow[]).filter(x=>x.order_id===order.id),events:((eventResult.data||[]) as EventRow[]).filter(x=>x.order_id===order.id),invoices:((invoiceResult.data||[]) as InvoiceRow[]).filter(x=>x.order_id===order.id)})),...demoOrders]);
    setLoading(false);
  },[user,t.failed]);
  useEffect(()=>{void load();},[load]);
  const selected = useMemo(()=>orders.find(x=>x.order.id===selectedId)||null,[orders,selectedId]);
  const statusLabel = (status:string) => (t.status as Record<string,string>)[status] || status;
  const stepIndex = (status:string) => statusOrder.indexOf(status);
  const downloadInvoice = async (invoice:InvoiceRow) => {
    if (!supabase) return;
    setDownloading(invoice.id);
    const {data,error:signError} = await supabase.storage.from('order-invoices').createSignedUrl(invoice.storage_path,60);
    setDownloading(null);
    if(signError || !data?.signedUrl) { window.alert(t.downloadError); return; }
    window.open(data.signedUrl,'_blank','noopener,noreferrer');
  };
  if (!user) return <section className="panel empty-state"><h2>{t.title}</h2><p>{t.emptyHint}</p><button className="primary-btn" onClick={onLogin}>Sign in to view orders</button></section>;
  return <section className={'customer-orders '+(lang==='ar'?'rtl':'')} dir={lang==='ar'?'rtl':'ltr'}>
    <div className="orders-heading"><div><div className="eyebrow">TUNCAR · ACCOUNT</div><h1>{t.title}</h1><p>{t.subtitle}</p><small className="orders-demo-note">{t.demoHint}</small></div><button className="ghost-btn" onClick={()=>void load()} disabled={loading}><RefreshCw size={15}/>{t.refresh}</button></div>
    {error&&<div className="notice orders-error">{t.failed} <small>{error}</small><button className="ghost-btn" onClick={()=>void load()}>{t.refresh}</button></div>}
    {loading?<div className="panel orders-message">{t.loading}</div>:selected?
      <div className="order-detail-view">
        <button className="ghost-btn orders-back" onClick={()=>setSelectedId(null)}><ArrowLeft size={15}/>{t.back}</button>
        <div className="order-detail-head"><div><span className="eyebrow">{t.order} #{selected.order.order_number} {selected.isDemo&&<em className="orders-demo-badge">{t.demo}</em>}</span><h2>{statusLabel(selected.order.status)}</h2><p>{t.placed} · {dateText(selected.order.created_at,lang)}</p></div><span className={'status '+(['completed','delivered'].includes(selected.order.status)?'ok':['cancelled','refunded','disputed'].includes(selected.order.status)?'bad':'warn')}>{statusLabel(selected.order.status)}</span></div>
        <div className="order-detail-grid">
          <section className="panel order-progress"><h3><Truck size={17}/>{t.timeline}</h3><p className="muted">{t.current}: <strong>{statusLabel(selected.order.status)}</strong></p>
            <div className="order-steps">{t.steps.map((label,i)=>{const index=stepIndex(selected.order.status);const done=index>=i && index>=0;const event=selected.events.find(e=>e.event_type==='order_placed'&&i===0)||selected.events.find(e=>e.event_type==='status_'+statusOrder[i]);return <div className={'order-step '+(done?'done':'')} key={label}><span className="order-step-marker">{done?'✓':i+1}</span><div><strong>{label}</strong><small>{event?dateText(event.created_at,lang):i===0?dateText(selected.order.created_at,lang):'—'}</small></div></div>;})}</div>
            {selected.events.filter(e=>!['order_placed',...statusOrder.map(s=>'status_'+s)].includes(e.event_type)).map(e=><div className="order-event-note" key={e.id}><strong>{e.event_type.replaceAll('_',' ')}</strong><small>{dateText(e.created_at,lang)}</small>{e.note&&<p>{e.note}</p>}</div>)}
          </section>
          <section className="panel order-cost"><h3><Package size={17}/>{t.item}</h3>{selected.items.map(item=><div className="order-line-item" key={item.id}><div><strong>{item.title_snapshot}</strong><small>{item.reference_snapshot||'—'} · Qty {item.quantity}</small></div><b>{formatMoney(Number(item.unit_price_tnd)*item.quantity)}</b></div>)}<div className="order-total-row"><span>{t.subtotal}</span><b>{formatMoney(Number(selected.order.subtotal_tnd))}</b></div><div className="order-total-row"><span>{t.shipping}</span><b>{formatMoney(Number(selected.order.shipping_tnd))}</b></div><div className="order-total-row grand"><span>{t.total}</span><b>{formatMoney(Number(selected.order.total_tnd))}</b></div></section>
          <section className="panel order-delivery"><h3>{t.delivery}</h3><div className="order-info"><small>{t.recipient}</small><strong>{selected.order.shipping_name}</strong><small>{t.phone}</small><strong>{selected.order.shipping_phone}</strong><small>{t.address}</small><strong>{selected.order.shipping_address}, {selected.order.shipping_governorate}</strong></div></section>
          <section className="panel order-warranty"><h3><ShieldCheck size={17}/>{t.warranty}</h3>{selected.items.map(item=>{const months=Number(item.warranty_months||0);const start=selected.order.delivered_at?new Date(selected.order.delivered_at):null;const end=start&&months?new Date(start.getTime()):null;if(end)end.setMonth(end.getMonth()+months);const remaining=end?Math.ceil((end.getTime()-Date.now())/86400000):null;const active=remaining!==null&&remaining>=0;return <div className="warranty-item" key={item.id}><strong>{item.title_snapshot}</strong>{months>0?<><div className="warranty-meta"><span>{months} months</span><span>{start?(active?t.warrantyActive:t.warrantyExpired):t.warrantyWaiting}</span></div>{start&&end&&<><div className="warranty-track"><span style={{width:Math.max(0,Math.min(100,100-(remaining!/(months*30.4375))*100))+'%'}}/></div><div className="warranty-dates"><span>{t.warrantyStarts}: {dateOnly(start,lang)}</span><span>{t.warrantyEnds}: {dateOnly(end,lang)}</span></div><div className="warranty-countdown">{active?remaining+' '+t.daysLeft:t.warrantyExpired}</div></>}</>:<p className="muted">{t.warrantyNone}</p>}{item.warranty_terms_snapshot&&<details><summary>{t.warrantyTerms}</summary><p>{item.warranty_terms_snapshot}</p></details>}</div>;})}</section>
          <section className="panel order-invoices"><h3><FileText size={17}/>{t.invoices}</h3>{selected.invoices.length?selected.invoices.map(invoice=><div className="invoice-row" key={invoice.id}><div><strong>{t.invoice} {invoice.invoice_number}</strong><small>{dateText(invoice.issued_at,lang)} · {formatMoney(Number(invoice.total_tnd))}</small></div><button className="secondary-btn" onClick={()=>void downloadInvoice(invoice)} disabled={downloading===invoice.id}>{downloading===invoice.id?t.loading:t.download}</button></div>):<p className="muted">{t.invoiceNone}</p>}</section>
        </div>
      </div>:
      orders.length?<div className="orders-list">{orders.map(bundle=><button type="button" className="order-list-card" key={bundle.order.id} onClick={()=>setSelectedId(bundle.order.id)}><div className="order-list-top"><div><span className="eyebrow">{t.order} #{bundle.order.order_number} {bundle.isDemo&&<em className="orders-demo-badge">{t.demo}</em>}</span><strong>{bundle.items.map(i=>i.title_snapshot).join(' · ')||'Order items'}</strong><small>{t.placed} · {dateText(bundle.order.created_at,lang)}</small></div><span className={'status '+(['completed','delivered'].includes(bundle.order.status)?'ok':['cancelled','refunded','disputed'].includes(bundle.order.status)?'bad':'warn')}>{statusLabel(bundle.order.status)}</span></div><div className="order-list-bottom"><span>{bundle.items.length} {t.item}</span><b>{formatMoney(Number(bundle.order.total_tnd))}</b><span className="order-open-link">{t.details} →</span></div></button>)}</div>:<div className="panel empty-state"><Package size={30}/><h2>{t.empty}</h2><p>{t.emptyHint}</p></div>}
  </section>;
}
