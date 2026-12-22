/* v742: the top-bar name chip opens a standard account menu (profile, settings, sign out). "Preview dashboard as…" is a beta tool that exists only in the offline file (Settings > Beta testing). */
(function(){
 'use strict';
 const BETA=/*V742_BETA*/false;
 const $=id=>document.getElementById(id);
 const esc2=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const isMemberBuild=()=>!!window.HDG_MEMBER_V632_DATA||!!window.HDG_MEMBER_V632_CONTEXT;

 /* ---- who is signed in (live builds only): display name and email from the sign-in session; nothing is written ---- */
 function session(){
  try{for(let i=0;i<sessionStorage.length;i++){const k=sessionStorage.key(i);if(k&&k.indexOf('hdg.cloud.session.v1')===0){const s=JSON.parse(sessionStorage.getItem(k)||'null');if(s&&s.user)return s.user;}}}catch(_){}
  return null;
 }
 const signOutBtn=()=>$('hdgToolbarSignOut')||$('hdgMemberSignOut')||$('hdg-signout');
 const goTab=t=>{const l=document.querySelector('.nav-link[data-tab="'+t+'"]');if(l){l.click();return true;}location.hash='#'+t;return false;};

 /* ---- who is this account? (live builds) The signed-in email is matched, case-insensitive and trimmed, against the emails stored
    for the Division Director and each Area Director. A match opens that person's dashboard, locked (no switcher). No match: the Division view. ---- */
 const norm=x=>String(x||'').trim().toLowerCase();
 const mails=v=>String(v||'').split(/[;,\s]+/).map(norm).filter(e=>/^[^@\s]+@[^@\s]+$/.test(e));
 function emailsOf(u){
  const out=new Set();
  try{
   const rec=(db.memberRecords||[]),h=typeof resolveMemberIdentity==='function'?resolveMemberIdentity(u.name):null;
   const nm=[norm(u.name),h&&norm(h.canonicalName)].filter(Boolean);
   rec.forEach(m=>{if((h&&((h.key&&m.key===h.key)||(h.memberId&&m.memberId===h.memberId)))||nm.includes(norm(m.name)))mails(m.email).forEach(e=>out.add(e));});
   /* an email typed straight into the leadership data counts too */
   const flat=o=>Object.entries(o||{}).forEach(([k,v])=>{if(/mail/i.test(k))mails(v).forEach(e=>out.add(e));});
   if(u.role==='area-director')(db.areas||[]).filter(a=>a.code===u.area).forEach(flat);
   else if(u.role==='division-director')flat(db.settings&&{divisionDirectorEmail:db.settings.divisionDirectorEmail,email:db.settings.divisionDirectorEmail});
   (db.database&&db.database.leadershipTeams||[]).filter(t=>norm(t.name)===norm(u.name)&&((u.role==='area-director'&&t.scope===u.area)||u.role==='division-director'))
    .forEach(t=>{if(/director$/i.test(String(t.role||'')))flat(t);});
  }catch(_){}
  return out;
 }
 function resolveLeader(email,fallbackName){
  const e=norm(email),users=dashboardUserCatalog();
  if(e)for(const u of Object.values(users)){if(u.role==='member')continue;if(emailsOf(u).has(e))return {name:u.name,role:u.label,area:u.area||'',id:u.id,matched:true};}
  const local=e?e.split('@')[0]:'';
  return {name:(fallbackName||'').trim()||local||'Leader',role:'Leader',area:'',id:'division',matched:false};
 }
 /* side-effect-free test hook */
 window.__hdgResolveLeader=function(email){const r=resolveLeader(email,'');return {name:r.name,role:r.role,area:r.area};};
 const realSwitch=window.switchDashboardUser;
 let live=!BETA&&typeof realSwitch==='function';
 const liveIdentity=()=>{const s=session();return resolveLeader(s&&s.email,metaName(s));};
 function metaName(s){const m=s&&s.user_metadata&&typeof s.user_metadata.display_name==='string'?s.user_metadata.display_name.replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,60):'';return m;}
 function lockIdentity(){
  if(!live||isMemberBuild()||typeof db==='undefined'||!db||!db.ui)return;
  const id=liveIdentity().id;
  if(db.ui.activeDashboardUser!==id&&dashboardUserCatalog()[id]){try{realSwitch(id);}catch(_){}}
  paintChip();
 }
 function paintChip(){
  if(!live||isMemberBuild())return;
  const r=liveIdentity();
  if($('userDisplayName'))$('userDisplayName').textContent=r.name;
  if($('userDisplayRole'))$('userDisplayRole').textContent=r.role;
  if($('userAvatar')&&!$('userAvatar').querySelector('img'))$('userAvatar').textContent=(r.name||'?').trim().charAt(0).toUpperCase();
 }
 if(live){
  window.switchDashboardUser=function(){};   /* no switcher in a live build */
  const oldNorm=window.normalizeDashboardRoleState;
  if(typeof oldNorm==='function')window.normalizeDashboardRoleState=function(){
   if(!isMemberBuild()&&typeof db!=='undefined'&&db&&db.ui)db.ui.activeDashboardUser=liveIdentity().id;
   return oldNorm.apply(this,arguments);
  };
  const oldApply=window.applyDashboardUser;
  if(typeof oldApply==='function')window.applyDashboardUser=function(){const r=oldApply.apply(this,arguments);paintChip();return r;};
 }

 /* ---- menu ---- */
 function me(){
  const u=activeDashboardUser(),s=session(),email=s&&typeof s.email==='string'?s.email:'';
  if(live&&!isMemberBuild()){
   const r=liveIdentity();let photo=null;try{photo=typeof hdgLeaderPhoto==='function'&&r.matched?hdgLeaderPhoto(r.name):null;}catch(_){}
   return {u,name:r.name,role:r.role,email,photo};
  }
  const meta=metaName(s);
  let photo=null;try{photo=typeof hdgLeaderPhoto==='function'?hdgLeaderPhoto(u.name):null;}catch(_){}
  return {u,name:(!BETA&&meta)||u.name,role:u.label,email,photo};
 }
 const canSettings=u=>u.role==='division-director'&&!!document.querySelector('.nav-link[data-tab="settings"]');
 function buildMenu(){
  const menu=document.querySelector('#userSwitcher .user-switcher-menu');if(!menu)return;
  const m=me(),u=m.u;
  const av=m.photo&&m.photo.dataUrl?'<img alt="" src="'+m.photo.dataUrl+'">':esc2((m.name||'?').trim().charAt(0).toUpperCase());
  const items=[];
  items.push('<button type="button" role="menuitem" class="v742-item" data-v742="profile"><span class="v742-ic" aria-hidden="true">'+IC.user+'</span><span><b>Profile</b><small>Your leadership card and photo</small></span></button>');
  if(canSettings(u))items.push('<button type="button" role="menuitem" class="v742-item" data-v742="settings"><span class="v742-ic" aria-hidden="true">'+IC.gear+'</span><span><b>Settings</b><small>Preferences and sync</small></span></button>');
  if(BETA&&u.id!=='division')items.push('<button type="button" role="menuitem" class="v742-item" data-v742="back"><span class="v742-ic" aria-hidden="true">'+IC.back+'</span><span><b>Back to my own view</b><small>Ends the beta preview</small></span></button>');
  const out=signOutBtn();
  const tail=out?'<div class="v742-sep" role="separator"></div><button type="button" role="menuitem" class="v742-item v742-out" data-v742="signout"><span class="v742-ic" aria-hidden="true">'+IC.out+'</span><span><b>Sign out</b></span></button>':'';
  menu.setAttribute('role','menu');menu.setAttribute('aria-label','Account');
  menu.innerHTML='<div class="v742-head" role="presentation"><span class="v742-av">'+av+'</span><span class="v742-who"><strong>'+esc2(m.name)+'</strong><small>'+esc2(m.role)+'</small><small class="v742-mail">'+(m.email?esc2(m.email):(BETA&&u.id!=='division'?'Beta preview':'Working offline'))+'</small></span></div><div class="v742-sep" role="separator"></div>'+items.join('')+tail;
 }
 const IC={
  user:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>',
  gear:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  out:'<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>',
  back:'<svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/></svg>'
 };
 window.renderUserSwitcherChoices=function(){buildMenu();};

 function isOpen(){const d=$('userSwitcher');return !!d&&d.hasAttribute('open');}
 function setOpen(on,focusItem){
  const d=$('userSwitcher');if(!d)return;
  const sum=d.querySelector('summary');
  if(on){buildMenu();d.setAttribute('open','');const mn=d.querySelector('.user-switcher-menu');if(mn&&sum&&matchMedia('(max-width:760px)').matches)mn.style.top=Math.round(sum.getBoundingClientRect().bottom+8)+'px';}else d.removeAttribute('open');
  if(sum)sum.setAttribute('aria-expanded',on?'true':'false');
  if(on&&focusItem){const f=d.querySelector('.v742-item');if(f)f.focus();}
  if(!on&&focusItem&&sum)sum.focus();
 }
 function act(a){
  setOpen(false,false);
  if(a==='profile'){goTab('community');setTimeout(()=>{try{showCommunityPanel('council');}catch(_){}},60);}
  else if(a==='settings')goTab('settings');
  else if(a==='back'&&BETA&&typeof switchDashboardUser==='function')switchDashboardUser('division');
  else if(a==='signout'){const b=signOutBtn();if(b)b.click();}
 }
 function init(){
  const d=$('userSwitcher');if(!d||d.dataset.v742)return;d.dataset.v742='1';
  const sum=d.querySelector('summary');
  if(sum){
   sum.onclick=null;sum.removeAttribute('aria-disabled');sum.tabIndex=0;sum.setAttribute('role','button');sum.setAttribute('aria-haspopup','menu');sum.setAttribute('aria-expanded','false');sum.setAttribute('aria-label','Account menu');sum.title='Account';
   sum.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();setOpen(!isOpen(),false);});
   sum.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();setOpen(true,true);}});
  }
  d.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-v742]');if(b)act(b.dataset.v742);});
  d.addEventListener('keydown',e=>{
   const items=[...d.querySelectorAll('.v742-item')],i=items.indexOf(document.activeElement);
   if(e.key==='Escape'&&isOpen()){e.preventDefault();e.stopPropagation();setOpen(false,true);}
   else if(i>=0&&e.key==='ArrowDown'){e.preventDefault();items[(i+1)%items.length].focus();}
   else if(i>=0&&e.key==='ArrowUp'){e.preventDefault();items[(i-1+items.length)%items.length].focus();}
   else if(i>=0&&e.key==='Home'){e.preventDefault();items[0].focus();}
   else if(i>=0&&e.key==='End'){e.preventDefault();items[items.length-1].focus();}
   else if(i>=0&&e.key==='Tab'){setOpen(false,false);}
  },true);
  document.addEventListener('click',e=>{if(isOpen()&&!d.contains(e.target))setOpen(false,false);},true);
  buildMenu();
 }

 /* ---- offline file only: Settings > Beta testing > Preview dashboard as… ---- */
 function betaCard(){
  if(!BETA)return;
  const s=$('settings');if(!s||$('v742Beta'))return;
  const users=dashboardUserCatalog(),cur=activeDashboardUser().id;
  const c=document.createElement('div');c.id='v742Beta';c.className='v742-beta';
  c.innerHTML='<h3>Beta testing</h3><p>Only in this offline file, for testing. Looks at the dashboard the way another team member would see it. It is not available on the live site.</p><label for="v742As">Preview dashboard as…</label><select id="v742As">'
   +Object.values(users).map(x=>'<option value="'+esc2(x.id)+'"'+(x.id===cur?' selected':'')+'>'+esc2(x.role==='member'?x.name+' (member view)':x.name+' · '+x.label)+'</option>').join('')+'</select>';
  s.appendChild(c);
  $('v742As').onchange=function(){switchDashboardUser(this.value);};
 }
 if(BETA){
  const old=window.applyDashboardUser;
  if(typeof old==='function')window.applyDashboardUser=function(){const r=old.apply(this,arguments);const b=$('v742Beta');if(b)b.remove();betaCard();return r;};
 }

 function start(){
  init();betaCard();
  /* identity follows the signed-in account, never saved state or the URL; re-checked while the account's data loads */
  lockIdentity();
  if(live){let n=0;const t=setInterval(()=>{lockIdentity();if(++n>40)clearInterval(t);},750);try{if(window.HDGCloud&&Array.isArray(HDGCloud.afterRemoteApply))HDGCloud.afterRemoteApply.push(lockIdentity);}catch(_){}}
  buildMenu();
  const st=$('settings');if(BETA&&st)new MutationObserver(()=>{if(!$('v742Beta'))betaCard();}).observe(st,{childList:true});
 }
 if(document.readyState==='complete')setTimeout(start,0);else window.addEventListener('load',()=>setTimeout(start,0));
})();
