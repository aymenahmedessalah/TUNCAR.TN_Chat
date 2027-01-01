import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Check, Home, MapPin, Pencil, Plus, Save, Star, Trash2, UserRound, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { useLanguage } from '../context/LanguageContext';

type Props = { open: boolean; onClose: () => void };
type Address = {
  id: string; label: string; recipient_name: string; phone: string; alternate_phone: string | null;
  governorate: string; city: string; postal_code: string | null; address_line: string;
  additional_directions: string | null; is_default: boolean;
};
type AddressDraft = Omit<Address,'id'>;
const blankAddress = (name='',phone=''):AddressDraft => ({
  label:'Home',recipient_name:name,phone,alternate_phone:'',governorate:'Tunis',city:'',
  postal_code:'',address_line:'',additional_directions:'',is_default:false
});
const governorates = ['Ariana','Béja','Ben Arous','Bizerte','Gabès','Gafsa','Jendouba','Kairouan','Kasserine','Kébili','Kef','Mahdia','Manouba','Médenine','Monastir','Nabeul','Sfax','Sidi Bouzid','Siliana','Sousse','Tataouine','Tozeur','Tunis','Zaghouan'];
const words = {
 en:{back:'Back',title:'My profile',subtitle:'Manage your personal details and saved delivery addresses. Your checkout will be ready in a few clicks.',personal:'Personal information',first:'First name',last:'Last name',name:'Full name',email:'Email address',phone:'Primary phone',altPhone:'Alternative phone',governorate:'Governorate',city:'City',postal:'Postal code',save:'Save profile',saving:'Saving…',saved:'Profile saved successfully.',emailNote:'Changing your email may require confirmation from your inbox.',addresses:'Saved addresses',addressesHint:'Add home, work or any other delivery address. Choose one as your default.',add:'Add address',edit:'Edit',delete:'Delete',makeDefault:'Make default',default:'Default',label:'Address label',recipient:'Recipient name',address:'Street address and building',directions:'Delivery directions (optional)',saveAddress:'Save address',cancel:'Cancel',empty:'No saved addresses yet.',emptyHint:'Add your first address so checkout can fill itself automatically.',addressSaved:'Address saved.',addressDeleted:'Address deleted.',loading:'Loading saved addresses…',error:'Something went wrong. Please try again.',required:'Please complete all required address fields.',security:'Your saved addresses are private and visible only to your account.'},
 fr:{back:'Retour',title:'Mon profil',subtitle:'Gérez vos informations et vos adresses enregistrées. La commande sera préremplie en quelques clics.',personal:'Informations personnelles',first:'Prénom',last:'Nom',name:'Nom complet',email:'Adresse e-mail',phone:'Téléphone principal',altPhone:'Téléphone secondaire',governorate:'Gouvernorat',city:'Ville',postal:'Code postal',save:'Enregistrer le profil',saving:'Enregistrement…',saved:'Profil enregistré.',emailNote:'Le changement d’adresse e-mail peut nécessiter une confirmation.',addresses:'Adresses enregistrées',addressesHint:'Ajoutez votre domicile, travail ou une autre adresse et choisissez celle par défaut.',add:'Ajouter une adresse',edit:'Modifier',delete:'Supprimer',makeDefault:'Définir par défaut',default:'Par défaut',label:'Libellé',recipient:'Nom du destinataire',address:'Adresse et numéro',directions:'Instructions de livraison (facultatif)',saveAddress:'Enregistrer',cancel:'Annuler',empty:'Aucune adresse enregistrée.',emptyHint:'Ajoutez votre première adresse pour préremplir la commande.',addressSaved:'Adresse enregistrée.',addressDeleted:'Adresse supprimée.',loading:'Chargement des adresses…',error:'Une erreur est survenue. Réessayez.',required:'Veuillez remplir les champs obligatoires.',security:'Vos adresses sont privées et visibles uniquement depuis votre compte.'},
 ar:{back:'رجوع',title:'ملفي الشخصي',subtitle:'تحكم في معلوماتك الشخصية وعناوين التوصيل المحفوظة. وقت الطلب تختار فقط دون إعادة الكتابة.',personal:'المعلومات الشخصية',first:'الاسم',last:'اللقب',name:'الاسم الكامل',email:'البريد الإلكتروني',phone:'رقم الهاتف الأساسي',altPhone:'رقم هاتف إضافي',governorate:'الولاية',city:'المدينة / المعتمدية',postal:'الترقيم البريدي',save:'حفظ الملف الشخصي',saving:'جاري الحفظ…',saved:'تم حفظ الملف الشخصي.',emailNote:'تغيير البريد الإلكتروني قد يتطلب تأكيداً عبر البريد الجديد.',addresses:'عناوين التوصيل المحفوظة',addressesHint:'أضف عنوان المنزل أو العمل أو أي عنوان آخر، وحدد العنوان الافتراضي.',add:'إضافة عنوان',edit:'تعديل',delete:'حذف',makeDefault:'تعيين كافتراضي',default:'افتراضي',label:'اسم العنوان (المنزل، العمل...)',recipient:'اسم المستلم',address:'العنوان والشارع ورقم المبنى',directions:'تعليمات إضافية للتوصيل (اختياري)',saveAddress:'حفظ العنوان',cancel:'إلغاء',empty:'لا توجد عناوين محفوظة بعد.',emptyHint:'أضف عنوانك الأول حتى يتم ملء بيانات التوصيل تلقائياً.',addressSaved:'تم حفظ العنوان.',addressDeleted:'تم حذف العنوان.',loading:'جاري تحميل العناوين…',error:'حدث خطأ. حاول مرة أخرى.',required:'يرجى إكمال خانات العنوان الإجبارية.',security:'عناوينك خاصة ولا يمكن الاطلاع عليها إلا من حسابك.'}
} as const;

