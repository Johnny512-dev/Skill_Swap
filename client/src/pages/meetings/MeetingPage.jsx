import MeetingWhiteboard from '../../components/MeetingWhiteboard';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Video, VideoOff, Mic, MicOff, Monitor, PhoneOff, Send, ArrowLeft } from 'lucide-react';
import api from '../../services/api';
import { getErrorMessage, formatBookingDate, formatTime12h } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';

export default function MeetingPage() {
  const { id }=useParams();
  const {user}=useAuth();
  return <Meeting key={`${user.userId}:${id}`} id={id}/>;
}
function Meeting({id}) {
  const {user}=useAuth();
  const [info,setInfo]=useState(null), [error,setError]=useState(''), [loading,setLoading]=useState(true);
  const [joined,setJoined]=useState(false), [busy,setBusy]=useState(false), [status,setStatus]=useState('Not connected');
  const [mic,setMic]=useState(true), [camera,setCamera]=useState(true), [sharing,setSharing]=useState(false);
  const [chat,setChat]=useState([]), [draft,setDraft]=useState(''), [peerReady,setPeerReady]=useState(false), [sending,setSending]=useState(false), [screenBusy,setScreenBusy]=useState(false);
  const key=`skillswap:session-note:${user.userId}:${id}`;
  const [notes,setNotes]=useState(()=>{try{return localStorage.getItem(key)||'';}catch{return '';}});
  const [noteStatus,setNoteStatus]=useState('');
  const [strokes,setStrokes]=useState([]);
  function applyBoard(payload,own){setStrokes(prev=>{if(payload.action==='clear')return prev.filter(s=>s.own!==own);const next=[...prev];if(next.filter(s=>s.own===own).length>=150)next.splice(next.findIndex(s=>s.own===own),1);return [...next,{...payload,own}];});}
  async function sendBoard(payload){const r=runtime.current;if(!r||!peerReady)throw Error('Peer unavailable');const epoch=r.epoch;await signal(r,'board',payload);if(!current(r)||r.epoch!==epoch)throw Error('Meeting changed');applyBoard(payload,true);}
  const localVideo=useRef(null), remoteVideo=useRef(null), runtime=useRef(null), alive=useRef(false), refreshRef=useRef(0);
  const endpoint=`/meetings/${id}`;
  const post=(action,body)=>api.post(`${endpoint}/${action}`,body).then(r=>r.data);
  const refresh=async()=>{const seq=++refreshRef.current;setLoading(true);setError('');try{const {data}=await api.get(endpoint);if(alive.current&&seq===refreshRef.current)setInfo(data);}catch(e){if(alive.current&&seq===refreshRef.current){setInfo(null);setError(getErrorMessage(e));}}finally{if(alive.current&&seq===refreshRef.current)setLoading(false);}};
  function stop(r=runtime.current, notify=true) {
    if(!r)return; r.stopped=true; clearTimeout(r.timer);clearTimeout(r.expiryTimer);clearTimeout(r.reconnectTimer); if(r.pc){r.pc.onicecandidate=null;r.pc.close();} r.stream?.getTracks().forEach(t=>t.stop()); r.screen?.getTracks().forEach(t=>t.stop());
    if(notify&&r.registered)post('leave',{token:r.token}).catch(()=>{});
    if(runtime.current===r){runtime.current=null;if(localVideo.current)localVideo.current.srcObject=null;if(remoteVideo.current)remoteVideo.current.srcObject=null;if(alive.current){setStrokes([]);setJoined(false);setBusy(false);setSharing(false);setPeerReady(false);setSending(false);setScreenBusy(false);setStatus('Not connected');}}
  }
  useEffect(()=>{alive.current=true;refresh();return()=>{alive.current=false;refreshRef.current++;stop();};},[]);
  useEffect(()=>{if(joined||busy)return;const timer=setInterval(()=>{if(document.visibilityState==='visible')refresh();},30000);return()=>clearInterval(timer);},[joined,busy]);
  useEffect(()=>{try{localStorage.setItem(key,notes);setNoteStatus('Saved on this device');}catch{setNoteStatus('Unable to save locally');}},[key,notes]);
  function current(r){return runtime.current===r&&!r.stopped;}
  const signal=(r,type,payload)=>post('signal',{token:r.token,epoch:r.epoch,type,payload});
  const videoSender=pc=>pc?.getTransceivers().find(t=>t.receiver.track.kind==='video')?.sender;
  async function makePeer(r) {
    const pc=new RTCPeerConnection({iceServers:r.iceServers}); const epoch=r.epoch; r.pc=pc;r.pendingIce=[];const remoteStream=new MediaStream();
    for(const track of r.stream.getTracks())pc.addTrack(track,r.stream);
    if(info.initiator&&!r.stream.getVideoTracks().length)pc.addTransceiver('video',{direction:'sendrecv'});
    if(r.screen && info.initiator){const sender=videoSender(pc);if(sender)await sender.replaceTrack(r.screen.getVideoTracks()[0]);}
    pc.ontrack=e=>{if(current(r)&&r.pc===pc&&remoteVideo.current){if(!remoteStream.getTracks().some(t=>t.id===e.track.id))remoteStream.addTrack(e.track);remoteVideo.current.srcObject=remoteStream;}};
    pc.onicecandidate=e=>{if(e.candidate&&current(r)&&r.pc===pc)post('signal',{token:r.token,epoch,type:'ice',payload:e.candidate.toJSON()}).catch(e=>{if(current(r)&&r.pc===pc){setError('Network signaling failed. Reconnecting may be required.');}});};
    pc.onconnectionstatechange=()=>{if(!current(r)||r.pc!==pc)return;const s=pc.connectionState;setStatus(s==='connected'?'Connected':s==='failed'?'Connection failed — leave and rejoin':s==='disconnected'?'Peer connection interrupted':'Connecting…');clearTimeout(r.reconnectTimer);if(s==='connected')r.restarts=0;if(info.initiator&&['failed','disconnected'].includes(s)&&(r.restarts||0)<3){r.reconnectTimer=setTimeout(async()=>{if(!current(r)||r.pc!==pc||pc.connectionState==='connected')return;r.restarts=(r.restarts||0)+1;try{await post('restart',{token:r.token,epoch:r.epoch});}catch(e){if(current(r))setError(getErrorMessage(e));}},3000);}};
    if(info.initiator){await pc.setLocalDescription(await pc.createOffer());if(current(r)&&r.pc===pc)await signal(r,'offer',pc.localDescription.toJSON());}
  }
  async function receive(r,m){
    if(m.type==='board'){applyBoard(m.payload,false);return;}
    if(m.type==='chat'){setChat(prev=>[...prev,{id:`peer-${r.epoch}-${m.seq}`,text:m.payload.text,own:false}].slice(-300));return;}
    const pc=r.pc;if(!pc)return;
    if(m.type==='ice'){if(pc.remoteDescription)await pc.addIceCandidate(m.payload);else r.pendingIce.push(m.payload);return;}
    await pc.setRemoteDescription(m.payload);if(!current(r)||r.pc!==pc)return;
    for(const candidate of r.pendingIce)await pc.addIceCandidate(candidate);r.pendingIce=[];
    if(m.type==='offer'){const sender=videoSender(pc);const trans=pc.getTransceivers().find(t=>t.sender===sender);if(trans){trans.direction='sendrecv';if(r.screen)await sender.replaceTrack(r.screen.getVideoTracks()[0]);}await pc.setLocalDescription(await pc.createAnswer());if(current(r)&&r.pc===pc)await signal(r,'answer',pc.localDescription.toJSON());}
  }
  async function poll(r){
    if(!current(r))return;
    if(Date.now()>=r.expiresAt){setError('Meeting time has ended.');stop(r);return;}
    try{
      const data=await post('poll',{token:r.token,epoch:r.epoch,cursor:r.cursor});if(!current(r))return;
      if(r.epoch!==data.epoch){clearTimeout(r.reconnectTimer);if(r.pc){r.pc.onicecandidate=null;r.pc.close();r.pc=null;}if(remoteVideo.current)remoteVideo.current.srcObject=null;r.epoch=data.epoch;r.cursor=0;setStrokes([]);}
      setPeerReady(data.ready);
      if(data.ready&&!r.pc){setStatus('Connecting…');try{await makePeer(r);}catch(e){if(r.pc){r.pc.onicecandidate=null;r.pc.close();r.pc=null;}throw e;}}
      if(!data.ready){if(r.pc){r.pc.onicecandidate=null;r.pc.close();r.pc=null;}if(remoteVideo.current)remoteVideo.current.srcObject=null;setStatus('Waiting for your study partner…');}
      for(const m of data.messages){if(!current(r))return;await receive(r,m);if(!current(r))return;r.cursor=Math.max(r.cursor,m.seq);}
      r.failures=0;
    }catch(e){if(!current(r))return;const code=e.response?.status;if([401,403,404].includes(code)||e.response?.data?.message?.includes('connection expired')||!e.response&&e.name!=='AxiosError'||++r.failures>=4){setError(getErrorMessage(e));stop(r);return;}setStatus('Reconnecting…');}
    if(current(r))r.timer=setTimeout(()=>poll(r),1000);
  }
  async function join(audioOnly=false){
    if(runtime.current||busy)return;setBusy(true);setError('');
    if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection||!window.crypto?.randomUUID){setError('Calls require a supported browser on HTTPS or localhost.');setBusy(false);return;}
    const r={token:crypto.randomUUID(),cursor:0,epoch:null,failures:0,stopped:false,iceServers:[]};runtime.current=r;
    try{
      
      r.stream=await navigator.mediaDevices.getUserMedia({audio:true,video:!audioOnly});if(!current(r)){r.stream.getTracks().forEach(t=>t.stop());return;}
      const data=await post('join',{token:r.token});r.registered=true;if(!current(r)){post('leave',{token:r.token}).catch(()=>{});return;}
      r.epoch=data.epoch;r.iceServers=data.iceServers;r.expiresAt=data.expiresAt;r.expiryTimer=setTimeout(()=>{if(current(r)){setError('Meeting time has ended.');stop(r);}},Math.max(0,r.expiresAt-Date.now()));setMic(true);setCamera(!audioOnly);setChat([]);setJoined(true);setStatus('Waiting for your study partner…');setBusy(false);
      if(localVideo.current)localVideo.current.srcObject=r.stream;poll(r);
    }catch(e){if(current(r)){setError(e.name==='NotAllowedError'?'Camera or microphone permission denied. Check browser permissions and try again.':getErrorMessage(e));stop(r);}}
  }
  function toggle(kind){const r=runtime.current;const track=r?.stream?.getTracks().find(t=>t.kind===kind);if(!track)return;track.enabled=!track.enabled;(kind==='audio'?setMic:setCamera)(track.enabled);}
  async function screen(){const r=runtime.current;if(!r?.pc||r.screenPending)return;const sender=videoSender(r.pc);if(!sender){setError('Screen sharing requires joining with video enabled.');return;}const restore=async()=>{if(!current(r))return;const active=videoSender(r.pc);if(active)try{await active.replaceTrack(r.stream.getVideoTracks()[0]||null);}catch(e){setError(getErrorMessage(e));}r.screen?.getTracks().forEach(t=>t.stop());r.screen=null;setSharing(false);if(localVideo.current)localVideo.current.srcObject=r.stream;};r.screenPending=true;setScreenBusy(true);try{if(r.screen){await restore();return;}const stream=await navigator.mediaDevices.getDisplayMedia({video:true});if(!current(r)||!r.pc||videoSender(r.pc)!==sender){stream.getTracks().forEach(t=>t.stop());return;}r.screen=stream;await sender.replaceTrack(stream.getVideoTracks()[0]);if(!current(r)){stream.getTracks().forEach(t=>t.stop());return;}stream.getVideoTracks()[0].onended=()=>restore().catch(e=>setError(getErrorMessage(e)));setSharing(true);if(localVideo.current)localVideo.current.srcObject=stream;}catch(e){r.screen?.getTracks().forEach(t=>t.stop());r.screen=null;if(current(r)){setSharing(false);if(localVideo.current)localVideo.current.srcObject=r.stream;setError(getErrorMessage(e));}}finally{r.screenPending=false;if(current(r))setScreenBusy(false);}}
  async function sendChat(e){e.preventDefault();const r=runtime.current,text=draft.trim();if(!r||!text||!peerReady||r.sending)return;r.sending=true;setSending(true);try{await signal(r,'chat',{text});if(current(r)){setChat(prev=>[...prev,{id:crypto.randomUUID(),text,own:true}].slice(-300));setDraft(v=>v===draft?'':v);}}catch(e){if(current(r))setError(getErrorMessage(e));}finally{r.sending=false;if(current(r))setSending(false);}}
  function exportNotes(){const url=URL.createObjectURL(new Blob([notes],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`skillswap-notes-${id}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  const connected=status==='Connected';
  return <div className="space-y-5 meeting-page">
    <Link to="/dashboard/bookings" className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600"><ArrowLeft size={17}/> My bookings</Link>
    <section className="meeting-banner"><div><p className="meeting-kicker">SKILLSWAP · LIVE STUDY ROOM</p><h1>{info?.subject||'Meeting room'}</h1><p>{info?`With ${info.peer} · ${formatBookingDate(info.date)} · ${formatTime12h(info.start)} – ${formatTime12h(info.end)}`:'Your private peer learning space'}</p></div><span className="meeting-state" role="status">{status}</span></section>
    {error&&<div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{error}<button type="button" className="ml-3 underline" onClick={()=>setError('')}>Dismiss</button></div>}
    {loading&&!info?<p>Loading session…</p>:!info?<button className="btn-secondary" onClick={refresh}>Retry</button>:<div className="meeting-grid">
    <section className="card p-4 space-y-4"><div className="meeting-video-stage"><video ref={remoteVideo} autoPlay playsInline className="meeting-remote"/><div className="meeting-placeholder" style={{display:connected?'none':undefined}}><Video size={32}/><strong>{joined?status:'Ready to learn together?'}</strong><span>{joined?'Your partner’s video will appear here.':'Camera and microphone are only accessed when you join.'}</span></div><div className="meeting-self"><video ref={localVideo} autoPlay playsInline muted/><span>You</span></div></div>
    <div className="flex flex-wrap items-center justify-center gap-2">{joined?<><button className="btn-secondary" onClick={()=>toggle('audio')} aria-pressed={!mic}>{mic?<Mic size={18}/>:<MicOff size={18}/>} {mic?'Mute':'Unmute'}</button><button className="btn-secondary" disabled={!runtime.current?.stream?.getVideoTracks().length} onClick={()=>toggle('video')} aria-pressed={!camera}>{camera?<Video size={18}/>:<VideoOff size={18}/>} Camera</button><button className="btn-secondary" disabled={!connected||screenBusy||!navigator.mediaDevices?.getDisplayMedia} onClick={screen} aria-pressed={sharing}><Monitor size={18}/> {sharing?'Stop sharing':'Share screen'}</button><button className="meeting-end" onClick={()=>stop()}><PhoneOff size={18}/> Leave</button></>:<><button disabled={busy||loading||!info.open} className="btn-primary" onClick={()=>join()}><Video size={18}/> {busy?'Joining…':'Join video call'}</button><button disabled={busy||loading||!info.open} className="btn-secondary" onClick={()=>join(true)}><Mic size={18}/> Audio only</button><button className="btn-secondary" onClick={refresh} disabled={loading||busy}>Refresh room</button></>}</div>
    {!info.open&&!joined&&<p className="text-sm text-center text-slate-600">Accepted sessions open 15 minutes before the scheduled start and close 30 minutes after the end. Current booking: {info.status}.</p>}<p className="text-xs text-center text-slate-500">Calls are not recorded by SkillSwap. Browser permissions and network connectivity are required.</p></section>
    <aside className="space-y-4"><MeetingWhiteboard enabled={joined&&peerReady} strokes={strokes} onSend={sendBoard}/><section className="card p-4 space-y-3"><h2 className="font-bold">Session chat</h2><p className="text-xs text-slate-500">{peerReady?'Temporary messages, visible to your study partner.':'Chat becomes available when both participants join.'}</p><div className="meeting-chat" role="log" aria-live="polite">{chat.length?chat.map(m=><div key={m.id} className={`meeting-message ${m.own?'own':''}`}><small>{m.own?'You':info.peer}</small><p>{m.text}</p></div>):<p className="text-sm text-slate-500">No messages yet.</p>}</div><form className="flex gap-2" onSubmit={sendChat}><input className="input-field min-w-0" value={draft} onChange={e=>setDraft(e.target.value)} maxLength={1000} placeholder="Ask a question…" aria-label="Chat message" disabled={!joined}/><button className="btn-primary" disabled={!joined||!peerReady||sending||!draft.trim()} aria-label="Send message"><Send size={17}/></button></form></section>
    <section className="card p-4 space-y-2"><h2 className="font-bold">Private study notes</h2><p className="text-xs text-slate-500">Write key concepts and next steps. Not shared with your partner.</p><textarea className="input-field" rows={6} value={notes} onChange={e=>setNotes(e.target.value)} maxLength={20000} placeholder="What did I learn today?" aria-label="Private study notes"/><p className="text-xs text-slate-500" role="status">{noteStatus}</p><button type="button" className="btn-secondary text-xs" disabled={!notes.trim()} onClick={exportNotes}>Download notes</button></section></aside></div>}
  </div>;
}
