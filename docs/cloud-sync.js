/* No service key or member records belong in this adapter. */
(function(global){
'use strict';
const CONFIG={url:'https://ovmdhkrkogivlvjnbqpj.supabase.co',key:'sb_publishable_LKDaIJ0M55EPikKIdD7yeQ_MmCNvHFC'};
function shared(payload){
 const out=JSON.parse(JSON.stringify({updated:payload.updated,settings:payload.settings||{},database:payload.database}));
 // Director workspace records belong outside the officer-readable shared snapshot.
 if(out.database)delete out.database.workspaceV614;
 if(out.database?.meta)for(const key of ['revision','lastSavedAt','storageModel'])delete out.database.meta[key];
 return out;
}
function signature(payload){const value=shared(payload);delete value.updated;return JSON.stringify(value);}
class SyncQueue {
 constructor({send,persist,status,requestId}){Object.assign(this,{send,persist,status,requestId});this.revision=0;this.baseline='';this.pending=null;this.inflight=null;this.saving=false;this.conflict=false;}
 reset(revision,payload){this.revision=revision;this.baseline=signature(payload);this.pending=null;this.inflight=null;this.conflict=false;}
 async enqueue(payload){
  const snapshot=shared(payload);
  // If a request is in flight, retain a reversal to its previous value too.
  if(!this.saving&&!this.pending&&signature(snapshot)===this.baseline)return;
  this.pending=snapshot;await this.persist(this.pending);
  // While a choice is waiting, keep saying so (v662); before, this line hid the warning.
  if(this.conflict)this.status('Saving to the shared version is paused: choose what to do with your unsynced edits in Settings › Sync & account.','conflict');
  else this.status('Saved on this device; waiting to sync.');
 }
 async flush(){
  if(this.saving||this.conflict||(!this.pending&&!this.inflight))return;
  this.saving=true;
  try{
   while((this.pending||this.inflight)&&!this.conflict){
    if(!this.inflight){
     const snapshot=this.pending;this.pending=null;
     if(signature(snapshot)===this.baseline){await this.persist(null);continue;}
     this.inflight={payload:snapshot,revision:this.revision,id:this.requestId()};
    }
    const job=this.inflight;
    const result=await this.send(job);
    this.revision=Number(result.revision);this.baseline=signature(job.payload);this.inflight=null;
    await this.persist(this.pending);
   }
   this.status('Synced · revision '+this.revision);
  }catch(error){
   if(error.code==='40001'||error.status===409){this.conflict=true;this.status('Conflict: newer web data exists. Your local edits are preserved.','conflict');}
   else if(error.status===401||error.status===403){this.status('Sign in or officer approval is required. Local changes are preserved.','auth');}
   else this.status('Saved on this device; not synced. Retry when online.','offline');
  }finally{this.saving=false;}
 }
 snapshot(){return this.pending||this.inflight?.payload||null;}
}
function serializeCacheWrites(write,withLock=job=>job()){
 let previous=Promise.resolve();
 return (...args)=>{
  const next=previous.then(()=>withLock(()=>write(...args)));
  previous=next.catch(()=>{});
  return next;
 };
}
// Node tests use the same queue without a browser or real member records.
if(typeof module!=='undefined'&&module.exports){module.exports={SyncQueue,shared,signature,serializeCacheWrites};return;}
let session=null,refreshing=null,ready=false,applying=false,localReady=false,polling=false,baseSave;
const pendingId='cloud-pending-'+crypto.randomUUID();
let recoveredDrafts=[], creatingAccount=false;
const sessionKey='hdg.cloud.session.v1:'+CONFIG.url;
const recoveryKey='hdg.cloud.recovery.v1:'+CONFIG.url;
// The legacy agenda otherwise creates this implicit global only after an edit.
if(typeof global.agendaGeneratedRecordId==='undefined')global.agendaGeneratedRecordId='';
const cloud={SyncQueue,shared,signature,afterRemoteApply:[]};
global.HDGCloud=cloud;
function el(id){return document.getElementById(id);}
/* "Keep me signed in on this device" (speed plan, 30 Dec 2026): off unless chosen. When on, the session is also kept in
   localStorage so a new tab or tomorrow's visit skips the password. Sign-out removes both copies and the kept app files.
   setSession and refresh are self-contained: useCurrentBackend copies them into the app's own adapter. */
function setSession(value){if(value&&!value.expires_at)value.expires_at=Math.floor(Date.now()/1000)+(value.expires_in||3600);session=value;let keep=false;try{keep=localStorage.getItem('hdg.keep.v1')==='1';}catch(_){}if(value){sessionStorage.setItem(sessionKey,JSON.stringify(value));try{if(keep)localStorage.setItem(sessionKey,JSON.stringify(value));else localStorage.removeItem(sessionKey);}catch(_){}}else{sessionStorage.removeItem(sessionKey);try{localStorage.removeItem(sessionKey);localStorage.removeItem('hdg.keep.v1');}catch(_){}try{caches.delete('hdg-app-v1');}catch(_){}}}
function keptNewer(){let kept=null;try{if(localStorage.getItem('hdg.keep.v1')==='1')kept=JSON.parse(localStorage.getItem(sessionKey)||'null');}catch(_){}return kept&&kept.refresh_token&&session&&kept.refresh_token!==session.refresh_token&&kept.expires_at*1000>Date.now()+60000?kept:null;}
function storedSession(){let value=null;try{value=JSON.parse(sessionStorage.getItem(sessionKey)||'null');}catch(_){}if(!value){try{if(localStorage.getItem('hdg.keep.v1')==='1')value=JSON.parse(localStorage.getItem(sessionKey)||'null');}catch(_){}}return value;}
/* Loads a protected app file. Tries the gzip copy first (about 40% of the size), shows progress, and reuses the copy kept in
   this browser only when the server answers "not modified" (HTTP 304), so access is still checked on every sign-in.
   If the gzip copy is missing or the browser cannot unzip, it falls back to the plain file. The kept copy is deleted on sign-out. */
const APP_CACHE='hdg-app-v1';
/* Sign-in speed stage 3 (database plan stage 6): the leader app is also published in pieces named by their content
   (chunks/c-<sha16>.txt.gz, made by deployment/app-patches/piece_build.py) with a list per release (<file>.manifest.json).
   The list is fetched on every sign-in, so storage still checks access each time; pieces already kept in this browser are
   reused, so a new release downloads only the pieces that changed. The joined file must match the list's sha256 before it
   is used. If the list is missing or anything goes wrong, the whole file is loaded as before. Sign-out deletes the pieces. */
const PIECES_PREFIX='https://hdg.invalid/pieces/';
async function fetchAppPieces(name,onProgress){
 if(!/^v\d+-community\.html$/.test(name)||typeof DecompressionStream!=='function'||typeof caches==='undefined'||!(global.crypto&&crypto.subtle))return null;
 const base=CONFIG.url+'/storage/v1/object/authenticated/hdg-private-app/';
 const headers={apikey:CONFIG.key,Authorization:'Bearer '+session.access_token};
 const listed=await fetch(base+name.replace(/\.html$/,'.manifest.json'),{headers,cache:'no-store'});
 if(!listed.ok)return null;
 const m=await listed.json();
 if(!m||m.file!==name||!/^[0-9a-f]{64}$/.test(m.sha256)||!Array.isArray(m.chunks)||!m.chunks.length||m.chunks.length>1000)return null;
 for(const c of m.chunks)if(!c||!/^c-[0-9a-f]{16}$/.test(c.n)||!/^[0-9a-f]{64}$/.test(c.sha)||c.sha.slice(0,16)!==c.n.slice(2))return null;
 const cache=await caches.open(APP_CACHE);
 const texts=new Array(m.chunks.length),missing=[];
 await Promise.all(m.chunks.map(async(c,i)=>{try{const hit=await cache.match(PIECES_PREFIX+c.n);if(hit){texts[i]=await hit.text();return;}}catch(_){}missing.push(i);}));
 const total=missing.reduce((sum,i)=>sum+(Number(m.chunks[i].z)||0),0);let got=0,next=0;
 if(onProgress)onProgress(0,total);
 const done={};
 async function worker(){
  while(next<missing.length){
   const i=missing[next++],c=m.chunks[i];
   if(done[c.n]!=null){texts[i]=await done[c.n];continue;}
   let finish;done[c.n]=new Promise(r=>finish=r);
   const response=await fetch(base+'chunks/'+c.n+'.txt.gz',{headers,cache:'no-store'});
   if(!response.ok)throw new Error('App piece '+c.n+' could not be loaded (status '+response.status+')');
   const zipped=new Uint8Array(await response.arrayBuffer());
   got+=zipped.length;if(onProgress)onProgress(got,total);
   const text=await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
   if(await sha256Hex(text)!==c.sha)throw new Error('App piece '+c.n+' did not match its checksum');
   texts[i]=text;finish(text);
   try{await cache.put(PIECES_PREFIX+c.n,new Response(text,{headers:{'content-type':'text/plain;charset=utf-8'}}));}catch(_){}
  }
 }
 await Promise.all(Array.from({length:Math.min(6,missing.length)},worker));
 const html=texts.join('');
 if(await sha256Hex(html)!==m.sha256){
  try{for(const k of await cache.keys())if(k.url.startsWith(PIECES_PREFIX))await cache.delete(k);}catch(_){}
  return null;
 }
 // Keep only this release's pieces, and drop the whole-file copy, which is no longer needed.
 try{const keep=new Set(m.chunks.map(c=>PIECES_PREFIX+c.n));for(const k of await cache.keys())if((k.url.startsWith(PIECES_PREFIX)&&!keep.has(k.url))||k.url.startsWith('https://hdg.invalid/app/'))await cache.delete(k);}catch(_){}
 return html;
}
async function fetchAppHtml(name,onProgress){
 try{const joined=await fetchAppPieces(name,onProgress);if(joined!=null)return joined;}catch(error){console.warn('App pieces could not be used; loading the whole file.',error);}
 const base=CONFIG.url+'/storage/v1/object/authenticated/hdg-private-app/';
 const tries=typeof DecompressionStream==='function'?[name+'.gz',name]:[name];
 let cache=null;try{cache=await caches.open(APP_CACHE);}catch(_){}
 let lastStatus=0;
 for(let i=0;i<tries.length;i++){
  const object=tries[i],key='https://hdg.invalid/app/'+object;
  let cached=null;try{cached=cache?await cache.match(key):null;}catch(_){}
  const etag=cached&&cached.headers.get('x-etag');
  const headers={apikey:CONFIG.key,Authorization:'Bearer '+session.access_token};
  if(etag)headers['If-None-Match']=etag;
  const response=await fetch(base+object,{headers,cache:'no-store'});
  lastStatus=response.status;
  let bytes;
  if(response.status===304&&cached){
   bytes=new Uint8Array(await cached.arrayBuffer());
  }else if(response.ok){
   const total=Number(response.headers.get('content-length'))||0;
   if(response.body&&response.body.getReader){
    const reader=response.body.getReader(),chunks=[];let got=0;
    for(;;){const step=await reader.read();if(step.done)break;chunks.push(step.value);got+=step.value.length;if(onProgress)onProgress(got,total);}
    bytes=new Uint8Array(got);let at=0;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.length;}
   }else bytes=new Uint8Array(await response.arrayBuffer());
   const tag=response.headers.get('etag');
   if(cache&&tag){try{for(const k of await cache.keys())if(k.url.startsWith('https://hdg.invalid/app/'))await cache.delete(k);await cache.put(key,new Response(bytes,{headers:{'x-etag':tag}}));}catch(_){}}
  }else if(i<tries.length-1&&(response.status===400||response.status===404)){
   continue;
  }else throw new Error('The protected app could not be loaded (status '+response.status+'). Please refresh and try again.');
  if(object.endsWith('.gz'))return await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  return new TextDecoder().decode(bytes);
 }
 throw new Error('The protected app could not be loaded (status '+lastStatus+').');
}
function appProgress(label){return (got,total)=>{opening.progress(got,total);const m=el('hdg-auth-message');if(m)m.textContent=label+(total?' '+(got/1048576).toFixed(1)+' of '+(total/1048576).toFixed(1)+' MB':'');};}
/* Extra files (speed plan stage 2): big libraries and pictures that the app needs only after it opens. Each is named by its
   content (extras-<sha>.json.gz) and kept in this browser across releases; a copy is used only if its sha256 matches. */
const EXTRAS_PREFIX='https://hdg.invalid/extras/';
async function sha256Hex(text){const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return Array.from(new Uint8Array(d),b=>b.toString(16).padStart(2,'0')).join('');}
async function loadExtras(name,sha){
 if(!/^extras-[0-9a-f]{16}\.json$/.test(name)||!/^[0-9a-f]{64}$/.test(sha))throw new Error('Unexpected extras file name');
 let cache=null;try{cache=await caches.open(APP_CACHE);}catch(_){}
 const key=EXTRAS_PREFIX+name;
 try{const hit=cache&&await cache.match(key);if(hit){const text=await hit.text();if(await sha256Hex(text)===sha)return text;}}catch(_){}
 // Called from inside the opened app, whose own adapter keeps the session current in sessionStorage. Read it from there and
 // never refresh from here: this copy's refresh token may already be replaced, and sending an old one signs everyone out.
 let current=null;try{current=JSON.parse(sessionStorage.getItem(sessionKey)||'null');}catch(_){}
 if(!current||!current.access_token||(current.expires_at&&current.expires_at*1000<Date.now()+30000))throw new Error('Extras need a fresh sign-in; they load on the next visit.');
 const base=CONFIG.url+'/storage/v1/object/authenticated/hdg-private-app/';
 const headers={apikey:CONFIG.key,Authorization:'Bearer '+current.access_token};
 let text=null;
 if(typeof DecompressionStream==='function'){const r=await fetch(base+name+'.gz',{headers,cache:'no-store'});if(r.ok)text=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text();}
 if(text==null){const r=await fetch(base+name,{headers,cache:'no-store'});if(!r.ok)throw new Error('Extras could not be loaded (status '+r.status+')');text=await r.text();}
 if(await sha256Hex(text)!==sha)throw new Error('Extras file did not match its checksum');
 try{if(cache){for(const k of await cache.keys())if(k.url.startsWith(EXTRAS_PREFIX))await cache.delete(k);await cache.put(key,new Response(text,{headers:{'content-type':'application/json'}}));}}catch(_){}
 return text;
}
global.HDGLoadExtras=loadExtras;
/* Opening screen (speed plan stage 1): from Sign in until the app is ready, a solid screen with real steps instead of a
   blurred half-built page. The app shows the same screen (added at release by speed_build.py) until its data is open. */
const timing={t0:0,marks:{},visit:'password',sent:false};
function mark(step){if(timing.t0)timing.marks[step]=Math.round(performance.now()-timing.t0);}
const OPENING_STEPS=[['signin','Signed in'],['access','Access checked'],['download','Downloading the app'],['open','Opening your Division data']];
const opening={
 show(name){
  const gate=el('hdg-cloud-gate');if(!gate)return;
  let box=el('hdg-opening');
  if(!box){
   box=document.createElement('div');box.id='hdg-opening';box.setAttribute('role','status');box.setAttribute('aria-live','polite');
   box.innerHTML='<div class="hdg-op-logo"><i>G</i><span><b>Hello Division G</b><em>One Big Family</em></span></div><h2 id="hdg-op-title"></h2><p class="hdg-op-sub">Getting your dashboard ready…</p><ol class="hdg-op-steps">'+OPENING_STEPS.map(([id,label])=>'<li data-step="'+id+'" data-state="wait"><span class="hdg-op-dot"></span><span class="hdg-op-label">'+label+'</span><small></small>'+(id==='download'?'<span class="hdg-op-bar"><i></i></span>':'')+'</li>').join('')+'</ol><p class="hdg-op-note" id="hdg-op-note"></p>';
   gate.appendChild(box);
  }
  el('hdg-op-title').textContent=name?'Welcome back, '+name:'Welcome back';
  gate.dataset.view='opening';gate.hidden=false;
  this.step('signin','done');this.step('access','now');
 },
 step(id,state,detail){const li=document.querySelector('#hdg-opening [data-step="'+id+'"]');if(!li)return;li.dataset.state=state;if(detail!=null)li.querySelector('small').textContent=detail;},
 progress(got,total){const li=document.querySelector('#hdg-opening [data-step="download"]');if(!li)return;if(li.dataset.state==='wait')this.step('download','now');li.querySelector('small').textContent=total?(got/1048576).toFixed(1)+' of '+(total/1048576).toFixed(1)+' MB':(got/1048576).toFixed(1)+' MB';const bar=li.querySelector('.hdg-op-bar i');if(bar)bar.style.width=total?Math.min(100,got/total*100).toFixed(1)+'%':'40%';},
 note(text){const n=el('hdg-op-note');if(n)n.textContent=text||'';},
 hide(){const gate=el('hdg-cloud-gate');if(gate)gate.dataset.view='form';}
};
function displayName(){const raw=session&&session.user&&session.user.user_metadata&&session.user.user_metadata.display_name;return typeof raw==='string'?raw.replace(/[\u0000-\u001f<>]/g,'').trim().split(/\s+/)[0].slice(0,24):'';}
/* Timing note: seconds per step, no names or account (deployment/schema/032). Sent once, after the app says it is ready. */
function sendTiming(release){
 if(timing.sent||!timing.t0)return;timing.sent=true;mark('total');
 let current=null;try{current=JSON.parse(sessionStorage.getItem(sessionKey)||'null');}catch(_){}
 if(!current||!current.access_token)return;
 const c=globalThis.navigator&&navigator.connection;
 const conn=c?[c.effectiveType||'',c.downlink?c.downlink+'Mbps':'',c.rtt?c.rtt+'ms':''].filter(Boolean).join(' '):'';
 try{fetch(CONFIG.url+'/rest/v1/rpc/hdg_report_timing',{method:'POST',keepalive:true,headers:{apikey:CONFIG.key,Authorization:'Bearer '+current.access_token,'Content-Type':'application/json'},body:JSON.stringify({p_release:String(release||'').slice(0,40),p_visit:timing.visit,p_steps:timing.marks,p_connection:conn})}).catch(()=>{});}catch(_){}
}
/* A visible Sign out button in the top toolbar of the Leader app (the Member app has its own). It triggers the same sign-out as the status-bar button. */
function mountToolbarSignOut(){
 let tries=0;
 const place=()=>{
  if(global.HDG_ENTRY_LOADER||document.getElementById('hdgToolbarSignOut')||document.getElementById('hdgMemberSignOut')||document.body.classList.contains('role-member'))return true;
  const shell=document.querySelector('.toolbar-shell');if(!shell)return false;
  const b=document.createElement('button');b.type='button';b.id='hdgToolbarSignOut';b.className='toolbar-icon-btn';b.title='Sign out';b.setAttribute('aria-label','Sign out');
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  b.onclick=()=>{b.disabled=true;const s=el('hdg-signout');if(s)s.click();else{try{sessionStorage.removeItem(sessionKey);}catch(_){}location.reload();}};
  shell.insertBefore(b,shell.querySelector('#v622ThemeBtn')||shell.querySelector('.toolbar-present')||null);
  return true;
 };
 const timer=setInterval(()=>{if(place()||++tries>80)clearInterval(timer);},500);
}
/* Sync status lives in a Settings card instead of a box that floats over the screen. Only a real problem (unsynced edits waiting,
   or changes that cannot be saved) shows a small pill that opens it. Roles without a Settings tab get the old floating box in that case. */
function openSyncSettings(){
 const card=el('hdg-sync-card');if(!card)return;
 const link=document.querySelector('.nav-link[data-tab="settings"]');
 if(link&&link.offsetParent!==null){link.click();setTimeout(()=>card.scrollIntoView({block:'center'}),200);}
 else card.classList.add('float');
}
function updateSyncAlert(){
 const pill=el('hdg-sync-alert'),bar=el('hdg-cloud-bar'),card=el('hdg-sync-card');if(!pill||!bar)return;
 const kind=bar.dataset.kind||'ok',urgent=kind==='conflict'||kind==='offline';
 if(!urgent){pill.dataset.dismissed='';card&&card.classList.remove('float');pill.hidden=true;return;}
 pill.textContent=kind==='conflict'?'Unsynced edits need attention':'Offline: changes not saved yet';
 pill.hidden=pill.dataset.dismissed===kind||(card&&card.classList.contains('float'));
}
function mountSyncCard(){
 let tries=0;
 const place=()=>{
  if(global.HDG_ENTRY_LOADER||el('hdg-sync-card'))return true;
  const settings=document.getElementById('settings'),bar=el('hdg-cloud-bar');
  if(!settings||!bar)return false;
  const card=document.createElement('div');card.id='hdg-sync-card';card.className='card';
  card.innerHTML='<h3>Sync &amp; account</h3><p class="small">Shows whether your changes are saved to the shared version, with sign-out and recovery options.</p>';
  card.appendChild(bar);settings.appendChild(card);
  const pill=document.createElement('button');pill.type='button';pill.id='hdg-sync-alert';pill.hidden=true;
  pill.onclick=()=>{pill.dataset.dismissed=(el('hdg-cloud-bar')||{dataset:{}}).dataset.kind||'';pill.hidden=true;openSyncSettings();};
  document.body.appendChild(pill);document.body.classList.add('hdg-sync-placed');
  updateSyncAlert();return true;
 };
 const timer=setInterval(()=>{if(place()||++tries>80)clearInterval(timer);},500);
}
function showStatus(message,kind='ok'){
 const text=el('hdg-cloud-status');if(text)text.textContent=message;
 const box=el('hdg-cloud-bar');if(box)box.dataset.kind=kind;
 updateSyncAlert();
 if(kind==='conflict'){el('hdg-conflict').hidden=false;}
 if(kind==='auth'){ready=false;document.body.classList.remove('hdg-authorized');el('hdg-cloud-gate').hidden=false;el('hdg-auth-message').textContent=message;}
}
async function request(path,body,authenticated=true,retry=true,method){
 if(authenticated&&(!session||!session.access_token))throw Object.assign(new Error('Please sign in.'),{status:401});
 if(authenticated&&session.expires_at&&session.expires_at*1000<Date.now()+60000)await refresh();
 const headers={apikey:CONFIG.key,'Content-Type':'application/json'};
 if(authenticated)headers.Authorization='Bearer '+session.access_token;
 const response=await fetch(CONFIG.url+path,{method:method||(body===undefined?'GET':'POST'),headers,body:body===undefined?undefined:JSON.stringify(body)});
 const result=await response.json().catch(()=>({}));
 if(response.status===401&&authenticated&&retry){await refresh();return request(path,body,true,false,method);}
 if(!response.ok)throw Object.assign(new Error(result.msg||result.message||result.error_description||result.error||'Request failed'),{status:response.status,code:result.code});
 return result;
}
cloud.signOutMember=async()=>{
 let timer;
 try{
  await Promise.race([
   request('/auth/v1/logout?scope=local',{}),
   new Promise(resolve=>{timer=setTimeout(resolve,2500);})
  ]);
 }catch(_){}
 finally{
  clearTimeout(timer);
  setSession(null);
  location.replace(location.pathname);
 }
};
async function refresh(){
 // With "Keep me signed in", tabs share one kept session. A tab that finds a newer session kept by another tab uses it
 // instead of sending its own older refresh token (the server treats a reused token as stolen and signs everyone out).
 if(!refreshing)refreshing=(async()=>{{const kept=keptNewer();if(kept){setSession(kept);return;}}if(!session?.refresh_token)throw Object.assign(new Error('Please sign in again.'),{status:401});const next=await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:session.refresh_token},false);setSession(next);})().finally(()=>refreshing=null);
 return refreshing;
}
function mount(){
 // Inside the opened app this file's code runs again (the app's own copy has not started since the Singapore move), and
 // the app only carries an old inline copy of the styles. Load the current stylesheet so the sign-in form looks right.
 if(!global.HDG_ENTRY_LOADER&&!document.querySelector('link[data-hdg-signin-css]')){const link=document.createElement('link');link.rel='stylesheet';link.href='cloud-sync.css?v=v776';link.dataset.hdgSigninCss='1';document.head.appendChild(link);}
 if(el('hdg-cloud-gate'))return;
 const gate=document.createElement('section');gate.id='hdg-cloud-gate';
 // Sign-in page (owner-approved mockup, 30 Dec 2026): the form on the left in the app's own dark colours, and a panel on
 // the right saying who the site is for. The panel shows sample numbers only, never member data.
 gate.innerHTML=`<div class="hdg-shell"><div class="hdg-form-panel"><div class="hdg-logo"><i>G</i><span><b>Hello Division G</b><em>One Big Family</em></span></div><div class="hdg-auth-card"><div class="hdg-tabs" role="tablist"><button type="button" role="tab" id="hdg-tab-signin">Sign in</button><button type="button" role="tab" id="hdg-tab-create">Create account</button></div><aside class="hdg-signup-aside" aria-label="How sign-up works"><span class="hdg-signup-brand">HELLO DIVISION G</span><strong class="hdg-signup-title">Join your Division G community</strong><ol class="hdg-signup-steps"><li><b>Use your membership email</b><span>The one on your Toastmasters record.</span></li><li><b>Choose a password</b><span>At least 8 characters.</span></li><li><b>Confirm by email</b><span>Open the link we send you to continue.</span></li></ol><p class="hdg-signup-note">Leadership dashboards also need officer approval.</p></aside><small>WELCOME BACK</small><h1>Sign in</h1><p id="hdg-auth-intro"></p><form id="hdg-auth-form"><label>Email<span class="hdg-field"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg><input id="hdg-email" type="email" autocomplete="username" required></span></label><label>Password<span class="hdg-field"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg><input id="hdg-password" type="password"><button type="button" id="hdg-eye" class="hdg-eye" aria-label="Show password" title="Show password"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button></span></label><p id="hdg-password-help" class="hdg-small" hidden>Use at least 8 characters.</p><div class="hdg-row" id="hdg-keep-row"><label class="hdg-keep" title="Skips the password on this device until you sign out. Leave off on shared computers."><input id="hdg-keep" type="checkbox"><span>Keep me signed in</span></label><button id="hdg-forgot" type="button">Forgot password?</button></div><button id="hdg-sign-in" class="hdg-main-action" type="submit">Sign in</button><div id="hdg-auth-alternatives"><span>Prefer no password?</span><button id="hdg-email-link" type="button">Email me a sign-in link</button></div></form><p id="hdg-auth-message" role="status" aria-live="polite"></p><div class="hdg-auth-switch"><span id="hdg-auth-prompt"></span> <button id="hdg-create" type="button"></button></div></div><footer class="hdg-form-foot"><span>Toastmasters District 87 · Division G</span></footer></div><div class="hdg-brand-panel" aria-hidden="true"><h2>Your club, your division,<br><em>one place.</em></h2><p>Meetings, roles and recognition for members. Dashboard, Directory, visits and contests for leaders.</p><div class="hdg-peek"><div class="hdg-peek-head"><b>Division overview</b><span>Preview · sample numbers</span></div><div class="hdg-peek-tiles"><div class="t1">Members<b>412</b></div><div class="t2">Paid this term<b>78%</b></div><div class="t3">Distinguished<b>5</b></div><div class="t4">Need renewal<b>23</b></div></div><div class="hdg-peek-row"><div>Membership by month<span class="hdg-bars"><i style="height:40%"></i><i style="height:52%"></i><i style="height:48%"></i><i style="height:63%"></i><i style="height:70%"></i><i style="height:66%"></i><i style="height:82%"></i><i style="height:90%"></i></span></div><div>Next meetings<p><i style="background:#3d8bbd"></i>Your club · Tue</p><p><i style="background:#c7a6e8"></i>Area meeting · Wed</p><p><i style="background:#f2c48d"></i>TLI training · Sat</p></div></div></div><div class="hdg-who"><div><b>Members</b><span>Next meetings, sign up for roles, your speeches.</span></div><div><b>Leaders</b><span>Division dashboard, Directory, visits and contests.</span></div></div><div class="hdg-trust"><span class="hdg-dots"><i style="background:#f2df74"></i><i style="background:#3d8bbd"></i><i style="background:#c7a6e8"></i><i style="background:#6fcf97"></i><i style="background:#f0928b"></i></span><span><b>Every club in Division G</b> · WIB + WITA</span></div></div></div>`;
 gate.dataset.view='form';
 document.body.appendChild(gate);
 const bar=document.createElement('aside');bar.id='hdg-cloud-bar';bar.innerHTML=`<span id="hdg-cloud-status" role="status" aria-live="polite">Connecting…</span><button id="hdg-retry">Retry / refresh</button><button id="hdg-signout">Sign out</button><div id="hdg-conflict" hidden><p>A newer web version was saved. Your local edits have been kept.</p><button id="hdg-download-local">Download my local edits</button><button id="hdg-use-shared">Keep edits in recovery and load shared version</button></div>`;document.body.appendChild(bar);
 el('hdg-auth-form').addEventListener('submit',async event=>{event.preventDefault();await login(creatingAccount);});
 el('hdg-email-link').onclick=()=>emailSignIn();
 el('hdg-forgot').onclick=()=>sendPasswordReset();
 el('hdg-create').onclick=()=>showAuthMode(!creatingAccount);
 el('hdg-tab-signin').onclick=()=>showAuthMode(false);
 el('hdg-tab-create').onclick=()=>showAuthMode(true);
 el('hdg-eye').onclick=()=>{const f=el('hdg-password'),show=f.type==='password';f.type=show?'text':'password';el('hdg-eye').setAttribute('aria-label',show?'Hide password':'Show password');el('hdg-eye').title=show?'Hide password':'Show password';el('hdg-eye').dataset.on=show?'yes':'';};
 try{el('hdg-keep').checked=localStorage.getItem('hdg.keep.v1')==='1';}catch(_){}
 el('hdg-password').addEventListener('input',()=>{el('hdg-password-help').dataset.ok=el('hdg-password').value.length>=8?'yes':'no';});
 showAuthMode(global.HDG_ENTRY_LOADER&&new URLSearchParams(location.search).get('view')==='signup');
 el('hdg-retry').onclick=async()=>{await queue.flush();await poll();};
 el('hdg-signout').onclick=async()=>{if(queue.snapshot())await preserveConflict();try{await request('/auth/v1/logout?scope=local',{});}catch(_){}setSession(null);location.reload();};
 mountToolbarSignOut();
 mountSyncCard();
 el('hdg-download-local').onclick=()=>downloadPending();
 el('hdg-use-shared').onclick=async()=>{try{await preserveConflict();const latest=await readState();await apply(latest);queue.reset(latest.revision,canonicalStoragePayload(db));await persistPending(null);el('hdg-conflict').hidden=true;showStatus('Synced · revision '+latest.revision);}catch(error){showStatus(error.message,'offline');}};
 const admin=document.createElement('details');admin.id='hdg-admin';admin.hidden=true;
 admin.innerHTML='<summary>Officer access</summary><label>Officer email <input id="hdg-officer-email" type="email" autocomplete="off"></label><button id="hdg-approve-officer">Approve</button><button id="hdg-revoke-officer">Revoke</button><p id="hdg-officer-result" role="status"></p>';
 bar.appendChild(admin);
 const manage=async active=>{
  const field=el('hdg-officer-email');if(!field.value.trim()||!field.reportValidity())return;
  const email=field.value.trim();
  if(!confirm((active?'Grant access to Division G member records for ':'Revoke Division G server access for ')+email+'?'))return;
  try{await request('/rest/v1/rpc/hdg_manage_officer',{p_email:email,p_active:active});el('hdg-officer-result').textContent=active?'Officer approved.':'Officer access revoked.';}
  catch(error){el('hdg-officer-result').textContent=error.message;}
 };
 el('hdg-approve-officer').onclick=()=>manage(true);el('hdg-revoke-officer').onclick=()=>manage(false);
}
function showAuthMode(create){
 creatingAccount=create;
 el('hdg-cloud-gate').dataset.mode=create?'signup':'signin';
 el('hdg-password-help').dataset.ok=el('hdg-password').value.length>=8?'yes':'no';
 const signIn=el('hdg-sign-in'), password=el('hdg-password'), toggle=el('hdg-create');
 el('hdg-cloud-gate').querySelector('h1').textContent=create?'Create your account':'Sign in';
 const eyebrow=el('hdg-cloud-gate').querySelector('.hdg-auth-card>small');if(eyebrow)eyebrow.textContent=create?'NEW HERE':'WELCOME BACK';
 el('hdg-tab-signin').setAttribute('aria-selected',String(!create));el('hdg-tab-create').setAttribute('aria-selected',String(!!create));
 el('hdg-keep-row').dataset.create=create?'yes':'';
 el('hdg-auth-intro').textContent=create
  ?'Use the email on your Toastmasters membership record. Verify it to open Community.'
  :'Sign in to Community or your approved leadership dashboard.';
 el('hdg-auth-prompt').textContent=create?'Already have an account?':'New to Hello Division G?';
 signIn.textContent=create?'Create account':'Sign in';
 toggle.textContent=create?'Sign in instead':'Create an account';
 password.autocomplete=create?'new-password':'current-password';
 password.required=create;
 el('hdg-password-help').hidden=!create;
 el('hdg-auth-alternatives').hidden=create;
 el('hdg-auth-message').textContent='';
}
/* Which protected file to load: the release the maintainer made current (hdg_releases, one-step rollback), or the
   built-in names below if the database has no release list yet. Rolling back needs no new launcher. */
