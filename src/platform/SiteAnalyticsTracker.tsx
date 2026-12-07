import { useEffect } from 'react';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { supabase } from '../lib/supabase';

function stableId(key:string){
  try{
    const current=window.localStorage.getItem(key);
    if(current)return current;
    const next=window.crypto?.randomUUID?.()||'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&0x3|0x8)).toString(16);});
    window.localStorage.setItem(key,next);return next;
  }catch{return window.crypto?.randomUUID?.()||'anonymous-'+Math.random().toString(36).slice(2);}
}
function sourceFrom(referrer:string,utm:string|null){
  if(utm)return utm.slice(0,120);
  if(!referrer)return 'direct';
  try{
    const host=new URL(referrer).hostname.replace(/^www\./,'');
    if(/google|bing|yahoo|duckduckgo/.test(host))return 'search';
    if(/facebook|instagram|tiktok|linkedin|youtube|x\.com|twitter/.test(host))return 'social';
    return host.slice(0,120);
  }catch{return 'referral';}
}
export default function SiteAnalyticsTracker(){
  const {profile}=useSupabaseAuth();
  useEffect(()=>{
    if(!supabase)return;
    const visitorId=stableId('tuncar.analytics.visitor');
    let sessionId:string;
    try{sessionId=sessionStorage.getItem('tuncar.analytics.session')||window.crypto.randomUUID();sessionStorage.setItem('tuncar.analytics.session',sessionId);}
    catch{sessionId=window.crypto?.randomUUID?.()||visitorId;}
    const referrer=document.referrer||'';
    let referrerHost:string|null=null;
    try{referrerHost=referrer?new URL(referrer).hostname.replace(/^www\./,''):null;}catch{/* invalid referrer */}
    const params=new URLSearchParams(window.location.search);
    const ua=navigator.userAgent;
    const device= /ipad|tablet/i.test(ua)?'tablet':/mobile|android|iphone/i.test(ua)?'mobile':'desktop';
    const isOwner=profile?.role==='owner'||profile?.role==='super_admin';
    if(!isOwner){
      void supabase.from('site_analytics_events').insert({
        event_name:'page_view',page_path:window.location.pathname||'/',
        visitor_id:visitorId,session_id:sessionId,source:sourceFrom(referrer,params.get('utm_source')),
        referrer_host:referrerHost,utm_source:params.get('utm_source'),utm_medium:params.get('utm_medium'),
        utm_campaign:params.get('utm_campaign'),device_type:device
      });
    }
    const channel=supabase.channel('tuncar-live-presence',{config:{presence:{key:sessionId}}});
    channel.subscribe(async status=>{if(status==='SUBSCRIBED')await channel.track({visitor_id:visitorId,device_type:device,online_at:new Date().toISOString()});});
    const heartbeat=window.setInterval(()=>{if(document.visibilityState==='visible')void channel.track({visitor_id:visitorId,device_type:device,online_at:new Date().toISOString()});},25000);
    return()=>{window.clearInterval(heartbeat);void supabase?.removeChannel(channel);};
  },[profile?.role]);
  return null;
}
