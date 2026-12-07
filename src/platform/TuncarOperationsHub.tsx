import { useCallback, useEffect, useMemo, useState } from 'react';
import { FileText, Truck, PackageCheck, X, RefreshCw, Plus, Printer, ShieldCheck, Search, ClipboardList, History } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { supabase } from '../lib/supabase';
import './tuncar-operations.css';

type Shipment = {
  id: string; shipment_number: string; order_id: string; order_number: number | null; seller_id: string; buyer_id: string;
  carrier_name: string; carrier_tracking_number: string | null; status: string;
  pickup_address: Record<string, unknown>; delivery_address: Record<string, unknown>;
  label_language: string; created_at: string; delivered_at: string | null;
};
type ShipmentEvent = { id:string; event_code:string; status:string; description:Record<string,string>; location_label:string|null; event_source:string; created_at:string; };
type BusinessDocument = {
  id: string; document_number: string; document_type: string; document_language: string;
  status: string; legal_status: string; currency: string; subtotal_amount: number;
  tax_rate: number; tax_amount: number; total_amount: number; recipient_snapshot: Record<string, any>;
  line_items: Array<{ description: string; quantity: number; unit_price: number }>;
  created_at: string; notes: string | null;
};
type OrderOption = {
  id: string; order_number: number; buyer_id: string; seller_id: string;
  shipping_name: string; shipping_phone: string; shipping_governorate: string; shipping_address: string;
};