async function currentAppFile(channel,fallback,known){
 try{
  const r=known!==undefined&&known!==null?known:await request('/rest/v1/rpc/hdg_current_release',{});
  if(r&&r.channel===channel&&/^v[0-9]{3,4}$/.test(r.version)&&r.file===r.version+'-'+channel+'.html')return{file:r.file,release:r.version+'-'+channel};
 }catch(_){}
 return{file:fallback,release:fallback.replace(/\.html$/,'')};
}
/* Hosted archives keep their original storage bytes. Update the inline
   adapter when opening a pre-move release so rollback stays on Singapore. */
/* Points the app's built-in sync code at the current backend. The session-key swap only touches a real declaration on its
   own line: since the Singapore move the app's code already names the backend in its key, and an unanchored swap hit a copy
   of this text inside a string and stopped the whole built-in sync code from running (27 Nov - 30 Dec 2026). */
function useCurrentBackend(html){
 const tag='<script id="hdg-cloud-adapter">';
 const start=html.indexOf(tag);
 if(start<0)throw new Error('The stored leader release is missing its cloud adapter.');
 const end=html.indexOf('<'+'/script>',start);
 if(end<0)throw new Error('The stored leader release has an incomplete cloud adapter.');
 const archived=html.slice(start,end);
 let configs=0;
 const adapter=archived.replace(/const CONFIG=\{url:['"]https:\/\/[a-z0-9]+\.supabase\.co['"],key:['"][A-Za-z0-9_.-]+['"]\};/g,()=>{
  configs++;
  return 'const CONFIG='+JSON.stringify(CONFIG)+';';
 }).replace(/^const sessionKey='hdg\.cloud\.session\.v1';$/m,()=>"const sessionKey="+JSON.stringify(sessionKey)+";")
   .replace(/'hdg\.cloud\.recovery\.v1'/g,()=>JSON.stringify(recoveryKey));
 if(configs!==1)throw new Error('The stored leader release has an unrecognized backend configuration.');
 return html.slice(0,start)+keepSessionInAdapter(adapter)+html.slice(end);
}
/* The app's adapter keeps its own copy of setSession and refresh. Its setSession is replaced with this file's version so
   that, with "Keep me signed in", refreshed sessions are kept for the next tab, and its refresh first looks for a newer kept
   session. A release whose adapter differs keeps its own code, and the kept copy is dropped so no tab sends an old token. */
const OLD_SET_SESSION="function setSession(value){if(value&&!value.expires_at)value.expires_at=Math.floor(Date.now()/1000)+(value.expires_in||3600);session=value;if(value)sessionStorage.setItem(sessionKey,JSON.stringify(value));else{sessionStorage.removeItem(sessionKey);try{caches.delete('hdg-app-v1');}catch(_){}}}";
const OLD_REFRESH_START="refreshing=(async()=>{if(!session?.refresh_token)";
function keepSessionInAdapter(adapter){
 if(adapter.split(OLD_SET_SESSION).length===2&&adapter.split(OLD_REFRESH_START).length===2)
  return adapter.replace(OLD_SET_SESSION,()=>setSession.toString()+'\n'+keptNewer.toString())
   .replace(OLD_REFRESH_START,()=>'refreshing=(async()=>{{const kept=keptNewer();if(kept){setSession(kept);return;}}if(!session?.refresh_token)');
 try{localStorage.removeItem(sessionKey);localStorage.removeItem('hdg.keep.v1');}catch(_){}
 return adapter;
}
async function showMemberCommunity(data,rel){
 const m=el('hdg-auth-message');if(m)m.textContent='Opening Hello Division G…';
 const app=await currentAppFile('member','v746-member.html',rel);
 const html=await fetchAppHtml(app.file,appProgress('Opening Hello Division G…'));
 const marker='/* HDG_MEMBER_V632_CONTEXT */';
 if(!html.includes('<script id="hdg-member-context">'+marker+'</script>')||html.indexOf(marker)!==html.lastIndexOf(marker)){
  throw new Error('The stored file is not an original v632 Member build.');
 }
 const context=JSON.stringify({account:session.user.id,community:data}).replace(/</g,'\\u003c');
 // Greeting: show "Hello <name>!" as the page title when this login has a display name (Auth user metadata).
 const rawName=session.user&&session.user.user_metadata&&session.user.user_metadata.display_name;
 const name=typeof rawName==='string'?rawName.replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,40):'';
 const greeting=name?'(function(n){var T="Division G Community",G="Hello "+n+"!";function fix(){var t=document.getElementById("pageTitle");if(t&&t.textContent===T)t.textContent=G;}function arm(){var t=document.getElementById("pageTitle");if(!t)return;fix();new MutationObserver(fix).observe(t,{childList:true,characterData:true,subtree:true});}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",arm);else arm();})('+JSON.stringify(name).replace(/</g,'\\u003c')+');':'';
 global.HDG_ENTRY_LOADER=false;
 document.open();
 document.write(html.replace(marker,()=> 'window.HDG_MEMBER_V632_CONTEXT='+context+';'+greeting));
 document.close();
 mountPrivacy();
}
/* Division apps (deployment/schema/013, build_division_app.py): a leader whose role is in a division other than
   Division G opens that division's own build, when one is current and the division's data answers. Anything missing
   (no build yet, no data feed, a file that is not a division build) keeps the "being set up" page. */
