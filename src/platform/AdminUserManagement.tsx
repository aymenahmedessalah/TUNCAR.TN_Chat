import { useEffect, useMemo, useState } from 'react';
import { KeyRound, Plus, RefreshCw, Search, ShieldCheck, Trash2, UserRound, UserX, Pencil } from 'lucide-react';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { useLanguage } from '../context/LanguageContext';

type ManagedUser={id:string;email:string|null;display_name:string;phone:string|null;role:string;is_suspended:boolean;created_at:string|null;last_sign_in_at:string|null;email_confirmed_at:string|null};
type Role='customer'|'seller'|'catalog_admin'|'orders_admin'|'owner'|'super_admin';
const roles:Role[]=['customer','seller','catalog_admin','orders_admin','owner','super_admin'];
const labels={
 en:{title:'User management',sub:'Manage accounts, permissions and access without opening the Supabase dashboard.',search:'Search email, name or phone',refresh:'Refresh',user:'User',role:'Role',status:'Status',joined:'Joined',active:'Active',suspended:'Suspended',change:'Save role',suspend:'Suspend',restore:'Restore access',remove:'Delete user',password:'Set password',newPassword:'New password (8+ characters)',savePassword:'Update password',editDetails:'Edit details',phone:'Phone',saveDetails:'Save details',create:'Create account',email:'Email',name:'Display name',initialPassword:'Temporary password',createBtn:'Create user',empty:'No users match this search.',loading:'Loading users…',error:'Operation failed',saved:'Changes saved.',confirmDelete:'Permanently delete this user and their account data?',protected:'Protected account: only a super admin can manage owner/admin accounts.',self:'You cannot change or delete your own account.',total:'users'},
 fr:{title:'Gestion des utilisateurs',sub:'Gérez les comptes, les rôles et les accès sans ouvrir Supabase.',search:'Rechercher email, nom ou téléphone',refresh:'Actualiser',user:'Utilisateur',role:'Rôle',status:'État',joined:'Inscription',active:'Actif',suspended:'Suspendu',change:'Enregistrer le rôle',suspend:'Suspendre',restore:'Rétablir',remove:'Supprimer',password:'Définir un mot de passe',newPassword:'Nouveau mot de passe (8+ caractères)',savePassword:'Modifier le mot de passe',editDetails:'Modifier les détails',phone:'Téléphone',saveDetails:'Enregistrer',create:'Créer un compte',email:'Email',name:'Nom affiché',initialPassword:'Mot de passe temporaire',createBtn:'Créer',empty:'Aucun utilisateur trouvé.',loading:'Chargement…',error:'Échec de l’opération',saved:'Modifications enregistrées.',confirmDelete:'Supprimer définitivement cet utilisateur et ses données ?',protected:'Compte protégé : seul un super admin peut gérer les comptes administrateurs.',self:'Vous ne pouvez pas modifier ou supprimer votre propre compte.',total:'utilisateurs'},
 ar:{title:'إدارة المستخدمين',sub:'تحكم في الحسابات والصلاحيات والدخول من داخل TUNCAR دون الرجوع إلى Supabase.',search:'ابحث بالإيميل أو الاسم أو الهاتف',refresh:'تحديث',user:'المستخدم',role:'الصلاحية',status:'الحالة',joined:'تاريخ التسجيل',active:'نشط',suspended:'موقوف',change:'حفظ الصلاحية',suspend:'إيقاف الحساب',restore:'إرجاع الدخول',remove:'حذف المستخدم',password:'تغيير كلمة السر',newPassword:'كلمة سر جديدة (8 أحرف على الأقل)',savePassword:'تحديث كلمة السر',editDetails:'تعديل البيانات',phone:'الهاتف',saveDetails:'حفظ البيانات',create:'إضافة حساب',email:'البريد الإلكتروني',name:'الاسم الظاهر',initialPassword:'كلمة السر الأولية',createBtn:'إنشاء المستخدم',empty:'ما لقيناش مستخدمين.',loading:'جاري تحميل المستخدمين…',error:'فشلت العملية',saved:'تم حفظ التغييرات.',confirmDelete:'تأكيد حذف المستخدم وكل بيانات حسابه نهائياً؟',protected:'حساب محمي: إدارة حسابات المالكين والمسؤولين للسوبر أدمن فقط.',self:'ما تنجمش تبدّل أو تحذف حسابك الحالي.',total:'مستخدمين'}
} as const;
export default function AdminUserManagement(){
 const {session,profile}=useSupabaseAuth();
 const {lang}=useLanguage();
 const t=labels[lang]||labels.en;
 const roleNames:Record<string,Record<Role,string>>={
  en:{customer:'Customer',seller:'Seller',catalog_admin:'Catalogue administrator',orders_admin:'Orders administrator',owner:'Owner',super_admin:'Super administrator'},
  fr:{customer:'Client',seller:'Vendeur',catalog_admin:'Administrateur catalogue',orders_admin:'Administrateur commandes',owner:'Propriétaire',super_admin:'Super administrateur'},
  ar:{customer:'حريف',seller:'بائع',catalog_admin:'مسؤول الكتالوج',orders_admin:'مسؤول الطلبات',owner:'المالك',super_admin:'المشرف العام'}
 };
 const roleName=(role:Role)=>roleNames[lang]?.[role]||roleNames.en[role];

 const [users,setUsers]=useState<ManagedUser[]>([]);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState('');
 const [error,setError]=useState('');
 const [message,setMessage]=useState('');
 const [query,setQuery]=useState('');
 const [createOpen,setCreateOpen]=useState(false);
 const [newUser,setNewUser]=useState({email:'',display_name:'',password:'',role:'customer' as Role});
 const [passwordTarget,setPasswordTarget]=useState('');
 const [passwordValue,setPasswordValue]=useState('');
 const [roleDrafts,setRoleDrafts]=useState<Record<string,Role>>({});
 const [editTarget,setEditTarget]=useState('');
 const [editDraft,setEditDraft]=useState({email:'',display_name:'',phone:''});
 const canManageProtected=profile?.role==='super_admin';
 const load=async()=>{
  if(!session?.access_token)return;
  setLoading(true);setError('');
  try{const r=await fetch('/api/admin/users',{headers:{Authorization:'Bearer '+session.access_token}});const d=await r.json();if(!r.ok)throw new Error(d.error||'Unable to load users');setUsers(d.users||[]);setRoleDrafts(Object.fromEntries((d.users||[]).map((u:ManagedUser)=>[u.id,u.role])));}
  catch(e){setError(e instanceof Error?e.message:'Unable to load users');}
  finally{setLoading(false);}
 };
 useEffect(()=>{void load();},[session?.access_token]);
 const visible=useMemo(()=>users.filter(u=>[u.email,u.display_name,u.phone,u.id].some(v=>(v||'').toLowerCase().includes(query.toLowerCase()))),[users,query]);
 const act=async(id:string,body:Record<string,unknown>)=>{
  setBusy(id);setError('');setMessage('');
  try{const r=await fetch('/api/admin/users',{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+(session?.access_token||'')},body:JSON.stringify({id,...body})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Operation failed');setMessage(t.saved);await load();}
  catch(e){setError(e instanceof Error?e.message:'Operation failed');}
  finally{setBusy('');}
 };
 const create=async()=>{
  setBusy('create');setError('');setMessage('');
  try{const r=await fetch('/api/admin/users',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+(session?.access_token||'')},body:JSON.stringify(newUser)});const d=await r.json();if(!r.ok)throw new Error(d.error||'Create failed');setNewUser({email:'',display_name:'',password:'',role:'customer'});setCreateOpen(false);setMessage(t.saved);await load();}
  catch(e){setError(e instanceof Error?e.message:'Create failed');}
  finally{setBusy('');}
 };
 const remove=async(u:ManagedUser)=>{
  if(!window.confirm(t.confirmDelete))return;
  setBusy(u.id);setError('');setMessage('');
  try{const r=await fetch('/api/admin/users',{method:'DELETE',headers:{'Content-Type':'application/json',Authorization:'Bearer '+(session?.access_token||'')},body:JSON.stringify({id:u.id})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Delete failed');setMessage(t.saved);await load();}
  catch(e){setError(e instanceof Error?e.message:'Delete failed');}
  finally{setBusy('');}
 };
 return <section className="admin-users panel">
  <div className="admin-users-head"><div><span className="garage-kicker">TUNCAR · ADMIN</span><h2><UserRound size={19}/>{t.title}</h2><p>{t.sub}</p></div><div className="admin-users-actions"><span>{users.length} {t.total}</span><button className="ghost-btn" onClick={()=>void load()} disabled={loading}><RefreshCw size={14}/>{t.refresh}</button><button className="primary-btn" onClick={()=>setCreateOpen(v=>!v)}><Plus size={15}/>{t.create}</button></div></div>
  {error&&<div className="notice" role="alert">{t.error}: {error}</div>}{message&&<div className="notice">{message}</div>}
  {createOpen&&<div className="admin-create-form"><input className="field" type="email" placeholder={t.email} value={newUser.email} onChange={e=>setNewUser({...newUser,email:e.target.value})}/><input className="field" placeholder={t.name} value={newUser.display_name} onChange={e=>setNewUser({...newUser,display_name:e.target.value})}/><input className="field" type="password" placeholder={t.initialPassword} value={newUser.password} onChange={e=>setNewUser({...newUser,password:e.target.value})}/><select className="field" value={newUser.role} onChange={e=>setNewUser({...newUser,role:e.target.value as Role})}>{roles.filter(r=>canManageProtected||!['owner','super_admin'].includes(r)).map(r=><option key={r} value={r}>{roleName(r)}</option>)}</select><button className="primary-btn" disabled={busy==='create'||!newUser.email.includes('@')||newUser.password.length<8} onClick={()=>void create()}>{t.createBtn}</button></div>}
  <label className="admin-users-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t.search}/></label>
  {loading?<p>{t.loading}</p>:<div className="admin-users-table-wrap"><table className="admin-users-table"><thead><tr><th>{t.user}</th><th>{t.role}</th><th>{t.status}</th><th>{t.joined}</th><th>Actions</th></tr></thead><tbody>{visible.map(u=>{
   const self=u.id===session?.user?.id;
   const protectedAccount=['owner','super_admin'].includes(u.role);
   const mayManage=!self&&(!protectedAccount||canManageProtected);
   return <tr key={u.id}><td><strong>{u.display_name||u.email||u.id.slice(0,8)}</strong><small>{u.email}</small><small>{u.phone||''}</small></td><td><select className="field admin-role-select" disabled={!mayManage||busy===u.id} value={roleDrafts[u.id]||u.role} onChange={e=>setRoleDrafts({...roleDrafts,[u.id]:e.target.value as Role})}>{roles.filter(r=>canManageProtected||!['owner','super_admin'].includes(r)).map(r=><option key={r} value={r}>{roleName(r)}</option>)}</select><button className="ghost-btn admin-mini-btn" disabled={!mayManage||busy===u.id||roleDrafts[u.id]===u.role} onClick={()=>void act(u.id,{action:'role',role:roleDrafts[u.id]})}>{t.change}</button></td><td><span className={'status '+(u.is_suspended?'warn':'ok')}>{u.is_suspended?t.suspended:t.active}</span><button className="ghost-btn admin-mini-btn" disabled={!mayManage||busy===u.id} onClick={()=>void act(u.id,{action:'suspend',suspended:!u.is_suspended})}>{u.is_suspended?t.restore:t.suspend}</button></td><td>{u.created_at?new Date(u.created_at).toLocaleDateString(): '—'}</td><td><div className="admin-row-actions"><button className="ghost-btn admin-mini-btn" disabled={!mayManage||busy===u.id} onClick={()=>{setEditTarget(editTarget===u.id?'':u.id);setEditDraft({email:u.email||'',display_name:u.display_name||'',phone:u.phone||''});}}><Pencil size={13}/>{t.editDetails}</button><button className="ghost-btn admin-mini-btn" disabled={!mayManage||busy===u.id} onClick={()=>{setPasswordTarget(passwordTarget===u.id?'':u.id);setPasswordValue('');}}><KeyRound size={13}/>{t.password}</button><button className="ghost-btn admin-mini-btn danger" disabled={!mayManage||busy===u.id} onClick={()=>void remove(u)}><Trash2 size={13}/>{t.remove}</button></div>{editTarget===u.id&&<div className="admin-password-form admin-edit-form"><input className="field" type="email" aria-label={t.email} value={editDraft.email} onChange={e=>setEditDraft({...editDraft,email:e.target.value})}/><input className="field" aria-label={t.name} value={editDraft.display_name} onChange={e=>setEditDraft({...editDraft,display_name:e.target.value})}/><input className="field" aria-label={t.phone} value={editDraft.phone} onChange={e=>setEditDraft({...editDraft,phone:e.target.value})}/><button className="primary-btn" disabled={busy===u.id||!editDraft.email.includes('@')} onClick={()=>{void act(u.id,{action:'profile',...editDraft});setEditTarget('');}}>{t.saveDetails}</button></div>}{passwordTarget===u.id&&<div className="admin-password-form"><input className="field" type="password" placeholder={t.newPassword} value={passwordValue} onChange={e=>setPasswordValue(e.target.value)}/><button className="primary-btn" disabled={passwordValue.length<8||busy===u.id} onClick={()=>{void act(u.id,{action:'password',password:passwordValue});setPasswordTarget('');}}>{t.savePassword}</button></div>}</td></tr>;
  })}</tbody></table>{!visible.length&&<p>{t.empty}</p>}</div>}
  <p className="admin-users-security"><ShieldCheck size={14}/> {t.protected} <UserX size={14}/> {t.self}</p>
 </section>;
}