const messages = {
  en: {
    launch:'Operations',myShipments:'My shipments',title:'TUNCAR Operations Center',subtitle:'Logistics, shipment traceability and business documents in one workspace.',
    close:'Close',overview:'Overview',shipments:'Shipments',documents:'Documents',refresh:'Refresh',
    totalShipments:'Total shipments',inTransit:'In transit',delivered:'Delivered',draftDocs:'Draft documents',
    createShipment:'Create shipment',createDocument:'Create document',shipmentNo:'Shipment ID',order:'Order',
    carrier:'Carrier company',tracking:'Carrier tracking number',pickup:'Pickup point / city',delivery:'Delivery destination',
    language:'Document language',save:'Save draft',create:'Create',cancel:'Cancel',status:'Status',date:'Created',
    actions:'Actions',history:'History',printLabel:'Print TUNCAR label',printDocument:'Print / Save PDF',emptyShipments:'No shipments yet. Create a shipment linked to an order.',
    emptyDocs:'No business documents yet. Create a draft document to prepare the paperwork.',
    chooseOrder:'Select an existing order',carrierPlaceholder:'Carrier name',trackingPlaceholder:'Optional tracking reference',
    pickupPlaceholder:'Seller pickup city / location',recipient:'Recipient / customer / supplier',recipientPlaceholder:'Legal or display name',
    type:'Document type',invoice:'Sales invoice (draft)',commission:'Commission invoice (draft)',settlement:'Seller settlement statement',
    receipt:'Payment receipt',credit:'Credit note',tax:'Tax summary',manifest:'Shipping manifest',pickupReceipt:'Pickup receipt',
    deliveryReceipt:'Delivery receipt',other:'Other document',description:'Line description',descriptionPlaceholder:'Service or product description',
    subtotal:'Amount before tax (HT)',taxRate:'Tax rate %',taxAmount:'Tax amount',total:'Total incl. tax (TTC)',notes:'Notes',
    draft:'DRAFT',legalWarning:'Draft only — not a legally issued tax invoice. Company tax identity, transaction model and Tunisian e-invoice requirements must be configured and validated before official issuance.',
    noOrders:'No eligible orders available.',created:'Saved successfully.',failed:'Could not save. Check permissions and try again.',
    trackingNone:'No carrier tracking reference yet',pickupStatus:'Pickup scheduled',collected:'Collected',quality:'Quality check',packed:'Packed',
    transit:'In transit',outDelivery:'Out for delivery',deliveredStatus:'Delivered',failedDelivery:'Delivery failed',returnRequested:'Return requested',returnTransit:'Return in transit',returned:'Returned',cancelled:'Cancelled',
    createdStatus:'Created',printHint:'Use your browser print dialog and choose “Save as PDF” or print on label stock.',
    orderRef:'Order reference',recipientAddress:'Delivery address',internal:'Internal administration only',roleDenied:'You do not have access to this workspace.',
    docNo:'Document number',issuedNever:'Not issued',draftStatus:'Draft',languageAr:'Arabic',languageFr:'French',languageEn:'English',
    shippingLabel:'TUNCAR shipping label',fulfilment:'FULFILLED BY TUNCAR',doNotShowSeller:'Seller identity is kept in internal records and is not printed on the customer-facing label.',
    saved:'Saved',selectType:'Select document type',newLine:'Description of goods or services',systemNote:'Operational document management. Carrier API, ClicToPay, e-signature and legal e-invoicing are not connected yet.'
  },
  fr: {
    launch:'Opérations',myShipments:'Mes expéditions',title:'Centre des opérations TUNCAR',subtitle:'Logistique, traçabilité des colis et documents professionnels.',
    close:'Fermer',overview:'Vue générale',shipments:'Expéditions',documents:'Documents',refresh:'Actualiser',
    totalShipments:'Expéditions totales',inTransit:'En transit',delivered:'Livrées',draftDocs:'Documents brouillons',
    createShipment:'Créer une expédition',createDocument:'Créer un document',shipmentNo:'N° expédition',order:'Commande',
    carrier:'Transporteur',tracking:'N° de suivi transporteur',pickup:'Lieu de collecte',delivery:'Destination',
    language:'Langue du document',save:'Enregistrer brouillon',create:'Créer',cancel:'Annuler',status:'Statut',date:'Créé le',
    actions:'Actions',history:'Historique',printLabel:'Imprimer étiquette TUNCAR',printDocument:'Imprimer / Enregistrer PDF',emptyShipments:'Aucune expédition. Créez-en une liée à une commande.',
    emptyDocs:'Aucun document. Créez un brouillon pour préparer les pièces administratives.',
    chooseOrder:'Choisir une commande existante',carrierPlaceholder:'Nom du transporteur',trackingPlaceholder:'Référence facultative',
    pickupPlaceholder:'Ville / lieu de collecte chez le vendeur',recipient:'Destinataire / client / fournisseur',recipientPlaceholder:'Nom légal ou affiché',
    type:'Type de document',invoice:'Facture de vente (brouillon)',commission:'Facture de commission (brouillon)',settlement:'Relevé de règlement vendeur',
    receipt:'Reçu de paiement',credit:'Avoir',tax:'Synthèse fiscale',manifest:'Manifeste d’expédition',pickupReceipt:'Bon de collecte',
    deliveryReceipt:'Bon de livraison',other:'Autre document',description:'Désignation',descriptionPlaceholder:'Description du produit ou service',
    subtotal:'Montant HT',taxRate:'Taux TVA %',taxAmount:'Montant TVA',total:'Total TTC',notes:'Notes',
    draft:'BROUILLON',legalWarning:'Brouillon uniquement — ce document n’est pas une facture fiscale légalement émise. Les données fiscales de la société, le modèle transactionnel et les exigences tunisiennes de facturation électronique doivent être validés avant émission officielle.',
    noOrders:'Aucune commande disponible.',created:'Enregistré avec succès.',failed:'Enregistrement impossible. Vérifiez les droits et réessayez.',
    trackingNone:'Aucune référence transporteur',pickupStatus:'Collecte planifiée',collected:'Collecté',quality:'Contrôle qualité',packed:'Emballé',
    transit:'En transit',outDelivery:'En cours de livraison',deliveredStatus:'Livré',failedDelivery:'Livraison échouée',returnRequested:'Retour demandé',returnTransit:'Retour en transit',returned:'Retourné',cancelled:'Annulée',
    createdStatus:'Créé',printHint:'Dans la fenêtre d’impression, choisissez « Enregistrer au format PDF » ou imprimez sur une étiquette.',
    orderRef:'Référence commande',recipientAddress:'Adresse de livraison',internal:'Usage administratif interne',roleDenied:'Vous n’avez pas accès à cet espace.',
    docNo:'N° document',issuedNever:'Non émis',draftStatus:'Brouillon',languageAr:'Arabe',languageFr:'Français',languageEn:'Anglais',
    shippingLabel:'Étiquette d’expédition TUNCAR',fulfilment:'EXPÉDIÉ PAR TUNCAR',doNotShowSeller:'L’identité du vendeur reste dans les dossiers internes et ne figure pas sur l’étiquette client.',
    saved:'Enregistré',selectType:'Choisir le type',newLine:'Désignation des biens ou services',systemNote:'Gestion opérationnelle. API transporteur, ClicToPay, signature électronique et e-facture légale ne sont pas encore connectés.'
  },
  ar: {
    launch:'العمليات',myShipments:'شحناتي',title:'مركز عمليات TUNCAR',subtitle:'إدارة الشحنات وتتبعها والوثائق التجارية من مكان واحد.',
    close:'إغلاق',overview:'نظرة عامة',shipments:'الشحنات',documents:'الوثائق',refresh:'تحديث',
    totalShipments:'مجموع الشحنات',inTransit:'في الطريق',delivered:'تم تسليمها',draftDocs:'وثائق مسودة',
    createShipment:'إنشاء شحنة',createDocument:'إنشاء وثيقة',shipmentNo:'رقم الشحنة',order:'الطلب',
    carrier:'شركة التوصيل',tracking:'رقم تتبع الناقل',pickup:'مكان الاستلام',delivery:'وجهة التسليم',
    language:'لغة الوثيقة',save:'حفظ كمسودة',create:'إنشاء',cancel:'إلغاء',status:'الحالة',date:'تاريخ الإنشاء',
    actions:'الإجراءات',history:'سجل الأحداث',printLabel:'طباعة ملصق TUNCAR',printDocument:'طباعة / حفظ PDF',emptyShipments:'لا توجد شحنات بعد. أنشئ شحنة مرتبطة بطلب موجود.',
    emptyDocs:'لا توجد وثائق بعد. أنشئ وثيقة مسودة لتحضير الملف الإداري.',
    chooseOrder:'اختر طلباً موجوداً',carrierPlaceholder:'اسم شركة التوصيل',trackingPlaceholder:'مرجع التتبع (اختياري)',
    pickupPlaceholder:'مدينة أو عنوان استلام القطعة من البائع',recipient:'الحريف / المستلم / المزود',recipientPlaceholder:'الاسم القانوني أو المعروض',
    type:'نوع الوثيقة',invoice:'فاتورة بيع (مسودة)',commission:'فاتورة عمولة (مسودة)',settlement:'كشف مستحقات البائع',
    receipt:'وصل دفع',credit:'إشعار خصم أو إرجاع',tax:'ملخص ضريبي',manifest:'قائمة الشحنات',pickupReceipt:'وصل استلام',
    deliveryReceipt:'وصل تسليم',other:'وثيقة أخرى',description:'وصف الخدمة أو المنتج',descriptionPlaceholder:'تفاصيل المنتج أو الخدمة',
    subtotal:'المبلغ دون الأداء HT',taxRate:'نسبة TVA %',taxAmount:'قيمة الأداء',total:'المجموع مع الأداء TTC',notes:'ملاحظات',
    draft:'مسودة',legalWarning:'هذه مسودة فقط وليست فاتورة جبائية صادرة قانونياً. يجب إعداد الهوية الجبائية للشركة وحسم النموذج التجاري والتحقق من متطلبات الفوترة الإلكترونية التونسية قبل الإصدار الرسمي.',
    noOrders:'لا توجد طلبات متاحة.',created:'تم الحفظ بنجاح.',failed:'تعذر الحفظ. تحقق من الصلاحيات وحاول مجدداً.',
    trackingNone:'لا يوجد رقم تتبع للناقل بعد',pickupStatus:'تمت برمجة الاستلام',collected:'تم الاستلام',quality:'مراقبة الجودة',packed:'تم التغليف',
    transit:'في الطريق',outDelivery:'خرج للتسليم',deliveredStatus:'تم التسليم',failedDelivery:'تعذر التسليم',returnRequested:'طلب إرجاع',returnTransit:'الإرجاع في الطريق',returned:'تم الإرجاع',cancelled:'ملغاة',
    createdStatus:'تم الإنشاء',printHint:'اختر «حفظ بصيغة PDF» من نافذة الطباعة أو اطبع على ورق الملصقات.',
    orderRef:'مرجع الطلب',recipientAddress:'عنوان التسليم',internal:'للاستخدام الإداري الداخلي',roleDenied:'ليست لديك صلاحية الدخول إلى هذا القسم.',
    docNo:'رقم الوثيقة',issuedNever:'لم تصدر',draftStatus:'مسودة',languageAr:'العربية',languageFr:'الفرنسية',languageEn:'الإنجليزية',
    shippingLabel:'ملصق شحن TUNCAR',fulfilment:'الشحن بواسطة TUNCAR',doNotShowSeller:'تبقى هوية البائع في السجلات الداخلية ولا تظهر على ملصق الحريف.',
    saved:'محفوظ',selectType:'اختر نوع الوثيقة',newLine:'وصف السلع أو الخدمات',systemNote:'إدارة تشغيلية. لم يتم بعد ربط شركة التوصيل أو ClicToPay أو الإمضاء الإلكتروني أو الفوترة الإلكترونية الرسمية.'
  }
} as const;

