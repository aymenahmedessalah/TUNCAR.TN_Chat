import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Activity, Camera, CameraOff, LoaderCircle, MessageCircle, Mic, MicOff, MonitorUp, PhoneOff, Plus, RefreshCw, Send, Shield, Video, X } from 'lucide-react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { useLanguage } from '../context/LanguageContext';

type Room = { id:string; title:string; created_by:string|null; created_at:string; ended_at:string|null };
type Participant = { user_id:string; display_name:string; joined_at:string };
type ChatMessage = { id:string; meeting_id:string; sender_id:string; sender_name:string; body:string; created_at:string };
type Signal = { from:string; to:string; type:'offer'|'answer'|'ice'; description?:RTCSessionDescriptionInit; candidate?:RTCIceCandidateInit };

const adminRoles = ['catalog_admin','orders_admin','super_admin','owner'];
const rtcConfig: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

export default function AdminMeetings() {
  const { user, profile } = useSupabaseAuth();
  const { lang } = useLanguage();
  const allowed = Boolean(user && profile && !profile.is_suspended && adminRoles.includes(profile.role));
  const ar = lang === 'ar';
  const fr = lang === 'fr';
  const t = (en:string, french:string, arabic:string) => ar ? arabic : fr ? french : en;

  const [open,setOpen] = useState(false);
  const [rooms,setRooms] = useState<Room[]>([]);
  const [room,setRoom] = useState<Room|null>(null);
  const [title,setTitle] = useState('');
  const [participants,setParticipants] = useState<Participant[]>([]);
  const [messages,setMessages] = useState<ChatMessage[]>([]);
  const [chatText,setChatText] = useState('');
  const [remoteStreams,setRemoteStreams] = useState<Record<string,MediaStream>>({});
  const [localStream,setLocalStream] = useState<MediaStream|null>(null);
  const [onlineIds,setOnlineIds] = useState<string[]>([]);
  const [muted,setMuted] = useState(false);
  const [cameraOff,setCameraOff] = useState(false);
  const [sharing,setSharing] = useState(false);
  const [loading,setLoading] = useState(false);
  const [callStatus,setCallStatus] = useState('');
  const [error,setError] = useState('');

  const channelRef = useRef<RealtimeChannel|null>(null);
  const localStreamRef = useRef<MediaStream|null>(null);
  const peersRef = useRef<Map<string,RTCPeerConnection>>(new Map());
  const pendingIceRef = useRef<Map<string,RTCIceCandidateInit[]>>(new Map());
  const roomRef = useRef<Room|null>(null);
  const localVideoRef = useRef<HTMLVideoElement|null>(null);
  const screenTrackRef = useRef<MediaStreamTrack|null>(null);

  const loadRooms = useCallback(async () => {
    if (!supabase || !allowed) return;
    const { data, error:loadError } = await supabase.from('admin_meeting_rooms')
      .select('id,title,created_by,created_at,ended_at')
      .is('ended_at',null).order('created_at',{ascending:false}).limit(50);
    if (loadError) { setError(loadError.message); return; }
    setRooms((data || []) as Room[]);
    setError('');
  },[allowed]);

  useEffect(() => { if (open && allowed && !room) void loadRooms(); },[open,allowed,room,loadRooms]);
  useEffect(() => { if (localVideoRef.current && localStream) localVideoRef.current.srcObject = localStream; },[localStream,room]);

  const sendSignal = useCallback(async (signal:Signal) => {
    const channel = channelRef.current;
    if (!channel) return;
    await channel.send({type:'broadcast',event:'signal',payload:signal});
  },[]);

  const makePeer = useCallback((peerId:string) => {
    const existing = peersRef.current.get(peerId);
    if (existing) return existing;
    const pc = new RTCPeerConnection(rtcConfig);
    const stream = localStreamRef.current;
    stream?.getTracks().forEach(track => pc.addTrack(track,stream));
    pc.onicecandidate = event => {
      if (event.candidate && user?.id) {
        void sendSignal({from:user.id,to:peerId,type:'ice',candidate:event.candidate.toJSON()});
      }
    };
    pc.ontrack = event => {
      const incoming = event.streams[0] || new MediaStream([event.track]);
      setRemoteStreams(previous => ({...previous,[peerId]:incoming}));
    };
    pc.onconnectionstatechange = () => {
      if (['failed','closed','disconnected'].includes(pc.connectionState)) {
        setRemoteStreams(previous => { const next={...previous}; delete next[peerId]; return next; });
      }
    };
    peersRef.current.set(peerId,pc);
    return pc;
  },[sendSignal,user?.id]);

  const flushIce = useCallback(async (peerId:string,pc:RTCPeerConnection) => {
    const queued = pendingIceRef.current.get(peerId) || [];
    pendingIceRef.current.delete(peerId);
    for (const candidate of queued) {
      try { await pc.addIceCandidate(new RTCIceCandidate(candidate)); } catch { /* stale ICE candidate */ }
    }
  },[]);

  const handleSignal = useCallback(async (signal:Signal) => {
    if (!user?.id || signal.to !== user.id || signal.from === user.id) return;
    const pc = makePeer(signal.from);
    try {
      if (signal.type === 'offer' && signal.description) {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.description));
        await flushIce(signal.from,pc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await sendSignal({from:user.id,to:signal.from,type:'answer',description:pc.localDescription?.toJSON()});
      } else if (signal.type === 'answer' && signal.description) {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.description));
        await flushIce(signal.from,pc);
      } else if (signal.type === 'ice' && signal.candidate) {
        if (pc.remoteDescription) await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
        else pendingIceRef.current.set(signal.from,[...(pendingIceRef.current.get(signal.from)||[]),signal.candidate]);
      }
    } catch (signalError) {
      console.warn('Meeting signaling error:',signalError);
    }
  },[flushIce,makePeer,sendSignal,user?.id]);

  const negotiateWith = useCallback(async (peerId:string) => {
    if (!user?.id || user.id.localeCompare(peerId) >= 0) return;
    const pc = makePeer(peerId);
    if (pc.signalingState !== 'stable') return;
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await sendSignal({from:user.id,to:peerId,type:'offer',description:pc.localDescription?.toJSON()});
    } catch (offerError) { console.warn('Could not create meeting offer:',offerError); }
  },[makePeer,sendSignal,user?.id]);

  const stopCallMedia = useCallback(() => {
    peersRef.current.forEach(pc => pc.close());
    peersRef.current.clear();
    pendingIceRef.current.clear();
    localStreamRef.current?.getTracks().forEach(track => track.stop());
    localStreamRef.current = null;
    screenTrackRef.current?.stop();
    screenTrackRef.current = null;
    setLocalStream(null);
    setRemoteStreams({});
    setOnlineIds([]);
    setMuted(false);
    setCameraOff(false);
    setSharing(false);
  },[]);

  const leaveRoom = useCallback(async () => {
    const activeRoom = roomRef.current;
    if (activeRoom && supabase && user) {
      await supabase.from('admin_meeting_participants')
        .update({left_at:new Date().toISOString()})
        .eq('meeting_id',activeRoom.id).eq('user_id',user.id);
    }
    if (channelRef.current && supabase) {
      try { await channelRef.current.untrack(); } catch { /* channel may already be closed */ }
      await supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
    stopCallMedia();
    roomRef.current = null;
    setRoom(null);
    setParticipants([]);
    setMessages([]);
    setCallStatus('');
    void loadRooms();
  },[loadRooms,stopCallMedia,user]);

  const enterRoom = useCallback(async (selected:Room) => {
    if (!supabase || !user || !profile) return;
    setLoading(true); setError('');
    const name = profile.display_name || user.email || 'Admin';
    const {error:joinError} = await supabase.from('admin_meeting_participants').upsert({
      meeting_id:selected.id,user_id:user.id,display_name:name,joined_at:new Date().toISOString(),left_at:null
    },{onConflict:'meeting_id,user_id'});
    if (joinError) { setLoading(false); setError(joinError.message); return; }

    const [peopleResult,chatResult] = await Promise.all([
      supabase.from('admin_meeting_participants').select('user_id,display_name,joined_at').eq('meeting_id',selected.id).is('left_at',null).order('joined_at'),
      supabase.from('admin_meeting_messages').select('*').eq('meeting_id',selected.id).order('created_at').limit(150)
    ]);
    if (peopleResult.error || chatResult.error) {
      setLoading(false); setError(peopleResult.error?.message || chatResult.error?.message || 'Could not load the room.');
      return;
    }
    setParticipants((peopleResult.data || []) as Participant[]);
    setMessages((chatResult.data || []) as ChatMessage[]);
    setRoom(selected); roomRef.current=selected;

    try {
      await supabase.realtime.setAuth();
      const channel = supabase.channel('admin-meeting:'+selected.id,{
        config:{private:true,presence:{key:user.id},broadcast:{ack:true}}
      });
      channel.on('broadcast',{event:'signal'},({payload}) => { void handleSignal(payload as Signal); });
      channel.on('broadcast',{event:'room-ended'},() => { setCallStatus(t('Meeting ended by an administrator','Réunion terminée par un administrateur','أنهى أحد المشرفين الاجتماع')); void leaveRoom(); });
      channel.on('broadcast',{event:'chat'},({payload}) => {
        const incoming=payload as ChatMessage;
        setMessages(previous => previous.some(item=>item.id===incoming.id)?previous:[...previous,incoming]);
      });
      channel.on('presence',{event:'sync'},() => {
        const ids=Object.keys(channel.presenceState());
        setOnlineIds(ids);
        void supabase?.from('admin_meeting_participants').select('user_id,display_name,joined_at').eq('meeting_id',selected.id).is('left_at',null).order('joined_at').then(({data})=>{if(data)setParticipants(data as Participant[]);});
        ids.filter(id=>id!==user.id).forEach(id=>{ void negotiateWith(id); });
      });
      channelRef.current=channel;
      await new Promise<void>((resolve,reject) => {
        channel.subscribe(status => {
          if (status==='SUBSCRIBED') resolve();
          if (status==='CHANNEL_ERROR' || status==='TIMED_OUT' || status==='CLOSED') reject(new Error('Could not connect to the private meeting channel.'));
        });
      });
      await channel.track({user_id:user.id,display_name:name,online_at:new Date().toISOString()});
      setCallStatus(t('Connected to room','Connecté à la salle','متصل بالغرفة'));

      try {
        const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:true});
        localStreamRef.current=stream; setLocalStream(stream);
        peersRef.current.forEach(pc=>stream.getTracks().forEach(track=>{if(!pc.getSenders().some(sender=>sender.track?.id===track.id))pc.addTrack(track,stream);}));
        await Promise.all(Array.from(peersRef.current.keys()).map(id=>negotiateWith(id)));
      } catch {
        try {
          const audioOnly=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
          localStreamRef.current=audioOnly; setLocalStream(audioOnly);
          peersRef.current.forEach(pc=>audioOnly.getTracks().forEach(track=>{if(!pc.getSenders().some(sender=>sender.track?.id===track.id))pc.addTrack(track,audioOnly);}));
          await Promise.all(Array.from(peersRef.current.keys()).map(id=>negotiateWith(id)));
          setError(t('Camera unavailable; joined with microphone only.','Caméra indisponible ; connexion audio uniquement.','الكاميرا غير متاحة؛ تم الدخول بالصوت فقط.'));
        } catch {
          setError(t('You joined the room, but microphone/camera permission was not granted.','Vous avez rejoint la salle sans autorisation micro/caméra.','دخلت الغرفة لكن لم تسمح باستعمال الميكروفون والكاميرا.'));
        }
      }
    } catch (joinChannelError) {
      setError(joinChannelError instanceof Error?joinChannelError.message:'Meeting connection failed.');
      await leaveRoom();
    }
    setLoading(false);
  },[handleSignal,leaveRoom,negotiateWith,profile,user,t]);

  const createRoom = async (event:FormEvent) => {
    event.preventDefault();
    if (!supabase || !user || !title.trim()) return;
    setLoading(true); setError('');
    const {data,error:createError}=await supabase.from('admin_meeting_rooms')
      .insert({title:title.trim(),created_by:user.id})
      .select('id,title,created_by,created_at,ended_at').single();
    if (createError || !data) { setLoading(false); setError(createError?.message || 'Could not create room.'); return; }
    setTitle('');
    await enterRoom(data as Room);
  };

  const sendChat = async (event:FormEvent) => {
    event.preventDefault();
    if (!supabase || !user || !room || !chatText.trim() || !channelRef.current) return;
    const body=chatText.trim(); setChatText('');
    const {data,error:sendError}=await supabase.from('admin_meeting_messages')
      .insert({meeting_id:room.id,sender_id:user.id,sender_name:profile?.display_name||user.email||'Admin',body})
      .select('*').single();
    if (sendError || !data) { setError(sendError?.message || 'Message could not be sent.'); setChatText(body); return; }
    const saved=data as ChatMessage;
    setMessages(previous=>previous.some(item=>item.id===saved.id)?previous:[...previous,saved]);
    await channelRef.current.send({type:'broadcast',event:'chat',payload:saved});
  };

  const toggleMic = () => {
    const next=!muted;
    localStreamRef.current?.getAudioTracks().forEach(track=>{track.enabled=!next;});
    setMuted(next);
  };
  const toggleCamera = () => {
    const next=!cameraOff;
    localStreamRef.current?.getVideoTracks().forEach(track=>{track.enabled=!next;});
    setCameraOff(next);
  };
  const toggleScreenShare = async () => {
    if (!localStreamRef.current) return;
    if (sharing) {
      const cameraTrack=localStreamRef.current.getVideoTracks()[0];
      if (cameraTrack) peersRef.current.forEach(pc=>pc.getSenders().find(sender=>sender.track?.kind==='video')?.replaceTrack(cameraTrack));
      screenTrackRef.current?.stop(); screenTrackRef.current=null; setSharing(false); return;
    }
    try {
      const screen=await navigator.mediaDevices.getDisplayMedia({video:true});
      const track=screen.getVideoTracks()[0];
      if (!track) return;
      screenTrackRef.current=track;
      await Promise.all(Array.from(peersRef.current.values()).map(pc=>pc.getSenders().find(sender=>sender.track?.kind==='video')?.replaceTrack(track)));
      track.onended=()=>{const cameraTrack=localStreamRef.current?.getVideoTracks()[0];if(cameraTrack)peersRef.current.forEach(pc=>pc.getSenders().find(sender=>sender.track?.kind==='video')?.replaceTrack(cameraTrack));screenTrackRef.current=null;setSharing(false);};
      setSharing(true);
    } catch { setError(t('Screen sharing was cancelled or is unavailable.','Partage d’écran annulé ou indisponible.','تم إلغاء مشاركة الشاشة أو أنها غير متاحة.')); }
  };

  const endRoom = async () => {
    if (!supabase || !room) return;
    await channelRef.current?.send({type:'broadcast',event:'room-ended',payload:{endedBy:user?.id}});
    const {error:endError}=await supabase.from('admin_meeting_rooms').update({ended_at:new Date().toISOString()}).eq('id',room.id);
    if (endError) { setError(endError.message); return; }
    await leaveRoom();
  };

  useEffect(() => () => {
    if (channelRef.current && supabase) void supabase.removeChannel(channelRef.current);
    stopCallMedia();
  },[stopCallMedia]);

  if (!allowed) return null;
  const canEnd = Boolean(room && (room.created_by===user?.id || profile?.role==='super_admin' || profile?.role==='owner'));

  return <>
    <button className="admin-meetings-launcher" onClick={()=>setOpen(true)} title={t('Admin meeting room','Salle de réunion admin','غرفة اجتماعات الإدارة')}>
      <Video size={18}/><span>{t('Meetings','Réunions','الاجتماعات')}</span>
    </button>
    {open && <div className="admin-meetings-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget&&!room)setOpen(false);}}>
      <section className="admin-meetings-modal" role="dialog" aria-modal="true" aria-label={t('Admin meetings','Réunions administratives','اجتماعات الإدارة')}>
        <header className="admin-meetings-header">
          <div><span className="admin-meetings-kicker">TUNCAR · INTERNAL COMMUNICATION</span><h2>{room?room.title:t('Admin meeting rooms','Salles de réunion admin','غرف اجتماعات الإدارة')}</h2><p>{room?t('Private room for authorized administrators','Salle privée réservée aux administrateurs autorisés','غرفة خاصة للمسؤولين المصرح لهم'):t('Audio, video, screen sharing and team chat','Audio, vidéo, partage d’écran et chat équipe','صوت وصورة ومشاركة الشاشة ومحادثة الفريق')}</p></div>
          <button className="admin-meetings-icon-btn" onClick={()=>{if(room)void leaveRoom();else setOpen(false);}} aria-label="Close"><X size={19}/></button>
        </header>
        {error&&<div className="admin-meetings-error" role="alert">{error}</div>}
        {!room ? <div className="admin-meetings-lobby">
          <form className="admin-meetings-create" onSubmit={createRoom}><input value={title} onChange={event=>setTitle(event.target.value)} maxLength={120} minLength={2} required placeholder={t('Meeting subject…','Sujet de la réunion…','موضوع الاجتماع…')}/><button className="admin-meetings-primary" disabled={loading}><Plus size={16}/>{t('Create room','Créer une salle','إنشاء غرفة')}</button></form>
          <div className="admin-meetings-list-head"><h3>{t('Open rooms','Salles ouvertes','الغرف المفتوحة')}</h3><button className="admin-meetings-icon-btn" onClick={()=>void loadRooms()}><RefreshCw size={15}/></button></div>
          {loading?<div className="admin-meetings-empty"><LoaderCircle className="spin" size={22}/>{t('Connecting…','Connexion…','جاري الاتصال…')}</div>:rooms.length?rooms.map(item=><article className="admin-meeting-room-card" key={item.id}><div className="admin-meeting-room-icon"><Video size={19}/></div><div className="admin-meeting-room-info"><b>{item.title}</b><small>{new Date(item.created_at).toLocaleString(ar?'ar-TN':fr?'fr-TN':'en-GB')}</small></div><button className="admin-meetings-primary" onClick={()=>void enterRoom(item)}>{t('Join','Rejoindre','انضمام')} <Activity size={14}/></button></article>):<div className="admin-meetings-empty">{t('No open rooms. Create one to start a meeting.','Aucune salle ouverte. Créez-en une pour commencer.','لا توجد غرف مفتوحة. أنشئ غرفة لبدء اجتماع.')}</div>}
          <p className="admin-meetings-footnote"><Shield size={13}/>{t('Only signed-in Admins and Superadmins can enter. Calls are not recorded.','Seuls les Admins et Superadmins connectés peuvent entrer. Les appels ne sont pas enregistrés.','الدخول للمسؤولين وSuperadmins المسجلين فقط. لا يتم تسجيل المكالمات.')}</p>
        </div> : <div className="admin-meetings-call">
          <div className="admin-meetings-stage">
            <div className="admin-meetings-stage-top"><span className="admin-meetings-live-dot"/>{callStatus||t('Joining…','Connexion…','جاري الانضمام…')} · {onlineIds.length||1} {t('online','en ligne','متصل')}</div>
            <div className="admin-meetings-video-grid">
              <article className="admin-meetings-video-tile local"><video ref={localVideoRef} autoPlay playsInline muted/><div className="admin-meetings-video-label">{profile?.display_name||t('You','Vous','أنت')} {muted?'· '+t('Muted','Micro coupé','الميكروفون مغلق'):''}</div>{!localStream&&<div className="admin-meetings-video-placeholder"><CameraOff size={25}/><span>{t('Camera and microphone off','Caméra et micro désactivés','الكاميرا والميكروفون مغلقان')}</span></div>}</article>
              {Object.entries(remoteStreams).map(([id,stream])=><article className="admin-meetings-video-tile" key={id}><video autoPlay playsInline ref={element=>{if(element&&element.srcObject!==stream)element.srcObject=stream;}}/><div className="admin-meetings-video-label">{participants.find(person=>person.user_id===id)?.display_name||id.slice(0,8)}</div></article>)}
              {onlineIds.filter(id=>id!==user?.id&&!remoteStreams[id]).map(id=><article className="admin-meetings-video-tile waiting" key={id}><div className="admin-meetings-avatar">{(participants.find(person=>person.user_id===id)?.display_name||'A').slice(0,1).toUpperCase()}</div><span>{participants.find(person=>person.user_id===id)?.display_name||t('Connecting…','Connexion…','جاري الاتصال…')}</span></article>)}
            </div>
            <div className="admin-meetings-controls">
              <button className={muted?'off':''} onClick={toggleMic} title={t('Microphone','Micro','الميكروفون')}>{muted?<MicOff size={18}/>:<Mic size={18}/>}</button>
              <button className={cameraOff?'off':''} onClick={toggleCamera} title={t('Camera','Caméra','الكاميرا')}>{cameraOff?<CameraOff size={18}/>:<Camera size={18}/>}</button>
              <button className={sharing?'active':''} onClick={()=>void toggleScreenShare()} title={t('Share screen','Partager écran','مشاركة الشاشة')}><MonitorUp size={18}/></button>
              <button className="leave" onClick={()=>void leaveRoom()} title={t('Leave meeting','Quitter','مغادرة الاجتماع')}><PhoneOff size={18}/></button>
              {canEnd&&<button className="end" onClick={()=>void endRoom()} title={t('End room for everyone','Terminer pour tous','إنهاء الاجتماع للجميع')}><X size={18}/></button>}
            </div>
          </div>
          <aside className="admin-meetings-chat">
            <div className="admin-meetings-chat-title"><h3><MessageCircle size={16}/>{t('Meeting chat','Discussion','محادثة الاجتماع')}</h3><span>{messages.length}</span></div>
            <div className="admin-meetings-messages">{messages.map(message=><article className={'admin-meeting-message '+(message.sender_id===user?.id?'mine':'')} key={message.id}><b>{message.sender_name}</b><p>{message.body}</p><small>{new Date(message.created_at).toLocaleTimeString(ar?'ar-TN':fr?'fr-TN':'en-GB',{hour:'2-digit',minute:'2-digit'})}</small></article>)}{!messages.length&&<p className="admin-meetings-empty">{t('No messages yet.','Aucun message.','لا توجد رسائل بعد.')}</p>}</div>
            <form className="admin-meetings-chat-form" onSubmit={sendChat}><input value={chatText} onChange={event=>setChatText(event.target.value)} maxLength={2000} placeholder={t('Write a message…','Écrire un message…','اكتب رسالة…')}/><button disabled={!chatText.trim()} aria-label="Send"><Send size={17}/></button></form>
            <div className="admin-meetings-participants"><b>{t('Participants','Participants','المشاركون')} ({participants.length})</b>{participants.map(person=><div key={person.user_id}><span className="admin-meetings-avatar small">{person.display_name.slice(0,1).toUpperCase()}</span><span>{person.display_name}</span><i className={onlineIds.includes(person.user_id)?'online':''}/></div>)}</div>
          </aside>
        </div>}
      </section>
    </div>}
  </>;
}
