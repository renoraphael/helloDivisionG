/* v737: dismissed team members stay dismissed; photos for the team (transparent PNGs keep their transparency) */
(function(){
 'use strict';
 const ROLE_DIV='division-director',ROLE_AREA='area-director';
 const db_=()=>{db.database=db.database||{};return db.database;};
 const dismissed=()=>{const d=db_();if(!Array.isArray(d.leadershipDismissed))d.leadershipDismissed=[];return d.leadershipDismissed;};
 const photos=()=>{const d=db_();if(!d.leaderPhotos||typeof d.leaderPhotos!=='object'||Array.isArray(d.leaderPhotos))d.leaderPhotos={};return d.leaderPhotos;};
 const canon=n=>{const raw=String(n||'').trim();try{if(typeof resolveMemberIdentity==='function'){const h=resolveMemberIdentity(raw);if(h&&h.canonicalName)return String(h.canonicalName).trim();}}catch(_){}return raw;};
 const keyOf=n=>normalized(canon(n));
 const sameKey=(d,r)=>d.scopeType===r.scopeType&&d.scope===r.scope&&d.roleKey===normalized(r.role)&&d.nameKey===normalized(r.name);

 /* ---- dismissal: remember it, so the built-in seed lists do not bring the person back ---- */
 window.removeLeadershipTeamMember=function(id){
  const u=activeDashboardUser(),scope=leadershipScopeForUser(u);if(!scope)return;
  const rows=ensureLeadershipTeams(),row=rows.find(x=>x.id===id);if(!row)return;
  if(row.scopeType!==scope.scopeType||row.scope!==scope.scope)return;
  if(!confirm(`Remove ${row.name} from your leadership team?`))return;
  const list=dismissed();
  if(!list.some(d=>sameKey(d,row)))list.push({scopeType:row.scopeType,scope:row.scope,roleKey:normalized(row.role),nameKey:normalized(row.name),at:new Date().toISOString(),by:u.id});
  db.database.leadershipTeams=rows.filter(x=>x.id!==id);
  saveData();
  try{renderCommunityCouncil();}catch(_){}
 };
 /* appointing the same person and role again clears the dismissal */
 const baseAppoint=window.appointLeadershipTeamMember;
 window.appointLeadershipTeamMember=function(event){
  const before=new Set(ensureLeadershipTeams().map(x=>x.id));
  const out=baseAppoint.apply(this,arguments);
  const added=(db.database.leadershipTeams||[]).filter(x=>!before.has(x.id));
  if(added.length){
   const list=dismissed(),keep=list.filter(d=>!added.some(r=>sameKey(d,r)));
   if(keep.length!==list.length){db.database.leadershipDismissed=keep;saveData();try{renderCommunityCouncil();}catch(_){}}
  }
  return out;
 };

 /* ---- photos ---- */
 /* Starting photos (preloaded when the build is made with a photo folder) are defaults, like the cabinet seeds:
    an uploaded photo overrides one, "Remove photo" on one is remembered, and a dismissed person's default is not shown. */
 const defaults=()=>window.__hdgDefaultPhotos||{};
 const removed=()=>{const d=db_();if(!Array.isArray(d.leaderPhotosRemoved))d.leaderPhotosRemoved=[];return d.leaderPhotosRemoved;};
 const defaultFor=n=>{const d=defaults();return d[normalized(n)]||d[keyOf(n)]||null;};
 window.hdgLeaderPhoto=function(name){
  const k=keyOf(name),up=photos()[k];
  if(up&&up.dataUrl)return up;
  const def=defaultFor(name);if(!def)return null;
  const raw=normalized(name);
  if(removed().some(r=>r.nameKey===k||r.nameKey===raw))return null;
  const gone=dismissed().some(d=>d.nameKey===k||d.nameKey===raw);
  if(gone&&!(db_().leadershipTeams||[]).some(r=>normalized(r.name)===raw))return null;
  return {dataUrl:def,alpha:false,isDefault:true};
 };
 function canEditPhoto(scopeType,scope){
  const u=activeDashboardUser();
  if(u.role===ROLE_DIV)return scopeType==='division'||scopeType==='area';
  if(u.role===ROLE_AREA)return scopeType==='area'&&scope===u.area;
  return false;
 }
 const letter=n=>esc(String(n||'?').trim().charAt(0).toUpperCase()||'?');
 const avatarInner=n=>{const p=hdgLeaderPhoto(n);return p?`<img class="hdg-ph ${p.alpha?'alpha':'solid'}" alt="" src="${p.dataUrl}">`:letter(n);};
 const avatarHTML=(n,cls,st,sc)=>{
  const p=hdgLeaderPhoto(n),cam=canEditPhoto(st,sc)?`<button type="button" class="hdg-cam" title="${p?'Change or remove photo':'Add photo'}" aria-label="${p?'Change or remove':'Add'} photo for ${esc(n)}" data-n="${esc(n)}" data-st="${esc(st)}" data-sc="${esc(sc)}" onclick="hdgPhotoDialog(this)"><svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M9 3 7.2 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9zm3 5.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"/></svg></button>`:'';
  return `<span class="hdg-av-wrap"><span class="${cls}${p?' has-photo':''}">${avatarInner(n)}</span>${cam}</span>`;
 };
 window.leadershipTeamCards=function(rows,{editable=false}={}){
  if(!rows.length)return '<div class="leadership-team-empty">No support team appointed yet.</div>';
  return `<div class="leadership-team-list">${rows.map(x=>`<div class="leadership-team-person">${avatarHTML(x.name,'community-council-avatar hdg-av-sm',x.scopeType,x.scope)}<div class="hdg-tp-text"><span>${esc(x.role)}</span><strong>${esc(x.name)}</strong></div>${editable?`<button class="leadership-dismiss-btn" type="button" title="Dismiss appointment" aria-label="Dismiss ${esc(x.name)} from ${esc(x.role)}" onclick="removeLeadershipTeamMember('${esc(x.id)}')">Dismiss</button>`:''}</div>`).join('')}</div>`;
 };
 window.leadershipDirectorCard=function(scopeType,scope,title,name,sub){
  const team=leadershipTeamRows(scopeType,scope);
  const u=activeDashboardUser();
  const canEditDirector=scopeType==='area'&&u.role===ROLE_DIV;
  const actions=scopeType==='area'?`<div class="leadership-director-actions"><span class="leadership-elected-note">Elected position · cannot dismiss</span>${canEditDirector?`<button class="btn ghost" type="button" onclick="updateAreaDirectorRecord('${esc(scope)}')">Update record</button>`:''}</div>`:'';
  return `<div class="leadership-director-card"><div class="leadership-director-main">${avatarHTML(name||'?','community-council-avatar',scopeType,scope)}<div><span>${esc(title)}</span><strong>${esc(name||'Not assigned')}</strong><small>${esc(sub||'')}</small></div>${actions}</div>${leadershipTeamCards(team,{editable:false})}</div>`;
 };

 window.leadershipFormerDivisionHTML=function(){
  const rows=ensureLeadershipTeams().filter(x=>x.scopeType==='past-division'&&x.scope==='N');
  if(!rows.length)return '';
  return `<div class="leadership-former-wrap"><div class="leadership-former-label"><div><span>LEADERSHIP CONTINUITY</span><strong>Previous division leadership</strong></div><small>Shown separately from the active Division G cabinet</small></div>${rows.map(x=>`<div class="leadership-former-person"><span class="community-council-avatar${hdgLeaderPhoto(x.name)?' has-photo':''}">${avatarInner(x.name)}</span><div><span>${esc(x.role)}</span><strong>${esc(x.name)}</strong></div></div>`).join('')}</div>`;
 };

 /* ---- the upload dialog ---- */
 let dlg,opener,pending=null,target=null;
 function build(){
  if(dlg)return dlg;
  dlg=document.createElement('div');dlg.id='hdgPhotoDlg';dlg.className='hdg-photo-dlg';dlg.hidden=true;dlg.setAttribute('role','dialog');dlg.setAttribute('aria-modal','true');dlg.setAttribute('aria-labelledby','hdgPhotoT');
  dlg.innerHTML=`<div class="hdg-photo-card"><h3 id="hdgPhotoT">Photo</h3><div class="hdg-photo-prev"><span class="community-council-avatar hdg-av-lg" id="hdgPhotoPrev"></span></div><p class="hdg-photo-note">PNG, JPG or WebP, up to 8 MB. A transparent PNG keeps its transparency and sits on the circle colour; other photos fill the circle.</p><input type="file" id="hdgPhotoFile" accept="image/png,image/jpeg,image/webp" aria-label="Choose a photo"><div id="hdgPhotoMsg" class="hdg-photo-msg" role="status" aria-live="polite"></div><div class="hdg-photo-actions"><button type="button" class="btn primary" id="hdgPhotoSave" disabled>Save photo</button><button type="button" class="btn ghost" id="hdgPhotoRemove">Remove photo</button><button type="button" class="btn ghost" id="hdgPhotoCancel">Cancel</button></div></div>`;
  document.body.appendChild(dlg);
  dlg.addEventListener('keydown',e=>{
   if(e.key==='Escape'){e.preventDefault();close();return;}
   if(e.key==='Tab'){const f=[...dlg.querySelectorAll('input,button')].filter(x=>!x.disabled&&x.offsetParent!==null);if(!f.length)return;const a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}}
  });
  dlg.addEventListener('mousedown',e=>{if(e.target===dlg)close();});
  dlg.querySelector('#hdgPhotoCancel').onclick=close;
  dlg.querySelector('#hdgPhotoFile').onchange=onFile;
  dlg.querySelector('#hdgPhotoSave').onclick=save;
  dlg.querySelector('#hdgPhotoRemove').onclick=remove;
  return dlg;
 }
 function msg(t,bad){const m=dlg.querySelector('#hdgPhotoMsg');m.textContent=t||'';m.classList.toggle('bad',!!bad);}
 function preview(){
  const p=dlg.querySelector('#hdgPhotoPrev'),src=pending||hdgLeaderPhoto(target.name);
  p.className='community-council-avatar hdg-av-lg'+(src?' has-photo':'');
  p.innerHTML=src?`<img class="hdg-ph ${src.alpha?'alpha':'solid'}" alt="Preview" src="${src.dataUrl}">`:letter(target.name);
 }
 window.hdgPhotoDialog=function(btn){
  build();opener=btn;pending=null;
  target={name:btn.dataset.n,st:btn.dataset.st,sc:btn.dataset.sc};
  if(!canEditPhoto(target.st,target.sc))return;
  dlg.querySelector('#hdgPhotoT').textContent='Photo for '+target.name;
  dlg.querySelector('#hdgPhotoFile').value='';
  dlg.querySelector('#hdgPhotoSave').disabled=true;
  dlg.querySelector('#hdgPhotoRemove').hidden=!hdgLeaderPhoto(target.name);
  msg('');preview();dlg.hidden=false;
  dlg.querySelector('#hdgPhotoFile').focus();
 };
 function close(){if(!dlg)return;dlg.hidden=true;pending=null;if(opener&&document.contains(opener))opener.focus();}
 /* decode in a canvas; never JPEG-encode or flatten: the result is a PNG, alpha kept */
 async function decode(file){
  const url=URL.createObjectURL(file),img=new Image();img.src=url;
  try{await img.decode();}finally{URL.revokeObjectURL(url);}
  return img;
 }
 function paint(img,max,square){
  const sw=img.naturalWidth,sh=img.naturalHeight;
  if(square){const s=Math.min(sw,sh),t=Math.max(1,Math.min(max,s)),c=document.createElement('canvas');c.width=c.height=t;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(img,(sw-s)/2,(sh-s)/2,s,s,0,0,t,t);return c;}
  const k=Math.min(1,max/Math.max(sw,sh)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(sw*k));c.height=Math.max(1,Math.round(sh*k));const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(img,0,0,c.width,c.height);return c;
 }
 const hasAlpha=c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=3;i<d.length;i+=4)if(d[i]<250)return true;return false;};
 const bytesOf=u=>Math.round((u.length-u.indexOf(',')-1)*3/4);
 async function process(file){
  if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw new Error('Choose a PNG, JPG or WebP image.');
  if(file.size>8*1024*1024)throw new Error('That image is larger than 8 MB.');
  const img=await decode(file);
  let out=null;
  for(const max of [256,192,128]){
   let c=paint(img,max,false),alpha=hasAlpha(c);
   if(!alpha)c=paint(img,max,true); /* an opaque photo fills the circle, so keep the centre square */
   const dataUrl=c.toDataURL('image/png');
   out={dataUrl,alpha,w:c.width,h:c.height,bytes:bytesOf(dataUrl)};
   if(out.bytes<=120*1024)break;
  }
  return out;
 }
 async function onFile(e){
  const f=e.target.files&&e.target.files[0];pending=null;dlg.querySelector('#hdgPhotoSave').disabled=true;
  if(!f){msg('');preview();return;}
  msg('Reading the image…');
  try{pending=await process(f);msg(`${pending.alpha?'Transparent PNG':'Photo'} · ${pending.w}×${pending.h} · ${Math.round(pending.bytes/1024)} KB. Check the preview, then save.`);dlg.querySelector('#hdgPhotoSave').disabled=false;}
  catch(err){msg(err&&err.message?err.message:'That image could not be read.',true);}
  preview();
 }
 function save(){
  if(!pending||!canEditPhoto(target.st,target.sc))return;
  const u=activeDashboardUser();
  photos()[keyOf(target.name)]={dataUrl:pending.dataUrl,alpha:pending.alpha,w:pending.w,h:pending.h,bytes:pending.bytes,updatedAt:new Date().toISOString(),by:u.id};
  db.database.leaderPhotosRemoved=removed().filter(r=>r.nameKey!==keyOf(target.name)&&r.nameKey!==normalized(target.name));
  saveData();try{renderCommunityCouncil();}catch(_){}
  close();
 }
 function remove(){
  if(!canEditPhoto(target.st,target.sc))return;
  delete photos()[keyOf(target.name)];
  if(defaultFor(target.name)&&!removed().some(r=>r.nameKey===keyOf(target.name)))removed().push({nameKey:keyOf(target.name),at:new Date().toISOString(),by:activeDashboardUser().id});
  saveData();try{renderCommunityCouncil();}catch(_){}
  close();
 }
 try{renderCommunityCouncil();}catch(_){}
})();