const statuses = ['created','pickup_scheduled','collected','quality_check','packed','in_transit','out_for_delivery','delivered','delivery_failed','return_requested','return_in_transit','returned','cancelled'];
const localized = (language:string,key:keyof typeof messages.en) => messages[language as keyof typeof messages]?.[key] || messages.en[key];
const statusText = (status: string, t: (key: keyof typeof messages.en) => string) => {
  const keys: Record<string, keyof typeof messages.en> = {
    created:'createdStatus',pickup_scheduled:'pickupStatus',collected:'collected',quality_check:'quality',
    packed:'packed',in_transit:'transit',out_for_delivery:'outDelivery',delivered:'deliveredStatus',
    delivery_failed:'failedDelivery',return_requested:'returnRequested',return_in_transit:'returnTransit',returned:'returned',cancelled:'cancelled'
  };
  return t(keys[status] || 'createdStatus');
};

export default function TuncarOperationsHub() {
  const { lang } = useLanguage();
  const { user, profile } = useSupabaseAuth();
  const t = (key: keyof typeof messages.en) => messages[lang][key];
  const isOwner = profile?.role === 'owner' || profile?.role === 'super_admin';
  const canShip = isOwner || profile?.role === 'orders_admin';
  const canViewShipments = canShip || profile?.role === 'seller' || profile?.role === 'customer';
  const [open,setOpen] = useState(false);
  const [tab,setTab] = useState<'overview'|'shipments'|'documents'>(profile?.role==='seller'||profile?.role==='customer'?'shipments':'overview');
  const [shipments,setShipments] = useState<Shipment[]>([]);
  const [documents,setDocuments] = useState<BusinessDocument[]>([]);
  const [expandedShipmentId,setExpandedShipmentId] = useState<string|null>(null);
  const [shipmentEvents,setShipmentEvents] = useState<Record<string,ShipmentEvent[]>>({});
  const [orders,setOrders] = useState<OrderOption[]>([]);
  const [loading,setLoading] = useState(false);
  const [notice,setNotice] = useState('');
  const [shipmentForm,setShipmentForm] = useState({orderId:'',carrier:'',tracking:'',pickup:''});
  const [documentForm,setDocumentForm] = useState({type:'invoice',recipient:'',description:'',amount:'',taxRate:'0',language:lang,notes:''});
  const [printingShipment,setPrintingShipment] = useState<Shipment|null>(null);
  const [printingDocument,setPrintingDocument] = useState<BusinessDocument|null>(null);
  const [search,setSearch] = useState('');

  const load = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true);
    const db = supabase;
    const requests = [];
    if (canViewShipments) requests.push(db.from('shipment_records').select('*').order('created_at',{ascending:false}).limit(100));
    else requests.push(Promise.resolve({data:[],error:null}));
    if (canShip) requests.push(db.from('orders').select('id,order_number,buyer_id,seller_id,shipping_name,shipping_phone,shipping_governorate,shipping_address').order('created_at',{ascending:false}).limit(100));
    else requests.push(Promise.resolve({data:[],error:null}));
    if (isOwner) requests.push(db.from('business_documents').select('*').order('created_at',{ascending:false}).limit(100));
    else requests.push(Promise.resolve({data:[],error:null}));
    const [shipmentsResult,ordersResult,documentsResult] = await Promise.all(requests);
    const error = shipmentsResult.error || ordersResult.error || documentsResult.error;
    if (error) setNotice(error.message);
    else {
      setShipments((shipmentsResult.data || []) as Shipment[]);
      setOrders((ordersResult.data || []) as OrderOption[]);
      setDocuments((documentsResult.data || []) as BusinessDocument[]);
      setNotice('');
    }
    setLoading(false);
  },[user?.id,canShip,canViewShipments,isOwner]);

  useEffect(()=>{ if(open) void load(); },[open,load]);
  useEffect(()=>{
    if(!printingShipment && !printingDocument) return;
    const timer=window.setTimeout(()=>window.print(),250);
    return ()=>window.clearTimeout(timer);
  },[printingShipment,printingDocument]);

  const selectedOrder = useMemo(()=>orders.find(order=>order.id===shipmentForm.orderId),[orders,shipmentForm.orderId]);
  const loadEvents = async (shipmentId:string) => {
    if(!supabase)return;
    if(expandedShipmentId===shipmentId){setExpandedShipmentId(null);return;}
    const {data,error}=await supabase.from('shipment_events').select('id,event_code,status,description,location_label,event_source,created_at').eq('shipment_id',shipmentId).order('created_at',{ascending:false});
    if(error){setNotice(error.message);return;}
    setShipmentEvents(current=>({...current,[shipmentId]:(data||[]) as ShipmentEvent[]}));
    setExpandedShipmentId(shipmentId);
  };
  const filteredShipments = shipments.filter(item => !search || [item.shipment_number,item.carrier_name,item.carrier_tracking_number||'',item.status].join(' ').toLowerCase().includes(search.toLowerCase()));
  const stats = useMemo(()=>({
    total:shipments.length,
    transit:shipments.filter(s=>['collected','quality_check','packed','in_transit','out_for_delivery'].includes(s.status)).length,
    delivered:shipments.filter(s=>s.status==='delivered').length,
    drafts:documents.filter(d=>d.status==='draft').length
  }),[shipments,documents]);

  const createShipment = async () => {
    if(!supabase || !user || !selectedOrder || !shipmentForm.carrier.trim()) return;
    setNotice('');
    const shipmentNumber = 'TC-SHP-' + new Date().getFullYear() + '-' + String(Date.now()).slice(-8);
    const {data,error} = await supabase.from('shipment_records').insert({
      shipment_number:shipmentNumber,order_id:selectedOrder.id,order_number:selectedOrder.order_number,buyer_id:selectedOrder.buyer_id,seller_id:selectedOrder.seller_id,
      carrier_name:shipmentForm.carrier.trim(),carrier_tracking_number:shipmentForm.tracking.trim()||null,
      pickup_address:{label:shipmentForm.pickup.trim(),seller_id:selectedOrder.seller_id},
      delivery_address:{name:selectedOrder.shipping_name,phone:selectedOrder.shipping_phone,governorate:selectedOrder.shipping_governorate,address:selectedOrder.shipping_address},
      label_language:lang,created_by:user.id
    }).select('*').single();
    if(error || !data){setNotice(error?.message||t('failed'));return;}
    await supabase.from('shipment_events').insert({
      shipment_id:data.id,event_code:'shipment_created',status:'created',
      description:{en:'Shipment created by TUNCAR',fr:'Expédition créée par TUNCAR',ar:'تم إنشاء الشحنة بواسطة TUNCAR'},
      event_source:'tuncar_admin',actor_id:user.id,metadata:{order_number:selectedOrder.order_number}
    });
    setShipmentForm({orderId:'',carrier:'',tracking:'',pickup:''});
    setNotice(t('created')); await load();
  };

  const updateShipment = async (shipment:Shipment,status:string) => {
    if(!supabase || !user) return;
    const updates:any={status,updated_at:new Date().toISOString()};
    if(status==='collected') updates.collected_at=new Date().toISOString();
    if(status==='delivered') updates.delivered_at=new Date().toISOString();
    const {error}=await supabase.from('shipment_records').update(updates).eq('id',shipment.id);
    if(error){setNotice(error.message);return;}
    const {error:eventError}=await supabase.from('shipment_events').insert({
      shipment_id:shipment.id,event_code:status,status,
      description:{en:'Status updated by authorized TUNCAR staff',fr:'Statut mis à jour par un agent TUNCAR autorisé',ar:'تم تحديث الحالة بواسطة موظف TUNCAR مخول'},
      event_source:'tuncar_admin',actor_id:user.id
    });
    if(eventError)setNotice(eventError.message); else setNotice(t('created'));
    await load();
  };

  const createDocument = async () => {
    if(!supabase || !user || !isOwner || !documentForm.recipient.trim() || !documentForm.description.trim()) return;
    const subtotal = Math.max(0,Number(documentForm.amount)||0);
    const rate = Math.max(0,Math.min(100,Number(documentForm.taxRate)||0));
    const tax = Math.round(subtotal*rate*10)/1000;
    const total = Math.round((subtotal+tax)*1000)/1000;
    const documentNumber='DRAFT-'+new Date().getFullYear()+'-'+String(Date.now()).slice(-8);
    const {error}=await supabase.from('business_documents').insert({
      document_number:documentNumber,document_type:documentForm.type,document_language:documentForm.language,
      status:'draft',legal_status:'pending_legal_setup',currency:'TND',
      subtotal_amount:subtotal,tax_rate:rate,tax_amount:tax,total_amount:total,
      issuer_snapshot:{name:'TUNCAR',website:'TUNCAR.TN',tax_identifier:null},
      recipient_snapshot:{name:documentForm.recipient.trim()},
      line_items:[{description:documentForm.description.trim(),quantity:1,unit_price:subtotal}],
      notes:documentForm.notes.trim()||null,created_by:user.id
    });
    if(error){setNotice(error.message);return;}
    setDocumentForm({type:'invoice',recipient:'',description:'',amount:'',taxRate:'19',language:lang,notes:''});
    setNotice(t('created')); await load();
  };

  const documentLabel = (type:string,language:string=lang) => {
    const map:Record<string,keyof typeof messages.en>={invoice:'invoice',commission_invoice:'commission',settlement_statement:'settlement',payment_receipt:'receipt',credit_note:'credit',tax_summary:'tax',shipping_manifest:'manifest',pickup_receipt:'pickupReceipt',delivery_receipt:'deliveryReceipt',other:'other'};
    return localized(language,map[type]||'other');
  };

  if(!user || !profile || (!isOwner && !canShip && !canViewShipments)) return null;

  return <>
    <button className="tuncar-ops-launcher no-print" onClick={()=>setOpen(true)}><ClipboardList size={17}/><span>{profile.role==='customer'?t('myShipments'):t('launch')}</span></button>
    {open && <div className="tuncar-ops-backdrop no-print" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setOpen(false);}}>
      <section className="tuncar-ops-window" role="dialog" aria-modal="true" aria-label={t('title')} dir={lang==='ar'?'rtl':'ltr'}>
        <header className="tuncar-ops-header"><div><div className="tuncar-ops-eyebrow">TUNCAR · CONTROL CENTER</div><h2>{t('title')}</h2><p>{t('subtitle')}</p></div><button className="tuncar-ops-icon-btn" onClick={()=>setOpen(false)} aria-label={t('close')}><X/></button></header>
        <nav className="tuncar-ops-tabs">
          {canShip && <button className={tab==='overview'?'active':''} onClick={()=>setTab('overview')}>{t('overview')}</button>}
          {canViewShipments && <button className={tab==='shipments'?'active':''} onClick={()=>setTab('shipments')}><Truck size={15}/>{t('shipments')}</button>}
          {isOwner && <button className={tab==='documents'?'active':''} onClick={()=>setTab('documents')}><FileText size={15}/>{t('documents')}</button>}
          <button className="tuncar-ops-refresh" onClick={()=>void load()}><RefreshCw size={14}/>{t('refresh')}</button>
        </nav>
        <main className="tuncar-ops-content">
          {notice && <div className="tuncar-ops-notice">{notice}</div>}
          {tab==='overview' && <><div className="tuncar-ops-kpis">
            <article><Truck/><span>{t('totalShipments')}</span><strong>{stats.total}</strong></article>
            <article><PackageCheck/><span>{t('inTransit')}</span><strong>{stats.transit}</strong></article>
            <article><ShieldCheck/><span>{t('delivered')}</span><strong>{stats.delivered}</strong></article>
            <article><FileText/><span>{t('draftDocs')}</span><strong>{stats.drafts}</strong></article>
          </div><div className="tuncar-ops-note"><ShieldCheck size={18}/><div><strong>{t('internal')}</strong><p>{t('systemNote')}</p></div></div></>}
          {tab==='shipments' && canViewShipments && <div className="tuncar-ops-grid">
            {canShip && <section className="tuncar-ops-card"><div className="tuncar-ops-card-head"><div><h3>{t('createShipment')}</h3><p>{t('internal')}</p></div><Plus/></div>
              <label>{t('order')}<select value={shipmentForm.orderId} onChange={e=>setShipmentForm({...shipmentForm,orderId:e.target.value})}><option value="">{t('chooseOrder')}</option>{orders.map(o=><option key={o.id} value={o.id}>#{o.order_number} · {o.shipping_governorate}</option>)}</select></label>
              <label>{t('carrier')}<input value={shipmentForm.carrier} onChange={e=>setShipmentForm({...shipmentForm,carrier:e.target.value})} placeholder={t('carrierPlaceholder')}/></label>
              <label>{t('tracking')}<input value={shipmentForm.tracking} onChange={e=>setShipmentForm({...shipmentForm,tracking:e.target.value})} placeholder={t('trackingPlaceholder')}/></label>
              <label>{t('pickup')}<input value={shipmentForm.pickup} onChange={e=>setShipmentForm({...shipmentForm,pickup:e.target.value})} placeholder={t('pickupPlaceholder')}/></label>
              <button className="tuncar-ops-primary" disabled={!selectedOrder||!shipmentForm.carrier.trim()} onClick={()=>void createShipment()}>{t('createShipment')}</button>
              {!orders.length&&<small>{t('noOrders')}</small>}
            </section>}
            <section className="tuncar-ops-card"><div className="tuncar-ops-card-head"><div><h3>{t('shipments')}</h3><p>{t('shipmentNo')} · {t('status')}</p></div><Search/></div>
              <input className="tuncar-ops-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder={t('shipmentNo')}/>
              {loading?<p>…</p>:filteredShipments.length===0?<div className="tuncar-ops-empty">{t('emptyShipments')}</div>:<div className="tuncar-ops-list">{filteredShipments.map(shipment=><article key={shipment.id} className="tuncar-ops-row"><div className="tuncar-ops-row-main"><strong>{shipment.shipment_number}</strong><span>{shipment.carrier_name} · {shipment.carrier_tracking_number||t('trackingNone')}</span><small>{statusText(shipment.status,t)}</small></div><div className="tuncar-ops-row-actions"><button onClick={()=>setPrintingShipment(shipment)} title={t('printLabel')}><Printer size={15}/></button><button onClick={()=>void loadEvents(shipment.id)} title={t('history')}><History size={15}/></button>{canShip?<select aria-label={t('status')} value={shipment.status} onChange={e=>void updateShipment(shipment,e.target.value)}>{statuses.map(status=><option key={status} value={status}>{statusText(status,t)}</option>)}</select>:<small>{statusText(shipment.status,t)}</small>}</div>{expandedShipmentId===shipment.id&&<div className="tuncar-ops-event-history">{(shipmentEvents[shipment.id]||[]).map(event=><div key={event.id}><i/><section><strong>{statusText(event.status,t)}</strong><small>{new Date(event.created_at).toLocaleString(lang==='ar'?'ar-TN':lang==='fr'?'fr-TN':'en-TN')} · {event.event_source}</small>{event.location_label&&<small>{event.location_label}</small>}</section></div>)}</div>}</article>)}</div>}
            </section>
          </div>}
          {tab==='documents' && isOwner && <div className="tuncar-ops-grid">
            <section className="tuncar-ops-card"><div className="tuncar-ops-card-head"><div><h3>{t('createDocument')}</h3><p>{t('draft')}</p></div><FileText/></div>
              <label>{t('type')}<select value={documentForm.type} onChange={e=>setDocumentForm({...documentForm,type:e.target.value})}><option value="invoice">{t('invoice')}</option><option value="commission_invoice">{t('commission')}</option><option value="settlement_statement">{t('settlement')}</option><option value="payment_receipt">{t('receipt')}</option><option value="credit_note">{t('credit')}</option><option value="tax_summary">{t('tax')}</option><option value="shipping_manifest">{t('manifest')}</option><option value="pickup_receipt">{t('pickupReceipt')}</option><option value="delivery_receipt">{t('deliveryReceipt')}</option><option value="other">{t('other')}</option></select></label>
              <label>{t('language')}<select value={documentForm.language} onChange={e=>setDocumentForm({...documentForm,language:e.target.value as 'ar'|'fr'|'en'})}><option value="ar">{t('languageAr')}</option><option value="fr">{t('languageFr')}</option><option value="en">{t('languageEn')}</option></select></label>
              <label>{t('recipient')}<input value={documentForm.recipient} onChange={e=>setDocumentForm({...documentForm,recipient:e.target.value})} placeholder={t('recipientPlaceholder')}/></label>
              <label>{t('description')}<input value={documentForm.description} onChange={e=>setDocumentForm({...documentForm,description:e.target.value})} placeholder={t('descriptionPlaceholder')}/></label>
              <div className="tuncar-ops-two-fields"><label>{t('subtotal')}<input type="number" min="0" step="0.001" value={documentForm.amount} onChange={e=>setDocumentForm({...documentForm,amount:e.target.value})}/></label><label>{t('taxRate')}<input type="number" min="0" max="100" step="0.01" value={documentForm.taxRate} onChange={e=>setDocumentForm({...documentForm,taxRate:e.target.value})}/></label></div>
              <label>{t('notes')}<textarea value={documentForm.notes} onChange={e=>setDocumentForm({...documentForm,notes:e.target.value})}/></label>
              <button className="tuncar-ops-primary" disabled={!documentForm.recipient.trim()||!documentForm.description.trim()||!documentForm.amount} onClick={()=>void createDocument()}>{t('save')}</button>
              <div className="tuncar-ops-legal-warning">{t('legalWarning')}</div>
            </section>
            <section className="tuncar-ops-card"><div className="tuncar-ops-card-head"><div><h3>{t('documents')}</h3><p>{t('internal')}</p></div><FileText/></div>
              {loading?<p>…</p>:documents.length===0?<div className="tuncar-ops-empty">{t('emptyDocs')}</div>:<div className="tuncar-ops-list">{documents.map(doc=><article key={doc.id} className="tuncar-ops-row"><div className="tuncar-ops-row-main"><strong>{doc.document_number}</strong><span>{documentLabel(doc.document_type)} · {Number(doc.total_amount).toFixed(3)} {doc.currency}</span><small>{t('draftStatus')} · {new Date(doc.created_at).toLocaleDateString(lang==='ar'?'ar-TN':lang==='fr'?'fr-TN':'en-TN')}</small></div><button onClick={()=>setPrintingDocument(doc)} title={t('printDocument')}><Printer size={15}/></button></article>)}</div>}
            </section>
          </div>}
        </main>
      </section>
    </div>}
    {(printingShipment||printingDocument) && <div id="tuncar-print-root" dir={printingDocument?.document_language==='ar'||printingShipment?.label_language==='ar'?'rtl':'ltr'}>
      {printingShipment && <div className="tuncar-print-label">
        <div className="tuncar-print-brand"><strong>TUNCAR</strong><span>{localized(printingShipment.label_language,'shippingLabel')}</span></div>
        <div className="tuncar-print-draft">{localized(printingShipment.label_language,'internal')}</div>
        <h1>{printingShipment.shipment_number}</h1><div className="tuncar-print-line"><b>{localized(printingShipment.label_language,'orderRef')}</b><span>{printingShipment.order_id}</span></div>
        <div className="tuncar-print-line"><b>{localized(printingShipment.label_language,'carrier')}</b><span>{printingShipment.carrier_name}</span></div>
        <div className="tuncar-print-line"><b>{localized(printingShipment.label_language,'tracking')}</b><span>{printingShipment.carrier_tracking_number||'—'}</span></div>
        <div className="tuncar-print-block"><b>{localized(printingShipment.label_language,'recipientAddress')}</b><p>{String(printingShipment.delivery_address.name||'')} · {String(printingShipment.delivery_address.phone||'')}</p><p>{String(printingShipment.delivery_address.governorate||'')} · {String(printingShipment.delivery_address.address||'')}</p></div>
        <div className="tuncar-print-fulfilment">{localized(printingShipment.label_language,'fulfilment')}</div><p className="tuncar-print-foot">{localized(printingShipment.label_language,'doNotShowSeller')}</p>
      </div>}
      {printingDocument && <div className="tuncar-print-document">
        <div className="tuncar-print-doc-head"><div><strong>TUNCAR</strong><small>TUNCAR.TN</small></div><span>{documentLabel(printingDocument.document_type,printingDocument.document_language)}</span></div>
        <div className="tuncar-print-draft">{localized(printingDocument.document_language,'draft')} · {printingDocument.legal_status}</div>
        <h1>{printingDocument.document_number}</h1><div className="tuncar-print-line"><b>{localized(printingDocument.document_language,'recipient')}</b><span>{String(printingDocument.recipient_snapshot.name||'')}</span></div>
        <table><thead><tr><th>{localized(printingDocument.document_language,'description')}</th><th>{localized(printingDocument.document_language,'subtotal')}</th></tr></thead><tbody>{printingDocument.line_items.map((item,index)=><tr key={index}><td>{item.description}</td><td>{Number(item.unit_price).toFixed(3)} {printingDocument.currency}</td></tr>)}</tbody></table>
        <div className="tuncar-print-totals"><p>{localized(printingDocument.document_language,'subtotal')}: {Number(printingDocument.subtotal_amount).toFixed(3)} {printingDocument.currency}</p><p>{localized(printingDocument.document_language,'taxAmount')} ({printingDocument.tax_rate}%): {Number(printingDocument.tax_amount).toFixed(3)} {printingDocument.currency}</p><h2>{localized(printingDocument.document_language,'total')}: {Number(printingDocument.total_amount).toFixed(3)} {printingDocument.currency}</h2></div>
        {printingDocument.notes&&<p>{printingDocument.notes}</p>}<div className="tuncar-print-legal">{localized(printingDocument.document_language,'legalWarning')}</div>
      </div>}
    </div>}
  </>;
}
