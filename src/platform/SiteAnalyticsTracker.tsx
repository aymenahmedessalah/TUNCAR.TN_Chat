import { useEffect } from 'react';
import { supabase } from '../lib/supabase';

function stableId(key:string){
  try{const current=window.localStorage.getItem(key);if(current)return current;const next=window.crypto?.randomUUID?.()||'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&0x3|0x8)).toString(16);});window.localStorage.setItem(key,next);return next;}
  catch{return window.crypto?.randomUUID?.()||'anonymous-'+Math.random().toString(36).slice(2);}
}
function sourceFrom(referrer:string,utm:string|null){
  if(utm)return utm.slice(0,120);if(!referrer)return 'direct';
  try{const host=new URL(referrer).hostname.replace(/^www\./,'');if(/google|bing|yahoo|duckduckgo/.test(host))return 'search';if(/facebook|instagram|tiktok|linkedin|youtube|x\.com|twitter/.test(host))return 'social';return host.slice(0,120);}catch{return 'referral';}
}
export default function SiteAnalyticsTracker(){
  useEffect(()=>{
    const client=supabase;if(!client)return;
    const visitorId=stableId('tuncar.analytics.visitor');
    let sessionId:string;
    try{sessionId=sessionStorage.getItem('tuncar.analytics.session')||window.crypto.randomUUID();sessionStorage.setItem('tuncar.analytics.session',sessionId);}catch{sessionId=window.crypto?.randomUUID?.()||visitorId;}
    const referrer=document.referrer||'';let referrerHost:string|null=null;
    try{referrerHost=referrer?new URL(referrer).hostname.replace(/^www\./,''):null;}catch{/* invalid referrer */}
    const params=new URLSearchParams(window.location.search),ua=navigator.userAgent;
    const device=/ipad|tablet/i.test(ua)?'tablet':/mobile|android|iphone/i.test(ua)?'mobile':'desktop';
    const source=sourceFrom(referrer,params.get('utm_source'));
    const record=(page:string)=>{
      const safePage=page.startsWith('/')?page:'/'+page;
      void client.from('site_analytics_events').insert({event_name:'page_view',page_path:safePage.slice(0,240),visitor_id:visitorId,session_id:sessionId,source,referrer_host:referrerHost,utm_source:params.get('utm_source'),utm_medium:params.get('utm_medium'),utm_campaign:params.get('utm_campaign'),device_type:device});
    };
    let lastPage='';
    const navigate=(page:string)=>{if(!page||page===lastPage)return;lastPage=page;record(page);};
    navigate('/home');
    const onNavigate=(event:Event)=>navigate(String((event as CustomEvent).detail||''));
    window.addEventListener('tuncar:navigate',onNavigate);
    const channel=client.channel('tuncar-live-presence',{config:{presence:{key:sessionId}}});
    channel.on('presence',{event:'sync'},()=>window.dispatchEvent(new CustomEvent('tuncar:presence',{detail:Object.keys(channel.presenceState()).length})));
    channel.subscribe(async status=>{if(status==='SUBSCRIBED'){await channel.track({visitor_id:visitorId,device_type:device,online_at:new Date().toISOString()});window.dispatchEvent(new CustomEvent('tuncar:presence',{detail:Object.keys(channel.presenceState()).length}));}});
    const heartbeat=window.setInterval(()=>{if(document.visibilityState==='visible')void channel.track({visitor_id:visitorId,device_type:device,online_at:new Date().toISOString()});},25000);
    return()=>{window.removeEventListener('tuncar:navigate',onNavigate);window.clearInterval(heartbeat);void client.removeChannel(channel);};
  },[]);
  return null;
}