async function openDivisionApp(){
 let rel,data;
 try{rel=await request('/rest/v1/rpc/hdg_current_release',{});}catch(_){return false;}
 if(!rel||rel.channel!=='division'||!/^[A-Z]$/.test(rel.division||'')||rel.file!==rel.version+'-division-'+rel.division.toLowerCase()+'.html')return false;
 try{data=await request('/rest/v1/rpc/hdg_division_community',{p_division:rel.division});}catch(_){return false;}
 if(!data||typeof data!=='object')return false;
 const label='Opening Hello Division '+rel.division+'…';
 const m=el('hdg-auth-message');if(m)m.textContent=label;
 const html=await fetchAppHtml(rel.file,appProgress(label));
 const marker='/* HDG_MEMBER_V632_CONTEXT */';
 if(!html.includes('<script id="hdg-member-context">'+marker+'</script>')||html.indexOf(marker)!==html.lastIndexOf(marker)||!html.includes('"code": "'+rel.division+'"'))return false;
 const context=JSON.stringify({account:session.user.id,community:data}).replace(/</g,'\\u003c');
 global.HDG_ENTRY_LOADER=false;
 document.open();
 document.write(html.replace(marker,()=> 'window.HDG_MEMBER_V632_CONTEXT='+context+';'));
 document.close();
 mountPrivacy();
 return true;
}
/* Error reports to the maintainer (rule 32): at most 5 per page, each different, sent without the sign-in token.
   Emails and long numbers are removed here and again on the server; the page address is sent without ? or #. */