export default function AccountProfile({ open, onClose }: Props) {
  const { user, profile, refreshProfile } = useSupabaseAuth();
  const { lang } = useLanguage();
  const t=words[lang];
  const [firstName,setFirstName]=useState('');
  const [lastName,setLastName]=useState('');
  const [name,setName]=useState('');
  const [phone,setPhone]=useState('');
  const [alternatePhone,setAlternatePhone]=useState('');
  const [email,setEmail]=useState('');
  const [governorate,setGovernorate]=useState('Tunis');
  const [city,setCity]=useState('');
  const [postalCode,setPostalCode]=useState('');
  const [addresses,setAddresses]=useState<Address[]>([]);
  const [draft,setDraft]=useState<AddressDraft|null>(null);
  const [editingId,setEditingId]=useState<string|null>(null);
  const [busy,setBusy]=useState(false);
  const [loadingAddresses,setLoadingAddresses]=useState(false);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');

  const loadAddresses=useCallback(async()=>{
    if(!supabase||!user)return;
    setLoadingAddresses(true);
    const {data,error:loadError}=await supabase.from('customer_addresses').select('*').eq('user_id',user.id).order('is_default',{ascending:false}).order('created_at',{ascending:false});
    if(loadError)setError(loadError.message);else setAddresses((data||[]) as Address[]);
    setLoadingAddresses(false);
  },[user?.id]);

  useEffect(()=>{
    if(!open||!user)return;
    const full=profile?.display_name||String(user.user_metadata?.full_name||'');
    const parts=full.trim().split(/\s+/);
    setName(full);
    setFirstName(String((profile as any)?.first_name||parts.shift()||''));
    setLastName(String((profile as any)?.last_name||parts.join(' ')));
    setPhone(profile?.phone||'');
    setAlternatePhone(String((profile as any)?.alternate_phone||''));
    setEmail(user.email||'');
    setGovernorate(profile?.governorate||'Tunis');
    setCity(String((profile as any)?.city||''));
    setPostalCode(String((profile as any)?.postal_code||''));
    setError('');setMessage('');setDraft(null);setEditingId(null);
    void loadAddresses();
  },[open,user?.id,profile?.display_name,profile?.phone,profile?.governorate,loadAddresses]);

  if(!open||!user)return null;

  const saveProfile=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();if(!supabase)return;
    const display=[firstName.trim(),lastName.trim()].filter(Boolean).join(' ');
    if(display.length<2){setError(t.required);return;}
    setBusy(true);setError('');setMessage('');
    try{
      const {error:saveError}=await supabase.from('profiles').update({
        display_name:display,first_name:firstName.trim(),last_name:lastName.trim(),
        phone:phone.trim()||null,alternate_phone:alternatePhone.trim()||null,
        governorate:governorate||null,city:city.trim()||null,postal_code:postalCode.trim()||null
      }).eq('id',user.id);
      if(saveError)throw saveError;
      if(email.trim().toLowerCase()!==(user.email||'').toLowerCase()){
        const {error:emailError}=await supabase.auth.updateUser({email:email.trim()});
        if(emailError)throw emailError;
      }
      await refreshProfile();setMessage(t.saved);
    }catch(err){setError(err instanceof Error?err.message:t.error);}
    finally{setBusy(false);}
  };

  const startAddress=(address?:Address)=>{
    setEditingId(address?.id||null);
    setDraft(address?{
      label:address.label,recipient_name:address.recipient_name,phone:address.phone,
      alternate_phone:address.alternate_phone||'',governorate:address.governorate,city:address.city,
      postal_code:address.postal_code||'',address_line:address.address_line,
      additional_directions:address.additional_directions||'',is_default:address.is_default
    }:{...blankAddress(name||profile?.display_name||'',phone||profile?.phone||''),is_default:addresses.length===0});
    setError('');setMessage('');
  };
  const saveAddress=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();if(!supabase||!draft||!user)return;
    if(!draft.label.trim()||draft.recipient_name.trim().length<2||draft.phone.replace(/\D/g,'').length<8||!draft.governorate||draft.city.trim().length<2||draft.address_line.trim().length<5){setError(t.required);return;}
    setBusy(true);setError('');setMessage('');
    try{
      if(draft.is_default){
        const {error:clearError}=await supabase.from('customer_addresses').update({is_default:false}).eq('user_id',user.id).eq('is_default',true);
        if(clearError)throw clearError;
      }
      const payload={...draft,user_id:user.id,label:draft.label.trim(),recipient_name:draft.recipient_name.trim(),phone:draft.phone.trim(),alternate_phone:draft.alternate_phone?.trim()||null,city:draft.city.trim(),postal_code:draft.postal_code?.trim()||null,address_line:draft.address_line.trim(),additional_directions:draft.additional_directions?.trim()||null};
      const result=editingId
        ? await supabase.from('customer_addresses').update(payload).eq('id',editingId).eq('user_id',user.id)
        : await supabase.from('customer_addresses').insert(payload);
      if(result.error)throw result.error;
      setDraft(null);setEditingId(null);setMessage(t.addressSaved);await loadAddresses();
    }catch(err){setError(err instanceof Error?err.message:t.error);}
    finally{setBusy(false);}
  };
  const deleteAddress=async(id:string)=>{
    if(!supabase||!user||!window.confirm(t.delete+'?'))return;
    const {error:deleteError}=await supabase.from('customer_addresses').delete().eq('id',id).eq('user_id',user.id);
    if(deleteError)setError(deleteError.message);else{setAddresses(items=>items.filter(a=>a.id!==id));setMessage(t.addressDeleted);}
  };
  const setDefault=async(id:string)=>{
    if(!supabase||!user)return;setBusy(true);setError('');
    try{
      const {error:clearError}=await supabase.from('customer_addresses').update({is_default:false}).eq('user_id',user.id).eq('is_default',true);
      if(clearError)throw clearError;
      const {error:setErrorResult}=await supabase.from('customer_addresses').update({is_default:true}).eq('id',id).eq('user_id',user.id);
      if(setErrorResult)throw setErrorResult;
      await loadAddresses();setMessage(t.addressSaved);
    }catch(err){setError(err instanceof Error?err.message:t.error);}
    finally{setBusy(false);}
  };

  const field=(label:string,value:string,onChange:(v:string)=>void,props:Record<string,any>={})=><label className="profile-field">{label}<input className="field" value={value} onChange={e=>onChange(e.target.value)} {...props}/></label>;
  return <section className={'account-profile-page '+(lang==='ar'?'rtl':'')} dir={lang==='ar'?'rtl':'ltr'}>
    <div className="profile-page-heading"><button className="ghost-btn" onClick={onClose}><ArrowLeft size={16}/>{t.back}</button><div><div className="eyebrow">TUNCAR · ACCOUNT</div><h1>{t.title}</h1><p>{t.subtitle}</p></div></div>
    {error&&<div className="notice" role="alert">{error}</div>}{message&&<div className="notice" role="status">{message}</div>}
    <form className="panel profile-section" onSubmit={saveProfile}>
      <div className="profile-section-heading"><span className="profile-section-icon"><UserRound size={19}/></span><div><h2>{t.personal}</h2><p>{t.emailNote}</p></div></div>
      <div className="profile-fields-grid">
        {field(t.first,firstName,setFirstName,{required:true,autoComplete:'given-name'})}
        {field(t.last,lastName,setLastName,{required:true,autoComplete:'family-name'})}
        {field(t.phone,phone,setPhone,{type:'tel',autoComplete:'tel'})}
        {field(t.altPhone,alternatePhone,setAlternatePhone,{type:'tel'})}
        {field(t.email,email,setEmail,{type:'email',required:true,autoComplete:'email'})}
        <label className="profile-field">{t.governorate}<select className="field" value={governorate} onChange={e=>setGovernorate(e.target.value)}>{governorates.map(g=><option key={g} value={g}>{g}</option>)}</select></label>
        {field(t.city,city,setCity,{autoComplete:'address-level2'})}
        {field(t.postal,postalCode,setPostalCode,{autoComplete:'postal-code'})}
      </div>
      <div className="profile-actions"><button className="primary-btn" type="submit" disabled={busy}><Save size={16}/>{busy?t.saving:t.save}</button></div>
    </form>
    <section className="panel profile-section">
      <div className="profile-section-heading"><span className="profile-section-icon"><MapPin size={19}/></span><div><h2>{t.addresses}</h2><p>{t.addressesHint}</p></div><button className="primary-btn profile-add-address" onClick={()=>startAddress()}><Plus size={16}/>{t.add}</button></div>
      <p className="profile-privacy-note">{t.security}</p>
      {loadingAddresses?<p className="muted">{t.loading}</p>:addresses.length===0?<div className="profile-empty-address"><Home size={28}/><strong>{t.empty}</strong><span>{t.emptyHint}</span></div>:<div className="saved-address-grid">{addresses.map(address=><article className={'saved-address-card '+(address.is_default?'is-default':'')} key={address.id}><div className="saved-address-top"><span className="saved-address-label"><MapPin size={15}/>{address.label}</span>{address.is_default&&<span className="default-address-tag"><Star size={12}/>{t.default}</span>}</div><strong>{address.recipient_name}</strong><span>{address.phone}{address.alternate_phone?' · '+address.alternate_phone:''}</span><span>{address.address_line}</span><span>{address.city}, {address.governorate}{address.postal_code?' · '+address.postal_code:''}</span>{address.additional_directions&&<small>{address.additional_directions}</small>}<div className="saved-address-actions">{!address.is_default&&<button className="ghost-btn" disabled={busy} onClick={()=>void setDefault(address.id)}><Star size={14}/>{t.makeDefault}</button>}<button className="ghost-btn" onClick={()=>startAddress(address)}><Pencil size={14}/>{t.edit}</button><button className="ghost-btn danger" onClick={()=>void deleteAddress(address.id)}><Trash2 size={14}/>{t.delete}</button></div></article>)}</div>}
      {draft&&<form className="address-editor" onSubmit={event=>void saveAddress(event)}><div className="address-editor-heading"><h3>{editingId?t.edit:t.add}</h3><button type="button" className="icon-btn" onClick={()=>setDraft(null)} aria-label={t.cancel}><X size={17}/></button></div><div className="profile-fields-grid">
        <label className="profile-field">{t.label}<select className="field" value={draft.label} onChange={e=>setDraft(v=>v?({...v,label:e.target.value}):v)}>{['Home','Work','Family','Other'].map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="profile-field">{t.recipient}<input className="field" required value={draft.recipient_name} onChange={e=>setDraft(v=>v?({...v,recipient_name:e.target.value}):v)}/></label>
        <label className="profile-field">{t.phone}<input className="field" required type="tel" value={draft.phone} onChange={e=>setDraft(v=>v?({...v,phone:e.target.value}):v)}/></label>
        <label className="profile-field">{t.altPhone}<input className="field" type="tel" value={draft.alternate_phone||''} onChange={e=>setDraft(v=>v?({...v,alternate_phone:e.target.value}):v)}/></label>
        <label className="profile-field">{t.governorate}<select className="field" value={draft.governorate} onChange={e=>setDraft(v=>v?({...v,governorate:e.target.value}):v)}>{governorates.map(g=><option key={g}>{g}</option>)}</select></label>
        <label className="profile-field">{t.city}<input className="field" required value={draft.city} onChange={e=>setDraft(v=>v?({...v,city:e.target.value}):v)}/></label>
        <label className="profile-field">{t.postal}<input className="field" value={draft.postal_code||''} onChange={e=>setDraft(v=>v?({...v,postal_code:e.target.value}):v)}/></label>
        <label className="profile-field profile-field-wide">{t.address}<input className="field" required value={draft.address_line} onChange={e=>setDraft(v=>v?({...v,address_line:e.target.value}):v)}/></label>
        <label className="profile-field profile-field-wide">{t.directions}<textarea className="field" rows={2} value={draft.additional_directions||''} onChange={e=>setDraft(v=>v?({...v,additional_directions:e.target.value}):v)}/></label>
        <label className="profile-default-check"><input type="checkbox" checked={draft.is_default} onChange={e=>setDraft(v=>v?({...v,is_default:e.target.checked}):v)}/>{t.makeDefault}</label>
      </div><div className="profile-actions"><button type="button" className="ghost-btn" onClick={()=>setDraft(null)}>{t.cancel}</button><button type="submit" className="primary-btn" disabled={busy}><Check size={15}/>{busy?t.saving:t.saveAddress}</button></div></form>}
    </section>
  </section>;
}
