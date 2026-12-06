import { createClient } from '@supabase/supabase-js';

type Role='customer'|'seller'|'catalog_admin'|'orders_admin'|'owner'|'super_admin';
const allowedRoles:Role[]=['customer','seller','catalog_admin','orders_admin','owner','super_admin'];
const url=process.env.SUPABASE_URL||process.env.VITE_SUPABASE_URL||'https://wgubtckuwyoyrxvzoczw.supabase.co';
const publicKey=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.VITE_SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY||process.env.VITE_SUPABASE_ANON_KEY;
const secretKey=process.env.SUPABASE_SERVICE_ROLE_KEY||process.env.SUPABASE_SECRET_KEY;

function respond(res:any,status:number,body:unknown){return res.status(status).json(body);}
async function context(req:any){
 const auth=String(req.headers.authorization||'');
 const token=auth.startsWith('Bearer ')?auth.slice(7):'';
 if(!token||!publicKey||!secretKey)return {error:'Admin API is not configured. Add the Supabase publishable key and server-only SUPABASE_SERVICE_ROLE_KEY in Vercel.',status:503 as const};
 const publicClient=createClient(url,publicKey,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authError}=await publicClient.auth.getUser(token);
 if(authError||!user)return {error:'Your session is invalid. Sign in again.',status:401 as const};
 const admin=createClient(url,secretKey,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:caller,error:profileError}=await admin.from('profiles').select('id,role,is_suspended').eq('id',user.id).maybeSingle();
 if(profileError)return {error:profileError.message,status:500 as const};
 if(!caller||!['owner','super_admin'].includes(caller.role)||caller.is_suspended)return {error:'Owner or super admin access is required.',status:403 as const};
 return {admin,caller,user};
}
function canManageTarget(actor:Role,target:Role){
 if(actor==='super_admin')return true;
 return actor==='owner'&&!['owner','super_admin'].includes(target);
}
export default async function handler(req:any,res:any){
 const ctx=await context(req);
 if('error' in ctx)return respond(res,ctx.status||500,{error:ctx.error});
 const {admin,caller,user}=ctx;
 if(req.method==='GET'){
  const perPage=200;
  const all:any[]=[];
  for(let page=1;page<=10;page++){
   const {data,error}=await admin.auth.admin.listUsers({page,perPage});
   if(error)return respond(res,500,{error:error.message});
   all.push(...data.users);
   if(data.users.length<perPage)break;
  }
  const ids=all.map(u=>u.id);
  const {data:profiles,error}=ids.length?await admin.from('profiles').select('id,display_name,phone,role,is_suspended').in('id',ids):{data:[],error:null};
  if(error)return respond(res,500,{error:error.message});
  const byId=new Map((profiles||[]).map((p:any)=>[p.id,p]));
  const users=all.map(u=>{const p=byId.get(u.id)||{};return {id:u.id,email:u.email||null,display_name:p.display_name||u.user_metadata?.full_name||'',phone:p.phone||u.phone||null,role:p.role||'customer',is_suspended:Boolean(p.is_suspended||u.banned_until&&new Date(u.banned_until)>new Date()),created_at:u.created_at||null,last_sign_in_at:u.last_sign_in_at||null,email_confirmed_at:u.email_confirmed_at||null};});
  return respond(res,200,{users,total:users.length});
 }
 if(req.method==='POST'){
  const body=req.body||{};
  const email=String(body.email||'').trim().toLowerCase(),password=String(body.password||''),displayName=String(body.display_name||'').trim();
  const role=String(body.role||'customer') as Role;
  if(!email.includes('@')||password.length<8||!allowedRoles.includes(role))return respond(res,400,{error:'Provide a valid email, a password of at least 8 characters and a valid role.'});
  if(!canManageTarget(caller.role,role))return respond(res,403,{error:'You cannot create an owner or super admin account.'});
  const {data,error}=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{full_name:displayName}});
  if(error)return respond(res,400,{error:error.message});
  const {error:profileError}=await admin.from('profiles').upsert({id:data.user.id,display_name:displayName||email.split('@')[0],role,is_suspended:false},{onConflict:'id'});
  if(profileError){await admin.auth.admin.deleteUser(data.user.id);return respond(res,500,{error:'User profile could not be created: '+profileError.message});}
  return respond(res,201,{id:data.user.id});
 }
 if(req.method==='PATCH'){
  const body=req.body||{},id=String(body.id||''),action=String(body.action||'');
  if(!id)return respond(res,400,{error:'User id is required.'});
  if(id===user.id)return respond(res,403,{error:'You cannot change your own account from this screen.'});
  const {data:target,error:targetError}=await admin.from('profiles').select('id,role,is_suspended').eq('id',id).maybeSingle();
  if(targetError)return respond(res,500,{error:targetError.message});
  if(!target)return respond(res,404,{error:'User profile not found.'});
  if(!canManageTarget(caller.role,target.role))return respond(res,403,{error:'This account is protected from your current role.'});
  if(action==='role'){
   const role=String(body.role||'') as Role;
   if(!allowedRoles.includes(role))return respond(res,400,{error:'Invalid role.'});
   if(!canManageTarget(caller.role,role))return respond(res,403,{error:'Only a super admin can assign owner or super admin roles.'});
   const {error}=await admin.from('profiles').update({role}).eq('id',id);
   if(error)return respond(res,500,{error:error.message});
   const {data:authUser}=await admin.auth.admin.getUserById(id);
   const {error:metaError}=await admin.auth.admin.updateUserById(id,{app_metadata:{...(authUser?.user?.app_metadata||{}),role}});
   if(metaError)return respond(res,500,{error:'Role saved to profile but auth metadata update failed: '+metaError.message});
   return respond(res,200,{ok:true});
  }
  if(action==='suspend'){
   const suspended=Boolean(body.suspended);
   const {error}=await admin.from('profiles').update({is_suspended:suspended}).eq('id',id);
   if(error)return respond(res,500,{error:error.message});
   const {error:banError}=await admin.auth.admin.updateUserById(id,{ban_duration:suspended?'876000h':'none'});
   if(banError){await admin.from('profiles').update({is_suspended:!suspended}).eq('id',id);return respond(res,500,{error:banError.message});}
   return respond(res,200,{ok:true});
  }
  if(action==='profile'){
   const display_name=String(body.display_name||'').trim().slice(0,120);
   const phone=String(body.phone||'').trim().slice(0,40)||null;
   const email=String(body.email||'').trim().toLowerCase();
   if(email&&!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email))return respond(res,400,{error:'Enter a valid email address.'});
   const {error:profileUpdateError}=await admin.from('profiles').update({display_name,phone}).eq('id',id);
   if(profileUpdateError)return respond(res,500,{error:profileUpdateError.message});
   if(email){
    const {error:emailError}=await admin.auth.admin.updateUserById(id,{email,email_confirm:true});
    if(emailError)return respond(res,400,{error:'Profile details saved, but email update failed: '+emailError.message});
   }
   return respond(res,200,{ok:true});
  }
  if(action==='password'){
   const password=String(body.password||'');
   if(password.length<8)return respond(res,400,{error:'Password must contain at least 8 characters.'});
   const {error}=await admin.auth.admin.updateUserById(id,{password});
   if(error)return respond(res,400,{error:error.message});
   return respond(res,200,{ok:true});
  }
  return respond(res,400,{error:'Unknown user-management action.'});
 }
 if(req.method==='DELETE'){
  const id=String(req.body?.id||'');
  if(!id)return respond(res,400,{error:'User id is required.'});
  if(id===user.id)return respond(res,403,{error:'You cannot delete your own account.'});
  const {data:target,error:targetError}=await admin.from('profiles').select('id,role').eq('id',id).maybeSingle();
  if(targetError)return respond(res,500,{error:targetError.message});
  if(!target)return respond(res,404,{error:'User profile not found.'});
  if(!canManageTarget(caller.role,target.role))return respond(res,403,{error:'This account is protected from your current role.'});
  const {error}=await admin.auth.admin.deleteUser(id);
  if(error)return respond(res,400,{error:error.message});
  return respond(res,200,{ok:true});
 }
 res.setHeader('Allow','GET, POST, PATCH, DELETE');
 return respond(res,405,{error:'Method not allowed.'});
}