(function(){
 let sent=0,off=false;const seen=new Set();
 const clean=t=>String(t||'').replace(/[^\s@]+@[^\s@]+\.[A-Za-z]{2,}/g,'[email]').replace(/\+?[0-9][0-9 .-]{5,}[0-9]/g,'[number]');
 function send(message,stack){
  const m=clean(message).slice(0,500);
  if(off||sent>=5||!m||seen.has(m))return;
  seen.add(m);sent++;
  try{fetch(CONFIG.url+'/rest/v1/rpc/hdg_report_error',{method:'POST',keepalive:true,headers:{apikey:CONFIG.key,'Content-Type':'application/json'},
   body:JSON.stringify({p_release:String(global.__HDG_APP_RELEASE__||'launcher').slice(0,40),p_page:location.pathname.slice(0,200),
    p_message:m,p_stack:clean(stack).slice(0,2000),p_browser:String(navigator.userAgent).slice(0,200)})})
   .then(r=>{if(r.status===404)off=true;}).catch(()=>{});}catch(_){}
 }
 global.addEventListener('error',e=>send(e.message,e.error&&e.error.stack));
 global.addEventListener('unhandledrejection',e=>{const r=e.reason;send(r&&r.message||String(r),r&&r.stack);});
 cloud.reportError=send;
})();
cloud.openBallot=token=>request('/rest/v1/rpc/hdg_open_ballot',{p_token:token},false);
cloud.openBallotByCode=code=>request('/rest/v1/rpc/hdg_open_ballot_by_code',{p_code:code},false);
cloud.castBallot=(token,browserId,choices)=>request('/rest/v1/rpc/hdg_cast_ballot',{p_token:token,p_browser_id:browserId,p_choices:choices},false);
cloud.manageBallot=(meetingId,action,title,choices)=>request('/rest/v1/rpc/hdg_manage_ballot',{
 p_meeting_id:meetingId,p_action:action,p_title:title??null,p_choices:choices??null
});
// Meetings (deployment/schema/015): one saved record per meeting code; each role saves only its own part.
cloud.saveMeeting=(meetingId,meetingDate,patch,expectedUpdatedAt)=>request('/rest/v1/rpc/hdg_save_meeting',{
 p_meeting_id:meetingId,p_meeting_date:meetingDate||null,p_patch:patch,p_expected_updated_at:expectedUpdatedAt||null
});
cloud.listMeetings=(club,from,meetingId)=>request('/rest/v1/rpc/hdg_meetings_list',{p_club:club||null,p_from:from||null,p_meeting_id:meetingId||null});
cloud.meetingAccess=meetingId=>request('/rest/v1/rpc/hdg_my_meeting_access',{p_meeting_id:meetingId});
cloud.accountId=()=>session&&session.user&&session.user.id||'';
// 017: clubs manage their own Exco.
cloud.myExcoClubs=()=>request('/rest/v1/rpc/hdg_my_exco_clubs',{});
cloud.clubExco=club=>request('/rest/v1/rpc/hdg_club_exco',{p_club:club});
cloud.setClubOfficer=(club,role,person)=>request('/rest/v1/rpc/hdg_set_club_officer',{p_club:club,p_role:role,p_person:person||null});
cloud.importClubOfficers=(club,asOf,seats)=>request('/rest/v1/rpc/hdg_import_club_officers',{p_club:club,p_as_of:asOf,p_seats:seats});
cloud.excoChanges=since=>request('/rest/v1/rpc/hdg_exco_changes',{p_since:since||null});
// 027: speech records per member across clubs.
cloud.dcpReport=()=>privacyRpc('hdg_dcp_report');
cloud.mySpeeches=()=>request('/rest/v1/rpc/hdg_my_speeches',{});
cloud.clubSpeeches=(club,from,to,series)=>request('/rest/v1/rpc/hdg_club_speeches',{p_club:club,p_from:from||null,p_to:to||null,p_series:series==null?null:series});
cloud.speechHistory=(memberId,person,club)=>request('/rest/v1/rpc/hdg_speech_history',{p_member_id:memberId||null,p_person:person||null,p_club:club||null});
cloud.updateSpeech=(id,patch)=>request('/rest/v1/rpc/hdg_update_speech',{p_id:id,p_patch:patch});
cloud.addMySpeech=speech=>request('/rest/v1/rpc/hdg_add_my_speech',{p_speech:speech});
cloud.deleteMySpeech=id=>request('/rest/v1/rpc/hdg_delete_my_speech',{p_id:id});
cloud.importClubSpeeches=(club,rows,note,series)=>request('/rest/v1/rpc/hdg_import_club_speeches',{p_club:club,p_rows:rows,p_note:note||null,p_series:series||''});
// 018: the Toastmasters member list goes into the member database (newest list wins, undo, hand-corrected fields asked).
cloud.importClubMembers=(club,asOf,rows,snapshot)=>request('/rest/v1/rpc/hdg_import_club_members',{p_club:club,p_as_of:asOf,p_rows:rows,p_snapshot:!!snapshot});
cloud.resolveImportConflict=(person,field,tiValue,take)=>request('/rest/v1/rpc/hdg_resolve_import_conflict',{p_person:person,p_field:field,p_ti_value:tiValue,p_take:!!take});
cloud.undoMemberImport=id=>request('/rest/v1/rpc/hdg_undo_member_import',{p_import:id});
// Import availability is enforced by the database for each division.
cloud.importClubs=()=>request('/rest/v1/rpc/hdg_import_clubs',{});
function redirectUrl(){return location.protocol==='file:'?'http://localhost:3000/':location.origin+location.pathname;}
async function sendPasswordReset(){
 const input=el('hdg-email');if(!input.reportValidity())return;
 const button=el('hdg-forgot');button.disabled=true;
 el('hdg-auth-message').textContent='Requesting a password setup link…';
 try{
  await request('/auth/v1/recover?redirect_to='+encodeURIComponent(redirectUrl()),{email:input.value.trim()},false);
  el('hdg-auth-message').textContent='If this email has an account, a password setup link is on its way. Open the latest email on this Mac to choose your password.';
 }catch(error){el('hdg-auth-message').textContent=error.message;}
 finally{button.disabled=false;}
}
function showPasswordRecovery(){
 ready=false;
 sessionStorage.setItem(recoveryKey,'true');
 const title=el('hdg-cloud-gate').querySelector('h1');title.textContent='Choose your password';
 const form=document.createElement('form');form.id='hdg-auth-form';
 form.innerHTML='<label>New password<input id="hdg-new-password" type="password" autocomplete="new-password" minlength="8" required></label><label>Confirm new password<input id="hdg-confirm-password" type="password" autocomplete="new-password" minlength="8" required></label><button id="hdg-save-password" type="submit">Save password and sign in</button>';
 el('hdg-auth-form').replaceWith(form);
 el('hdg-auth-message').textContent='Choose a password with at least 8 characters.';
 el('hdg-auth-prompt').parentElement.hidden=true;
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(!form.reportValidity())return;
  const first=el('hdg-new-password'),second=el('hdg-confirm-password');
  if(first.value!==second.value){el('hdg-auth-message').textContent='The passwords do not match.';return;}
  const button=el('hdg-save-password');button.disabled=true;
  try{
   session.user=await request('/auth/v1/user',{password:first.value},true,true,'PUT');
   first.value='';second.value='';setSession(session);sessionStorage.removeItem(recoveryKey);
   el('hdg-auth-message').textContent='Password saved. Opening your database…';await connect();
  }catch(error){el('hdg-auth-message').textContent=error.message;}
  finally{button.disabled=false;}
 });
}
async function emailSignIn(){
 const input=el('hdg-email');if(!input.reportValidity())return;
 const button=el('hdg-email-link');button.disabled=true;
 el('hdg-auth-message').textContent='Sending your sign-in link…';
 try{
  const redirect=redirectUrl();
  await request('/auth/v1/otp?redirect_to='+encodeURIComponent(redirect),{email:input.value.trim(),create_user:false},false);
  el('hdg-auth-message').textContent='Sign-in link sent. Open the latest email on this Mac. It will return you to this website.';
 }catch(error){el('hdg-auth-message').textContent=error.message;}
 finally{button.disabled=false;}
}
async function login(create){
 const form=el('hdg-auth-form');if(!form.reportValidity())return;
 ready=false;timing.t0=performance.now();timing.marks={};timing.visit='password';
 try{const keep=el('hdg-keep');if(keep){if(keep.checked)localStorage.setItem('hdg.keep.v1','1');else{localStorage.removeItem('hdg.keep.v1');localStorage.removeItem(sessionKey);}}}catch(_){}
 const email=el('hdg-email').value.trim(),password=el('hdg-password').value;
 if(!password){el('hdg-auth-message').textContent='Enter your app password, or use Email me a sign-in link instead.';return;}
 if(create&&password.length<8){el('hdg-auth-message').textContent='For a new login, choose a password with at least 8 characters. For an existing login, use Sign in with its current password.';return;}
 el('hdg-auth-message').textContent=create?'Creating your login…':'Signing in…';
 el('hdg-sign-in').disabled=el('hdg-create').disabled=true;
 try{
  const result=await request(create?'/auth/v1/signup?redirect_to='+encodeURIComponent(redirectUrl()):'/auth/v1/token?grant_type=password',{email,password},false);
  el('hdg-password').value='';el('hdg-password-help').dataset.ok='no';
  mark('signin');
  if(create&&!result.access_token){el('hdg-auth-message').textContent='Check your email and open the confirmation link to finish setting up your account.';return;}
  setSession(result);await connect();
 }catch(error){opening.hide();el('hdg-auth-message').textContent=error.message;}
 finally{const a=el('hdg-sign-in'),b=el('hdg-create');if(a)a.disabled=false;if(b)b.disabled=false;}
}
async function readState(){
 const fields=global.HDG_ENTRY_LOADER?'revision':'revision,payload,updated_at';
 const rows=await request('/rest/v1/hdg_sync_state?division_code=eq.G&select='+fields);
 if(!rows.length)throw Object.assign(new Error('Your login is not approved for Division G yet.'),{status:403});
 return rows[0];
}
async function persistPending(payload){
 if(!localReady)return;
 await durablePutRecord({id:pendingId,payload,baseRevision:queue.revision,request:queue.inflight,owner:session?.user?.id||null,savedAt:new Date().toISOString()});
}
const queue=new SyncQueue({
 send:job=>{if(!ready)throw Object.assign(new Error('Sign in required'),{status:401});return request('/rest/v1/rpc/hdg_save_web_state',{p_expected_revision:job.revision,p_payload:job.payload,p_request_id:job.id});},
 persist:persistPending,status:showStatus,requestId:()=>crypto.randomUUID()
});cloud.queue=queue;
// Same data, ignoring key order (the database sorts keys) and the built-in logo images the app recreates on load.
function sameContent(a,b){
 const canon=v=>Array.isArray(v)?'['+v.map(canon).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}':JSON.stringify(v===undefined?null:v);
 const strip=x=>{const out=shared(x);delete out.updated;if(out.database)delete out.database.assets;return out;};
 try{return canon(strip(a))===canon(strip(b));}catch(_){return false;}
}
// The newest held save was handled; any older ones stay in this browser's recovery store instead of being dropped.
async function markDraftsRecovered(handled){
 for(const draft of recoveredDrafts){
  if(draft!==handled)await durablePutRecord({...draft,id:'cloud-recovery-'+draft.id});
  await durablePutRecord({...draft,payload:null,request:null,recovered:true});
 }
 recoveredDrafts=[];
}
async function preserveConflict(){
 const payload=queue.snapshot()||shared(canonicalStoragePayload(db));
 await durablePutRecord({id:'cloud-recovery-'+Date.now(),payload,baseRevision:queue.revision,owner:session?.user?.id||null,savedAt:new Date().toISOString()});
 for(const draft of recoveredDrafts){
  await durablePutRecord({...draft,id:'cloud-recovery-'+draft.id});
  await durablePutRecord({...draft,payload:null,request:null,recovered:true});
 }
 recoveredDrafts=[];
}
function downloadPending(){
 const payload=queue.snapshot();if(!payload)return;
 const blob=new Blob([JSON.stringify({format:'hello-division-dashboard',schemaVersion:1,sourceApp:'Hello Division G cloud recovery',exportedAt:new Date().toISOString(),data:{...payload,ui:db.ui||{}}},null,2)],{type:'application/json'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='hello-division-g-unsynced-edits.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
async function apply(row){
 applying=true;
 try{
  const ui=db?.ui||{};
  db=prepareDashboardData({...structuredClone(row.payload),ui},{allowLegacyPromotion:false});
  await baseSave(JSON.stringify(canonicalStoragePayload(db)),canonicalStoragePayload(db),{allowEmpty:false});
  normalizeDashboardRoleState();applyDashboardUser();render();
 }finally{applying=false;}
 // The meeting sync (deployment/hosted-meetings.js) re-applies saved meetings over an older shared copy.
 for(const hook of cloud.afterRemoteApply){try{hook();}catch(_){}}
}
/* Temporary access (deployment/schema/010): a leader whose division is still being set up sees its status
   (clubs and areas loaded, members imported or not) instead of "no access". Counts only; built with textContent. */
const ROLE_LABELS={maintainer:'Maintainer',district_director:'District Director',pqd:'Program Quality Director',cgd:'Club Growth Director',
 am:'Administration Manager',prm:'Public Relations Manager',fm:'Finance Manager',lm:'Logistics Manager',alignment_chair:'Alignment Chair',
 division_director:'Division Director',division_council:'Division Council',area_director:'Area Director',club_president:'Club President',club_vpe:'VP Education',
 club_vpm:'VP Membership',club_vppr:'VP Public Relations',club_secretary:'Club Secretary',club_treasurer:'Club Treasurer',club_saa:'Sergeant at Arms'};
function showDivisionSetup(ctx){
 ctx=ctx||{};
 const card=el('hdg-cloud-gate').querySelector('.hdg-auth-card');
 const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
 card.replaceChildren();
 card.classList.add('hdg-setup-card');
 card.append(node('small','HELLO DISTRICT 87'),node('h1','Hello'+(ctx.name?' '+String(ctx.name).slice(0,40):'')+'!'));
 const roles=(ctx.roles||[]).filter(r=>r.role!=='maintainer').map(r=>(r.title||ROLE_LABELS[r.role]||r.role)+(r.scope&&!/^(87|system)$/.test(r.scope)?' '+r.scope:''));
 if(roles.length)card.append(node('p',roles.join(' · ')+(ctx.provisional?' (temporary access)':''),'hdg-setup-roles'));
 card.append(node('p','Your division is being set up in Hello Division G. Club information is ready; members and club officers are imported next.'));
 for(const d of ctx.divisions||[]){
  const box=node('section',null,'hdg-setup-division');
  box.append(node('h2',d.name||('Division '+d.code)));
  const list=node('ul');
  list.append(node('li',`${d.clubs} clubs in ${d.areas} areas loaded`));
  list.append(node('li',d.members>0?`${d.members} members imported`:'Members and club officers: import first'));
  box.append(list);card.append(box);
 }
 if(!(ctx.divisions||[]).length)card.append(node('p','No division is linked to your role yet. Contact the maintainer.'));
 card.append(node('p','You will get the full app for your division once its member and officer lists are imported.','hdg-small'));
 const out=node('button','Sign out','hdg-main-action');out.type='button';
 out.onclick=async()=>{try{await request('/auth/v1/logout?scope=local',{});}catch(_){}setSession(null);location.reload();};
 card.append(out);
 el('hdg-cloud-gate').hidden=false;
}
function privacyRpc(name, args={}){
 // The protected app and launcher share the same session. Use its latest refresh token.
 session=storedSession()||session;
 return request('/rest/v1/rpc/'+name,args);
}
function mountPrivacy(){
 if(global.HDGPrivacy)global.HDGPrivacy.mount(privacyRpc,cloud.signOutMember).catch(error=>{
  const result=el('hdg-privacy-settings')?.querySelector('[role=status]');
  if(result)result.textContent=error.message;
 });
}
async function connect(){
 if(global.HDG_ENTRY_LOADER){
  if(!timing.t0)timing.t0=performance.now();
  opening.show(displayName());
  // Speed plan stage 1: the checks run together, and the leader app starts downloading as soon as the current release
  // is known. Storage still serves the file only to approved leaders; nothing opens before the checks and the privacy
  // notice are done.
  const relP=request('/rest/v1/rpc/hdg_current_release',{}).catch(()=>null);
  const modeP=request('/rest/v1/rpc/hdg_access_mode',{});modeP.catch(()=>{});
  let downloadStart=0;
  const appP=relP.then(async rel=>{
   if(!rel||rel.channel!=='community')return null;
   const app=await currentAppFile('community','v776-community.html',rel);
   downloadStart=performance.now();
   const html=await fetchAppHtml(app.file,appProgress('Opening Hello Division G…'));
   return {app,html};
  });
  appP.catch(()=>{});
  if(global.HDGPrivacy)await global.HDGPrivacy.review(privacyRpc,cloud.signOutMember);
  const mode=await modeP;mark('access');
  if(mode==='member'){
   opening.step('access','done');
   const [data,rel]=await Promise.all([request('/rest/v1/rpc/hdg_member_community',{}),relP]);
   await showMemberCommunity(data,rel);
   return;
  }
  if(mode==='setup'){opening.hide();if(await openDivisionApp())return;showDivisionSetup(await request('/rest/v1/rpc/hdg_my_context',{}));mountPrivacy();return;}
  if(mode!=='leader'){opening.hide();mountPrivacy();throw new Error('Your verified email is not matched to an active membership. Use the email on your Toastmasters record or contact your club.');}
  const [,got]=await Promise.all([readState(),appP]);
  opening.step('access','done');
  let app,html;
  if(got){({app,html}=got);}
  else{
   app=await currentAppFile('community','v776-community.html');
   downloadStart=performance.now();
   html=await fetchAppHtml(app.file,appProgress('Opening Hello Division G…'));
  }
  mark('download');timing.marks.download_ms=Math.round(performance.now()-downloadStart);
  opening.step('download','done');opening.step('open','now');
  if(!html.includes('hdg-cloud-adapter')||!html.includes('window.__HDG_APP_RELEASE__="'+app.release+'";'))throw new Error('The protected app file is not a connected '+app.release.replace('-community','')+' build.');
  global.HDG_ENTRY_LOADER=false;
  const connectedHtml=useCurrentBackend(html);
  // The app calls this when its data is open (speed_build.py adds the call); the note is sent then.
  global.HDGAppReady=()=>sendTiming(app.release);
  timing.marks.app_mb=Math.round(html.length/104857.6)/10;
  document.open();document.write(connectedHtml);document.close();
  mountPrivacy();
  return;
 }
 const row=await readState();
 const access=await request('/rest/v1/hdg_officer_access?division_code=eq.G&select=app_role');
 el('hdg-admin').hidden=!access.some(a=>a.app_role==='administrator');
 // Only initialize the new, separate cloud cache after approval is verified.
 if(!localReady){
  await initializeDurableStorage();
  await waitForDurableSave();
  localReady=true;
 }
 const idb=await durableOpenDb();
 const records=await new Promise((resolve,reject)=>{const req=idb.transaction(DURABLE_STORE,'readonly').objectStore(DURABLE_STORE).getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
 recoveredDrafts=records.filter(record=>record.id.startsWith('cloud-pending')&&record.id!==pendingId&&record.owner===session.user.id&&!record.recovered&&(record.payload||record.request));
 recoveredDrafts.sort((a,b)=>String(b.savedAt||'').localeCompare(String(a.savedAt||'')));
 const saved=recoveredDrafts[0];
 let draft=saved?.owner===session.user.id?(saved.payload||saved.request?.payload||null):null;
 // v662: a held-back save no longer blocks syncing when nothing needs choosing.
 //  - Same as the shared version: it already arrived, so it is simply cleared.
 //  - Made on the shared revision nobody has changed since: it is shown and sent automatically.
 //  - Only when someone else saved in between does the person choose (download, or keep in recovery).
 if(draft&&sameContent(draft,row.payload)){
  await markDraftsRecovered(saved);draft=null;
 }else if(draft&&Number(saved.baseRevision)===Number(row.revision)){
  await apply({...row,payload:draft});
  queue.reset(row.revision,canonicalStoragePayload(db));
  queue.baseline=signature(row.payload);queue.pending=shared(canonicalStoragePayload(db));
  await markDraftsRecovered(saved);await persistPending(queue.pending);
  ready=true;document.body.classList.add('hdg-authorized');el('hdg-cloud-gate').hidden=true;
  setStorageBootGate(false);
  showStatus('Sending unsynced edits from your last session…');
  await queue.flush();
  return;
 }
 await apply(row);queue.reset(row.revision,canonicalStoragePayload(db));
 if(draft){
  queue.revision=Number(saved.baseRevision)||row.revision;
  queue.pending=saved.payload||null;queue.inflight=saved.request||null;
  // Keep the current central snapshot visible; do not replay pending edits into it.
  queue.conflict=true;el('hdg-conflict').hidden=false;
  showStatus('Recovered unsynced edits. Download them or load the shared version.','conflict');
 }else showStatus('Synced · revision '+row.revision);
 ready=true;document.body.classList.add('hdg-authorized');el('hdg-cloud-gate').hidden=true;
 setStorageBootGate(false);
}
async function poll(){
 if(!ready||polling||queue.saving||queue.conflict||queue.pending||queue.inflight||DURABLE_STORAGE.pendingJob||DURABLE_STORAGE.commitRunning)return;
 polling=true;
 try{const row=await readState();
  // An edit can start while the network request is in flight.
  if(queue.saving||queue.pending||queue.inflight||DURABLE_STORAGE.pendingJob||DURABLE_STORAGE.commitRunning||signature(canonicalStoragePayload(db))!==queue.baseline)return;
  if(row.revision!==queue.revision){await apply(row);queue.reset(row.revision,canonicalStoragePayload(db));showStatus('Synced · revision '+row.revision);}}
 catch(error){showStatus(error.message,error.status===401||error.status===403?'auth':'offline');}
 finally{polling=false;}
}
cloud.boot=async function(){
 mount();
 if(!global.HDG_ENTRY_LOADER){
  const locks=global.navigator?.locks;
  baseSave=serializeCacheWrites(durableCommitRaw,locks?job=>locks.request('hdg-shared-cache',job):undefined);
  durableCommitRaw=async function(raw,payload,options){
   const shouldSync=ready&&!applying;
   const result=await baseSave(raw,payload,options);
   if(shouldSync&&ready&&!applying){await queue.enqueue(payload);clearTimeout(cloud.saveTimer);cloud.saveTimer=setTimeout(()=>queue.flush(),700);}
   return result;
  };
 }
 try{
  session=global.HDG_ENTRY_LOADER?storedSession():JSON.parse(sessionStorage.getItem(sessionKey)||'null');
  if(global.HDG_ENTRY_LOADER&&session&&!sessionStorage.getItem(sessionKey)){timing.visit='kept';setSession(session);}
  else if(global.HDG_ENTRY_LOADER&&session)timing.visit='refresh';
  if(global.HDG_ENTRY_LOADER&&session&&!timing.t0)timing.t0=performance.now();
  const fragment=new URLSearchParams(location.hash.slice(1));
  if(fragment.has('error_description')){el('hdg-auth-message').textContent=fragment.get('error_description');history.replaceState({},'',location.pathname+location.search);}
  if(fragment.has('access_token')){
   timing.t0=performance.now();timing.visit='link';
   setSession({access_token:fragment.get('access_token'),refresh_token:fragment.get('refresh_token'),expires_in:Number(fragment.get('expires_in'))||3600});
   history.replaceState({},'',location.pathname+location.search);
  }
  if(session&&global.HDG_ENTRY_LOADER&&fragment.get('type')!=='recovery'&&!sessionStorage.getItem(recoveryKey))opening.show(displayName());
  if(session){if(!session.user){session.user=await request('/auth/v1/user');setSession(session);}if(fragment.get('type')==='recovery'||sessionStorage.getItem(recoveryKey))showPasswordRecovery();else await connect();}
 }
 catch(error){opening.hide();if(timing.visit==='kept'&&[400,401,403].includes(error.status))setSession(null);el('hdg-auth-message').textContent=error.message;}
 setInterval(async()=>{await queue.flush();await poll();},30000);
 window.addEventListener('online',async()=>{await queue.flush();await poll();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll();});
 window.addEventListener('beforeunload',event=>{if(queue.snapshot()){event.preventDefault();event.returnValue='Local changes have not synced.';}});
};
})(typeof window!=='undefined'?window:globalThis);
