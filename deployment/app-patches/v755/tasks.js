/* v755: Tasks & projects as one screen with three tabs.
   The task rules (who sees what, dismissals, the bell) and the private workspace data are the ones already in the
   app; only the screen is new. Offline, the workspace is db.database.workspaceV614. On the website it is the
   per-user private database (hdgPersonalWorkspace), and nothing from it goes into the shared record. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const E=v=>esc(v==null?'':v);
const workspace=window.hdgPersonalWorkspace||null,model=window.hdgProjectsModel||null;
const WEB=!!(workspace&&model);
/* "Remind me later" and notes on dashboard tasks need somewhere private to be kept. The offline file keeps them in
   its own workspace. The website's private database does not accept them yet, so they stay off there. */
const PRIVATE_TASK_NOTES=true; /* v774: the website stores them as the private kind tasknote (033) */

/* ---------- dates ---------- */
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>iso(new Date());
const parse=s=>{const m=String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?new Date(+m[1],+m[2]-1,+m[3]):null;};
const addDays=(s,n)=>{const d=parse(s)||new Date();d.setDate(d.getDate()+n);return iso(d);};
const addMonths=(s,n)=>{const d=parse(s)||new Date(),day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return iso(d);};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAY=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const nice=s=>{const d=parse(s);return d?`${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`:'';};
/* the year is written only when the date is far enough away to be mistaken */
const short=s=>{const d=parse(s);if(!d)return '';return `${d.getDate()} ${MON[d.getMonth()]}${Math.abs(d-new Date())>1.6e10?' '+d.getFullYear():''}`;};
const dow=s=>{const d=parse(s);return d?DAY[d.getDay()]:'';};
const t12=v=>{const m=String(v||'').match(/^(\d{1,2}):(\d{2})/);if(!m)return '';const h=+m[1];return `${h%12||12}:${m[2]} ${h<12?'AM':'PM'}`;};
const days=(a,b)=>Math.round((parse(a)-parse(b))/86400000);
const away=s=>parse(s)?days(s,today()):null;
const rel=s=>{const n=away(s);return n===null?'':n===0?'Today':n===1?'Tomorrow':n===-1?'Yesterday':n>1?`In ${n} days`:`${-n} days ago`;};
const TZ={WIB:7,WITA:8,WIT:9};
const timeRange=m=>{const r=m.start&&m.end?`${t12(m.start)} – ${t12(m.end)}`:t12(m.start);return r?`${r} ${m.tz||'WIB'}`:'';};
const clamp=n=>Math.max(0,Math.min(100,Math.round(+n||0)));
const plural=(n,one,many)=>`${n} ${n===1?one:many||one+'s'}`;
const STATUS=['Active','Planning','On hold','Completed'],PRIO=['High','Normal','Low'];
const REPEAT=[['none','Does not repeat'],['weekly','Every week'],['biweekly','Every 2 weeks'],['monthly','Every month']];
const MSTAT={scheduled:'Scheduled',done:'Done',cancelled:'Cancelled'};
const newId=p=>WEB?crypto.randomUUID():p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* ---------- icons ---------- */
const ICON={
 search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
 filter:'<path d="M4 6h16M7 12h10M10 18h4"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 check:'<path d="m5 12 4 4 10-10"/>',
 x:'<path d="m6 6 12 12M18 6 6 18"/>',
 eyeoff:'<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c5 0 9 4.5 10 7a13 13 0 0 1-3 4.2M6.2 6.3C4 7.7 2.6 9.9 2 12c1 2.5 5 7 10 7 1.7 0 3.2-.4 4.6-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
 people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5.5a3 3 0 0 1 0 6M18 14.5c2 .7 3 2.3 3 5.5"/>',
 pin:'<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 clip:'<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 3h6v4H9zM9 14l2 2 4-4"/>',
 cap:'<path d="m3 9 9-4 9 4-9 4-9-4zM7 11.5V16c3 2 7 2 10 0v-4.5M21 9v6"/>',
 cup:'<path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5c0 3 1.5 4 3 4M16 6h3c0 3-1.5 4-3 4M12 13v4M8 20h8M10 17h4"/>',
 pen:'<path d="M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3"/>',
 cal:'<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
 calplus:'<path d="M20 11V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6M4 10h16M9 3v4M15 3v4M17 14v7M13.5 17.5h7"/>',
 bolt:'<path d="M13 3 5 13h6l-1 8 8-10h-6l1-8z"/>',
 clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
 assign:'<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M18 8v6M15 11h6"/>',
 trash:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
 undo:'<path d="M9 8H5V4M5 8a8 8 0 1 1-1 6"/>',
 down:'<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
 copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h4"/>',
 dots:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',
 lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 sync:'<path d="M20 11a8 8 0 0 0-14-5L4 8M4 4v4h4M4 13a8 8 0 0 0 14 5l2-2M20 20v-4h-4"/>',
 up:'<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
 back:'<path d="m14 6-6 6 6 6"/>'
};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const ico=(icon,label,attrs='',cls='ds-quiet')=>`<button type="button" class="ds-btn ds-m ${cls} ds-ico" aria-label="${E(label)}" ${attrs}>${svg(icon)}</button>`;

const KIND={
 mem:['Membership','people'],vis:['AD visit','pin'],csp:['CSP','clip'],tli:['TLI','cap'],con:['Contest','cup'],
 man:['Added by hand','pen'],act:['Action item','cal']
};
const PRIORITY={urgent:'Urgent',high:'High',medium:'Medium',low:'Low'};

/* ---------- state ---------- */
const fresh=()=>({view:'tasks',area:'',q:'',chip:'open',group:'due',type:'',prio:'',status:'open',sel:'',later:false,
 pid:'',pf:'Active',pq:'',mid:'',mp:'',mq:'',past:false,pop:'',open:false});
let ui=fresh();
const justDone=new Set();

/* ---------- the private workspace ---------- */
const blank=()=>({projects:[],meetings:[],actions:[],updates:[],taskNotes:[]});
let cloud=WEB?model.editorState([]):null,before=WEB?model.editorState([]):null,cloudState=null,preview=null,reading=false,generation=0;
let message='',savedTimer=null,saveTimer=null,pending=false;
function W(){
 if(WEB)return cloud;
 db.database=db.database||{};
 const w=db.database.workspaceV614=db.database.workspaceV614||blank();
 ['projects','meetings','actions','updates','taskNotes'].forEach(k=>{if(!Array.isArray(w[k]))w[k]=[];});
 w.version=1;return w;
}
const authorised=()=>document.body.classList.contains('hdg-authorized');
/* Projects and meetings: the Division Director in the offline file; on the website each signed-in person's own,
   and as before they are not offered in the Area Director view. */
const canPrivate=()=>WEB?!!(cloudState&&cloudState.loaded&&authorised())&&!['area-director','member'].includes(activeDashboardUser().role)
 :activeDashboardUser().role==='division-director';
const view=()=>canPrivate()?ui.view:'tasks';

function status(){
 if(!WEB)return message;
 if(message)return message;
 if(cloudState?.blockedRequest)return 'An edit needs attention before sync can continue.';
 if(cloudState?.pending)return cloudState.status==='unavailable'?'Saved on this device. Will retry when connected.':'Waiting to sync…';
 if(cloudState?.importConflict)return 'Import could not finish because items already exist. Review Projects before trying another backup.';
 if(cloudState?.status==='unavailable')return 'Could not refresh. Try Sync now.';
 return 'Synced';
}
function showStatus(){const el=$('pwSaved');if(el){el.textContent=status();el.classList.toggle('is-bad',/could not|attention/i.test(el.textContent));}}
function flash(text){
 message=text;showStatus();clearTimeout(savedTimer);
 savedTimer=setTimeout(()=>{if(!/could not/i.test(message)){message='';showStatus();}},2600);
}
function commitLocal(){
 clearTimeout(saveTimer);pending=false;
 try{db.updated=new Date().toISOString();flash(persistLocalState()===false?'Could not save. Free some browser storage and try again.':'Saved');}
 catch(_){flash('Could not save');}
 badge();
}
function persist(){
 if(!WEB){pending=true;clearTimeout(saveTimer);saveTimer=setTimeout(commitLocal,350);return;}
 if(!canPrivate())return;
 const changes=model.changesBetween(before,cloud);
 if(!changes.length)return;
 message='';
 try{
  const saved=workspace.save(changes); /* the edit is staged before the local write completes */
  cloud=model.editorState(workspace.snapshot().items);before=structuredClone(cloud);
  message='Saving on this device…';showStatus();
  void saved.catch(saveFailed);
 }catch(_){saveFailed();}
}
function saveFailed(){
 if(!canPrivate())return;
 cloud=model.editorState(workspace.snapshot().items);before=structuredClone(cloud);
 render(true);message='Could not save that edit. Review it and try again.';showStatus();
}
if(!WEB){
 window.addEventListener('pagehide',()=>{if(pending)commitLocal();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&pending)commitLocal();});
}

const P=id=>W().projects.find(p=>p.id===id)||null;
const M=id=>W().meetings.find(m=>m.id===id)||null;
const A=id=>W().actions.find(a=>a.id===id)||null;
const mKey=m=>`${m.date||'9999'} ${m.start||'99:99'}`;
const meetingsOf=pid=>W().meetings.filter(m=>m.projectId===pid).sort((a,b)=>mKey(a).localeCompare(mKey(b)));
const actionsOfProject=pid=>W().actions.filter(a=>a.projectId===pid);
const actionsOfMeeting=mid=>W().actions.filter(a=>a.meetingId===mid);
const overdue=a=>!a.done&&a.due&&a.due<today();
const needsNotes=m=>m.status==='scheduled'&&!!m.date&&m.date<today();
function progressOf(p){
 if(p.progressMode==='manual')return clamp(p.progress);
 const a=actionsOfProject(p.id);if(!a.length)return p.status==='Completed'?100:0;
 return Math.round(a.filter(x=>x.done).length/a.length*100);
}
const nextMeeting=pid=>meetingsOf(pid).find(m=>m.status==='scheduled'&&m.date>=today())||null;
function lastActivity(p){
 const t=[p.created?String(p.created).slice(0,10):''];
 meetingsOf(p.id).forEach(m=>{if(m.date&&m.date<=today())t.push(m.date);});
 W().updates.filter(u=>u.projectId===p.id).forEach(u=>t.push(u.date));
 return t.filter(Boolean).sort().pop()||'';
}
const quiet=p=>p.status==='Active'&&!!lastActivity(p)&&days(today(),lastActivity(p))>30;
function badge(){
 const b=$('pwNavBadge');if(!b)return;
 try{
  if(!canPrivate()){b.textContent='';b.hidden=true;b.classList.remove('has-urgent');return;}
  const w=W(),late=w.actions.filter(overdue).length;
  const n=w.meetings.filter(m=>m.status==='scheduled'&&m.date===today()).length+late+w.meetings.filter(needsNotes).length;
  b.textContent=n;b.hidden=!n;b.classList.toggle('has-urgent',late>0);
 }catch(_){b.hidden=true;}
}
const match=(q,...parts)=>!q||parts.join(' ').toLowerCase().includes(q.toLowerCase());

/* ---------- people and clubs ---------- */
const initials=name=>String(name||'').split(/\s+/).filter(Boolean).map(w=>w[0]).slice(0,2).join('').toUpperCase();
function isMe(text){
 const a=String(text||'').trim().toLowerCase();if(!a)return false;
 const u=activeDashboardUser();
 return ['me','i','you'].includes(a)||[u.name,u.shortName,String(u.name||'').split(/\s+/)[0]].some(n=>n&&a===String(n).toLowerCase());
}
function personOf(t){
 if(t.kind==='act'){const n=String(t.owner||'').trim();if(!n)return null;const me=isMe(n);return {name:me?activeDashboardUser().name:n,role:'Owner',me};}
 const cat=dashboardUserCatalog(),u=activeDashboardUser();
 let p;
 if(t.type==='manual')p=cat[t.assignedUser];
 else p=Object.values(cat).find(x=>x.role==='area-director'&&x.area===t.area)||cat.division;
 return p?{id:p.id,name:p.name,role:p.label,me:p.id===u.id}:null;
}
function clubOf(t){return t.clubNumber?taskClubRecord(t):null;}
function dotOf(c){
 try{const b=calendarClubBrand(c.number);return b&&b.known&&/^[0-9a-f]{6}$/i.test(b.fill)?'#'+b.fill:'';}catch(_){return '';}
}
const isOnline=c=>(publicClubProfile(c)?.meetingMode||c.mode)==='Online only'||/^online/i.test(String(c.mode||''));
const clubNo=c=>window.hdgClubNo?window.hdgClubNo(c.number):String(c.number||'').replace(/^0+/,'');

/* ---------- tasks ---------- */
function kindOf(t){
 if(t.type==='manual')return 'man';
 return {'Club risk':'mem',Membership:'mem',Renewal:'mem','AD Visit':'vis',CSP:'csp',TLI:'tli',Contest:'con'}[t.category]||'man';
}
/* offline, notes are per app user; online every item already belongs to the signed-in person */
const notesOn=()=>PRIVATE_TASK_NOTES&&(!WEB||canPrivate());
const noteOf=id=>notesOn()?W().taskNotes.find(n=>n.taskId===id&&(WEB||n.userId===activeDashboardUser().id))||null:null;
function noteFor(id){
 let n=noteOf(id);
 if(!n){n={id:newId('n'),taskId:id,...(WEB?{}:{userId:activeDashboardUser().id}),note:'',snoozeUntil:''};W().taskNotes.push(n);}
 return n;
}
const snoozedUntil=id=>{const n=noteOf(id);return n&&n.snoozeUntil>today()?n.snoozeUntil:'';};
function taskFromAction(a){
 const m=a.meetingId?M(a.meetingId):null,p=P(a.projectId||m?.projectId);
 return {id:'action:'+a.id,actionId:a.id,type:'action',kind:'act',source:m?'meeting':'project',title:String(a.text||''),
  detail:m?[m.title||'Untitled meeting',short(m.date)].filter(Boolean).join(' · '):p?`${p.name||'Untitled project'} · project`:'Action item',
  priority:'medium',dueDate:a.due||'',completed:!!a.done,doneAt:a.doneAt||'',owner:a.owner||'',meetingId:m?m.id:'',projectId:p?p.id:'',target:'workspace'};
}
function allTasks(){
 const list=visibleTasksForUser(activeDashboardUser()).map(t=>({...t,kind:kindOf(t),source:t.type==='manual'?'hand':'dash'}));
 if(canPrivate())W().actions.forEach(a=>list.push(taskFromAction(a)));
 list.forEach(t=>{t.snooze=t.completed||t.dismissed?'':snoozedUntil(t.id);});
 return list;
}
const isOpen=t=>!t.completed&&!t.dismissed;
const areaList=()=>(db.areas||[]).map(a=>String(a.code||'')).filter(Boolean);
function inArea(t){
 if(!ui.area||activeDashboardUser().role!=='division-director')return true;
 if(t.type==='manual')return Object.values(dashboardUserCatalog()).some(u=>u.id===t.assignedUser&&u.area===ui.area);
 return String(t.area||'').split(/[,&/]/).map(s=>s.trim()).includes(ui.area);
}
const rank=t=>taskPriorityRank(t.priority);
const order=(a,b)=>rank(b)-rank(a)||String(a.dueDate||'9999').localeCompare(String(b.dueDate||'9999'))||String(a.title).localeCompare(String(b.title));
function titleOf(t){
 const c=clubOf(t);
 if(!c)return {club:'',action:t.title||'Task',dot:'',full:t.title||'Task'};
 const parts=taskTitleParts(t),name=taskClubShortName(t),action=parts.action===parts.full?parts.full:parts.action;
 return {club:parts.action===parts.full?'':name,action,dot:dotOf(c),full:parts.action===parts.full?parts.full:`${name}: ${action}`};
}
function reasonOf(t){
 if(t.dismissed)return 'Dismissed'+(t.dismissalReason?` · ${t.dismissalReason}`:'');
 if(t.type==='manual')return t.notes||(t.createdBy===activeDashboardUser().id?'Added by you':`Assigned by ${taskCreatorLabel(t.createdBy)}`);
 return t.detail||'';
}
function duePill(t){
 if(t.completed)return ['up','Done'];
 if(t.dismissed)return ['nt','Dismissed'];
 if(t.snooze)return ['nt','Reminds '+short(t.snooze)];
 const n=away(t.dueDate);
 if(n===null)return ['nt','No date'];
 if(n<0)return ['dn',plural(-n,'day')+' late'];
 if(n===0)return ['yl','Today'];
 if(n<=7)return ['yl',`${dow(t.dueDate)} ${short(t.dueDate)}`];
 return ['nt',short(t.dueDate)];
}
function dueGroup(t){
 if(t.snooze)return 'later';
 const n=away(t.dueDate);
 return n===null?'later':n<0?'over':n<=7?'week':n<=31?'month':'later';
}
function quick(t,chip){
 if(chip==='urgent')return t.priority==='urgent'&&!t.snooze;
 if(chip==='week'){const n=away(t.dueDate);return n!==null&&n>=0&&n<=7&&!t.snooze;}
 if(chip==='mine')return !!personOf(t)?.me;
 return true;
}
function filtered(list){
 const q=ui.q.trim();
 return list.filter(t=>{
  if(!inArea(t))return false;
  if(ui.type==='dash'&&t.source!=='dash')return false;
  if(ui.type==='hand'&&t.source!=='hand')return false;
  if(ui.type==='workspace'&&t.type!=='action')return false;
  if(ui.prio&&(t.type==='action'||t.priority!==ui.prio))return false;
  const stays=justDone.has(t.id);
  if(ui.status==='open'&&!isOpen(t)&&!stays)return false;
  if(ui.status==='done'&&(!t.completed||t.dismissed))return false;
  if(ui.status==='dismissed'&&!t.dismissed)return false;
  if(ui.status==='open'&&ui.chip!=='open'&&!quick(t,ui.chip))return false;
  if(q){const c=clubOf(t);if(!match(q,t.title,c?.name,titleOf(t).club,reasonOf(t),personOf(t)?.name))return false;}
  return true;
 });
}
/* [key, label, tone, tasks] */
function groups(list){
 if(ui.status==='done')return [['done','Done','',list.sort((a,b)=>String(b.completedAt||b.doneAt||'').localeCompare(String(a.completedAt||a.doneAt||'')))]];
 if(ui.status==='dismissed')return [['dismissed','Dismissed','',list.sort(order)]];
 const tail=[];
 if(ui.status===''){
  tail.push(['done','Done','',list.filter(t=>t.completed&&!t.dismissed)],['dismissed','Dismissed','',list.filter(t=>t.dismissed)]);
  list=list.filter(isOpen);
 }
 list.sort(order);
 let out;
 if(ui.group==='club'){
  const by=new Map();
  list.forEach(t=>{const c=clubOf(t),k=c?String(c.number):'';if(!by.has(k))by.set(k,[k?'c'+k:'other',k?taskClubShortName(t):'Division and other','',[]]);by.get(k)[3].push(t);});
  out=[...by.entries()].sort((a,b)=>(!a[0])-(!b[0])||a[1][1].localeCompare(b[1][1])).map(e=>e[1]);
 }else if(ui.group==='type'){
  out=Object.keys(KIND).map(k=>[k,KIND[k][0],'',list.filter(t=>t.kind===k)]);
 }else{
  out=[['over','Overdue','bad'],['week','This week',''],['month','This month',''],['later','Later','']]
   .map(([k,l,tone])=>[k,l,tone,list.filter(t=>dueGroup(t)===k)]);
 }
 return out.concat(tail).filter(g=>g[3].length);
}

function whoHTML(p){
 if(!p)return '<span></span>';
 return `<span class="tk-av${p.me?' is-me':''}" title="${E(p.me?'You':p.name+(p.role?' · '+p.role:''))}">${E(initials(p.name))}</span>`;
}
const SOURCE={dash:['bolt','From the dashboard'],meeting:['cal','From a meeting'],project:['cal','From a project'],hand:['pen','Added by hand']};
function rowHTML(t){
 const title=titleOf(t),[tone,due]=duePill(t),[sIcon,sLabel]=SOURCE[t.source];
 const tick=t.type==='manual'||t.type==='action';
 const dot=title.dot?`<i class="tk-dot" style="background:${title.dot}"></i>`:'';
 return `<div class="tk-row${t.completed?' is-done':''}${t.dismissed?' is-gone':''}" data-act="open-task" data-id="${E(t.id)}"${ui.sel===t.id?' aria-current="true"':''}>
  ${tick?`<button type="button" class="tk-check" data-act="tick" data-id="${E(t.id)}" role="checkbox" aria-checked="${t.completed}" aria-label="Done: ${E(title.full)}">${svg('check')}</button>`:'<span></span>'}
  <span class="tk-tile k-${t.kind}" title="${E(KIND[t.kind][0])}">${svg(KIND[t.kind][1])}</span>
  <button type="button" class="tk-main" data-act="open-task" data-id="${E(t.id)}"><b>${dot}${title.club?E(title.club)+' · ':''}${E(title.action)}</b><small>${E(reasonOf(t))}</small></button>
  <span class="tk-pill p-${tone}">${E(due)}</span>
  ${whoHTML(personOf(t))}
  <span class="tk-src" title="${E(sLabel)}" role="img" aria-label="${E(sLabel)}">${svg(sIcon)}</span>
 </div>`;
}
function summaryHTML(open){
 const n=f=>open.filter(f).length;
 const urgent=n(t=>t.priority==='urgent'&&!t.snooze),week=n(t=>quick(t,'week'));
 const part=(html,cls='')=>`<span class="${cls}">${html}</span>`;
 const out=[part(`<i class="tk-mark is-bad"></i><b>${urgent}</b> urgent`),part(`<i class="tk-mark is-warn"></i><b>${week}</b> due this week`),part(`<b>${open.length}</b> open`),
  part(`${svg('bolt')}<b>${n(t=>t.source==='dash')}</b> from the dashboard`)];
 if(canPrivate()){
  out.push(part(`${svg('cal')}<b>${n(t=>t.source==='meeting')}</b> from meetings`));
  if(n(t=>t.source==='project'))out.push(part(`${svg('cal')}<b>${n(t=>t.source==='project')}</b> from projects`));
 }
 if(!WEB)out.push(part(`${svg('pen')}<b>${n(t=>t.source==='hand')}</b> added by hand`));
 return `<p class="tk-sum">${out.join('')}</p>`;
}
const searchHTML=(id,value,label)=>`<label class="tk-srch">${svg('search')}<input type="search" id="${id}" value="${E(value)}" placeholder="${E(label)}" aria-label="${E(label)}" autocomplete="off"></label>`;
const seg=(act,label,items,current,cls='')=>`<div class="ds-seg ${cls}" role="group" aria-label="${E(label)}">${items.map(([v,l,count])=>`<button type="button" data-act="${act}" data-v="${E(v)}" aria-pressed="${String(v)===String(current)}">${E(l)}${count==null?'':` <b>${count}</b>`}</button>`).join('')}</div>`;
const select=(id,label,items,current)=>`<label class="tk-menu"><span>${E(label)}</span><select id="${id}">${items.map(([v,l])=>`<option value="${E(v)}"${String(v)===String(current)?' selected':''}>${E(l)}</option>`).join('')}</select></label>`;
const GROUPS=[['due','By due date'],['club','By club'],['type','By type']];
function filterPop(){
 const types=[['','All'],['dash','From the dashboard']];
 if(canPrivate())types.push(['workspace','From meetings and projects']);
 if(!WEB)types.push(['hand','Added by hand']);
 return `<div class="tk-pop" role="dialog" aria-label="Filter">
  <div class="tk-pop-group">${seg('group','Group by',GROUPS,ui.group)}</div>
  ${select('tkType','Type',types,ui.type)}
  ${select('tkPrio','Priority',[['','All priorities'],['urgent','Urgent'],['high','High'],['medium','Medium'],['low','Low']],ui.prio)}
  ${select('tkStatus','Status',[['open','Open'],['done','Done'],['dismissed','Dismissed'],['','All']],ui.status)}
 </div>`;
}
function listBodyHTML(list){
 const out=groups(filtered(list));
 if(!out.length)return `<p class="tk-empty">${ui.q?'Nothing matches that search.':ui.status==='open'?'No open tasks here.':'Nothing to show.'}</p>`;
 return out.map(([k,label,tone,items])=>{
  const closed=k==='later'&&!ui.later&&!ui.q&&out.length>1;
  return `<h3 class="tk-gh ${tone?'is-'+tone:''}"><span>${E(label)}</span><b>${items.length}</b>${k==='later'&&out.length>1?`<button type="button" class="tk-link" data-act="later" aria-expanded="${!closed}">${closed?'Show':'Hide'}</button>`:''}</h3>${closed?'':items.map(rowHTML).join('')}`;
 }).join('');
}
/* the tasks in the order they are listed, for choosing one when none is selected */
const listed=list=>groups(filtered(list)).filter(g=>g[0]!=='later'||ui.later).flatMap(g=>g[3]);
function currentTask(list){
 let t=list.find(x=>x.id===ui.sel);
 if(!t){t=listed(list)[0]||null;ui.sel=t?t.id:'';}
 return t;
}

const OPENS={clubs:['Open club','Directory'],'area-overview':['Open Area Directors','Area Directors'],'ad-home':['Open My Area','My Area'],tli:['Open TLI','TLI'],contests:['Open contests','Contests'],community:['Open community','Community']};
function whyBar(t){
 const c=clubOf(t);if(!c)return '';
 const key=String(t.id).split(':')[1];
 if(key!=='recovery'&&key!=='renewal')return '';
 const have=key==='recovery'?currentClubMemberCount(c):mar27SecuredCount(c),word=key==='recovery'?'Members':'Renewed';
 return `<div class="tk-why-bar"><div class="tk-bar"><i style="width:${clamp(have/8*100)}%"></i></div><span>${word} ${E(have)} / 8</span></div>`;
}
function panelHTML(t){
 if(!t)return `<div class="tk-blank"><h2>Nothing selected</h2><p>Pick a task on the left to see why it is there.</p></div>`;
 const title=titleOf(t),c=clubOf(t),p=personOf(t),note=noteOf(t.id),[sIcon,sLabel]=SOURCE[t.source];
 const place=c?[`Club ${clubNo(c)}`,c.area,isOnline(c)?'Online':c.city].filter(Boolean).join(' · '):t.type==='action'?t.detail:t.area||'';
 const open=OPENS[t.target==='area'?taskTargetForArea():t.target];
 const opens=t.type==='action'?(t.meetingId?'Meetings':t.projectId?'Projects':''):open?open[1]+(c&&t.target==='clubs'?` → ${title.club||c.name}`:''):'';
 const late=isOpen(t)&&t.dueDate&&away(t.dueDate)<0;
 const kv=[['Due',t.dueDate?`${dow(t.dueDate)} ${nice(t.dueDate)} · ${rel(t.dueDate).toLowerCase()}`:'No date'],
  ['Priority',t.type==='action'?'':PRIORITY[t.priority]||''],['Assigned to',p?(p.me?(p.role==='Owner'?'You':`You · ${p.role}`):`${p.name}${p.role&&p.role!=='Owner'?' · '+p.role:''}`):'Nobody yet'],['Opens',opens]];
 const id=`data-id="${E(t.id)}"`;
 let primary='';
 if(t.type==='action'){if(t.meetingId||t.projectId)primary=`<button type="button" class="ds-btn ds-pri" data-act="go" ${id}>${t.meetingId?'Open meeting':'Open project'}</button>`;}
 else if(open)primary=`<button type="button" class="ds-btn ds-pri" data-act="go" ${id}>${E(open[0])}</button>`;
 const buttons=[primary];
 if(t.type==='manual'||t.type==='action')buttons.push(`<button type="button" class="ds-btn ds-quiet" data-act="tick" ${id}>${svg(t.completed?'undo':'check')}<span>${t.completed?'Reopen':'Done'}</span></button>`);
 if(t.type==='manual'&&activeDashboardUser().role==='division-director')buttons.push(ico('assign','Assign to someone',`data-act="assign" ${id}`));
 if(notesOn()&&isOpen(t))buttons.push(ico('clock',t.snooze?'Change the reminder':'Remind me later',`data-act="remind" ${id}`));
 if(t.type==='auto')buttons.push(t.dismissed?ico('undo','Restore',`data-act="restore" ${id}`):ico('eyeoff','Dismiss (asks for a reason)',`data-act="dismiss" ${id}`));
 if(t.type==='manual'&&canDeleteManualTask(db.database.tasks.find(x=>x.id===t.id)))buttons.push(ico('trash','Delete task',`data-act="del-task" ${id}`,'ds-danger'));
 const log=[];
 if(t.source==='dash')log.push(['bolt','Made by the dashboard from the current data']);
 if(t.source==='hand')log.push(['pen',`Added ${t.createdAt?short(iso(new Date(t.createdAt))):''} by ${t.createdBy===activeDashboardUser().id?'you':taskCreatorLabel(t.createdBy)}`]);
 if(t.source==='meeting')log.push(['cal','Action item from a meeting']);
 if(t.source==='project')log.push(['cal','Action item from a project']);
 if(t.completed&&(t.completedAt||t.doneAt))log.push(['check',`Done ${short(iso(new Date(t.completedAt||t.doneAt)))}`]);
 if(t.dismissed&&t.dismissedAt)log.push(['eyeoff',`Dismissed ${short(iso(new Date(t.dismissedAt)))}${t.dismissalReason?' · '+t.dismissalReason:''}`]);
 if(t.snooze)log.push(['clock',`Reminder set for ${nice(t.snooze)}`]);
 const why=t.type==='manual'?(t.notes?`<div class="tk-box"><h3>Notes</h3><p>${E(t.notes)}</p></div>`:''):t.type==='auto'?`<div class="tk-box"><h3>Why this task</h3><p>${E(t.detail)}</p>${whyBar(t)}</div>`:'';
 return `<div class="tk-pills">${t.type==='action'?'':`<span class="tk-pill p-${t.priority==='urgent'?'dn':t.priority==='high'?'yl':'nt'}">${E(PRIORITY[t.priority]||t.priority)}</span>`}<span class="tk-pill p-nt">${E(KIND[t.kind][0])}</span>${t.source==='hand'?'':`<span class="tk-pill p-nt">${svg(sIcon)}${E(sLabel)}</span>`}</div>
  <h2>${E(title.full)}</h2>${place?`<p class="tk-muted">${E(place)}</p>`:''}
  ${why}
  <dl class="tk-kv">${kv.filter(r=>r[1]).map(([k,v])=>`<dt>${k}</dt><dd>${k==='Due'&&late?`<em class="is-bad">${E(v)}</em>`:E(v)}</dd>`).join('')}</dl>
  <div class="tk-btns">${buttons.join('')}</div>
  ${notesOn()&&t.type==='auto'?`<label class="tk-note"><span>Notes</span><textarea data-note="${E(t.id)}" rows="3" placeholder="Add a note…">${E(note?.note||'')}</textarea></label>`:''}
  <ul class="tk-log">${log.map(([i,l])=>`<li>${svg(i)}<span>${E(l)}</span></li>`).join('')}</ul>`;
}
function tasksHTML(){
 const list=allTasks(),open=list.filter(t=>isOpen(t)&&inArea(t));
 const chips=[['open','Open',open.length],['urgent','Urgent',open.filter(t=>quick(t,'urgent')).length],['week','This week',open.filter(t=>quick(t,'week')).length],['mine','Assigned to me',open.filter(t=>quick(t,'mine')).length]];
 const sel=currentTask(list);
 const filters=(ui.type?1:0)+(ui.prio?1:0)+(ui.status!=='open'?1:0);
 return `${summaryHTML(open)}
  <div class="tk-body">
   <section class="tk-card tk-list" aria-label="Task list">
    <div class="tk-lh">
     ${searchHTML('tkSearch',ui.q,'Search tasks, clubs or people')}
     <div class="tk-chips">${chips.map(([v,l,n])=>`<button type="button" class="ds-chip" data-act="chip" data-v="${v}" aria-pressed="${ui.status==='open'&&ui.chip===v}">${l} <b>${n}</b></button>`).join('')}</div>
     <div class="tk-tools">${seg('group','Group by',GROUPS,ui.group,'tk-group')}
      <span class="tk-popwrap">${ico('filter','Filter: type, priority, done or dismissed',`data-act="pop" data-v="filter" aria-expanded="${ui.pop==='filter'}"`,filters?'ds-pri':'ds-quiet')}${ui.pop==='filter'?filterPop():''}</span></div>
    </div>
    <div id="tkListBody">${listBodyHTML(list)}</div>
    <p class="tk-foot">${svg('bolt')}<span>Dashboard tasks come from the DCP report and visit reports. They close by themselves when the data changes.</span></p>
   </section>
   <aside class="tk-card tk-detail" id="tkDetail" aria-label="Task details">${closeBar()}${panelHTML(sel)}</aside>
  </div>`;
}
const closeBar=()=>`<div class="tk-close">${ico('back','Back to the list','data-act="close-detail"')}</div>`;

/* ---------- projects ---------- */
/* offline, "Saved" shows at the end of the summary line */
const savedHTML=()=>WEB?'':`<span id="pwSaved" class="tk-saved" aria-live="polite">${E(status())}</span>`;
function syncHTML(){
 if(!WEB)return '';
 const counts=preview?.counts,labels={projects:'projects',meetings:'meetings',actions:'action items',updates:'progress updates',taskNotes:'task notes'};
 const total=counts&&Object.values(counts).reduce((s,n)=>s+n,0),s=cloudState||{};
 return `<div class="tk-cloud no-print">
  <p class="tk-sync">${ico('sync','Sync now','data-act="sync"')}<span id="pwSaved" aria-live="polite">${E(status())}</span>
  ${!s.imported&&!s.importing?`<button type="button" class="ds-btn ds-s ds-quiet" data-act="choose-backup" ${reading?'disabled':''}>${svg('up')}<span>Import from offline backup</span></button><input type="file" id="pwBackupFile" accept=".json,application/json" hidden>`:''}
  ${s.blockedRequest?'<button type="button" class="ds-btn ds-s ds-danger" data-act="discard-blocked">Discard blocked edit</button>':''}</p>
  ${counts?`<section class="tk-card tk-import"><h3>Review backup</h3>
   <p>${Object.entries(counts).map(([k,n])=>`${n} ${labels[k]}`).join(' · ')}${preview.excludedStarter?` · ${preview.excludedStarter} starter items skipped`:''}</p>
   <p>${total?'You can import one offline backup into your Projects.':'This backup has no items to import.'}</p>
   <div class="tk-btns"><button type="button" class="ds-btn ds-pri" data-act="confirm-import" ${total?'':'disabled'}>Confirm import</button><button type="button" class="ds-btn ds-quiet" data-act="cancel-import">Cancel</button></div></section>`:''}
  ${s.recovery?.length?`<details class="tk-card tk-recovery"><summary>Review conflicting edits (${s.recovery.length})</summary>
   <p>Newer edits were kept. You can copy the text below into your Projects editor.</p>
   ${s.recovery.map(entry=>`<article><time>${E(nice(entry.at?.slice(0,10)))}</time>${entry.changes.map(ch=>
    `<p><b>${E(ch.kind)}</b>${ch.delete?' · attempted deletion':''}</p>${Object.entries(ch.patch).map(([f,v])=>`<p><b>${E(f)}</b> ${E(v)}</p>`).join('')}`).join('')}</article>`).join('')}</details>`:''}
 </div>`;
}
const projectGroup=p=>p.status==='Completed'?'Completed':p.status==='On hold'?'On hold':'Active';
const stPill=s=>`<span class="tk-pill p-${s==='Active'?'up':s==='On hold'?'yl':'nt'}">${E(s||'Active')}</span>`;
const bar=(pct,off)=>`<div class="tk-bar${off?' is-off':''}" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>`;
function projectList(){
 const q=ui.pq.trim(),w=W();
 return w.projects.filter(p=>(q||projectGroup(p)===ui.pf)&&match(q,p.name,p.goal,w.updates.filter(u=>u.projectId===p.id).map(u=>u.text).join(' ')))
  .sort((a,b)=>PRIO.indexOf(a.priority||'Normal')-PRIO.indexOf(b.priority||'Normal')||String(a.name).localeCompare(String(b.name)));
}
function projectCards(list){
 return list.map(p=>{
  const pct=progressOf(p),open=actionsOfProject(p.id).filter(a=>!a.done),late=open.filter(overdue).length,next=nextMeeting(p.id);
  const line=[`${pct}%`,plural(open.length,'open action'),next?'next '+short(next.date):'no meeting planned'].join(' · ');
  return `<button type="button" class="tk-item" data-act="open-project" data-id="${E(p.id)}"${ui.pid===p.id?' aria-current="true"':''}>
   <span class="tk-item-top"><b>${E(p.name||'Untitled project')}</b>${stPill(p.status)}</span>${bar(pct,p.status==='On hold')}
   <small>${E(line)}${late?` · <em class="is-bad">${late} overdue</em>`:''}${quiet(p)?' · <em class="is-warn">no update for 30+ days</em>':''}</small></button>`;
 }).join('')||`<p class="tk-empty">${ui.pq?'Nothing matches that search.':W().projects.length?'No projects in this list.':'No projects yet. Use + to add one.'}</p>`;
}
function actionRows(list){
 return list.map(a=>{
  const [tone,due]=a.done?['up','Done']:a.due?duePill({dueDate:a.due}):['nt','No date'],p=String(a.owner||'').trim();
  return `<div class="tk-act${a.done?' is-done':''}">
   <button type="button" class="tk-check" data-act="tick-action" data-id="${E(a.id)}" role="checkbox" aria-checked="${!!a.done}" aria-label="Done: ${E(a.text)}">${svg('check')}</button>
   <button type="button" class="tk-main" data-act="edit-action" data-id="${E(a.id)}"><b>${E(a.text||'Action item')}</b></button>
   ${p?whoHTML({name:isMe(p)?activeDashboardUser().name:p,me:isMe(p)}):'<span></span>'}<span class="tk-pill p-${tone}">${E(due)}</span></div>`;
 }).join('');
}
const box=(title,body,add='',cls='')=>`<section class="tk-box ${cls}"><h3><span>${title}</span>${add}</h3>${body}</section>`;
function projectDetail(p){
 if(!p)return `<div class="tk-blank"><h2>Pick a project</h2><p>Projects hold their own meetings, notes, action items and progress log.</p></div>`;
 const pct=progressOf(p),acts=actionsOfProject(p.id).sort((a,b)=>(a.done-b.done)||String(a.due||'9').localeCompare(String(b.due||'9'))),open=acts.filter(a=>!a.done).length;
 const ups=W().updates.filter(u=>u.projectId===p.id).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.id).localeCompare(a.id));
 const ms=meetingsOf(p.id),next=nextMeeting(p.id),earlier=ms.filter(m=>m!==next);
 const id=`data-id="${E(p.id)}"`;
 const from=p.progressMode==='manual'?'set by you':`from action items done (${acts.length-open} of ${acts.length})`;
 const meetingRow=m=>`<button type="button" class="tk-meet" data-act="open-meeting" data-id="${E(m.id)}">${dateTile(m)}<span class="tk-t"><b>${E(m.title||'Untitled meeting')}</b><small>${E([timeRange(m),m.location].filter(Boolean).join(' · ')||MSTAT[m.status]||'')}</small></span></button>`;
 return `<header class="tk-dh"><div class="tk-ring" style="--pct:${pct}"><b id="pwPct">${pct}%</b></div>
   <div class="tk-dt"><p class="tk-eye">${E(p.priority||'Normal')} priority${p.due?` · target ${E(nice(p.due))}`:''}</p><h2>${E(p.name||'Untitled project')}</h2><p class="tk-muted">Progress ${E(from)}</p></div>
   <div class="tk-btns"><button type="button" class="ds-btn ds-pri" data-act="new-meeting" data-pid="${E(p.id)}">${svg('calplus')}<span>Meeting</span></button>
    ${ico('down','Export notes (Markdown)',`data-act="export-md" ${id}`)}${ico('pen','Edit project',`data-act="edit-project" ${id}`)}
    <span class="tk-popwrap">${ico('dots','More: duplicate, delete',`data-act="pop" data-v="more" aria-expanded="${ui.pop==='more'}"`)}${ui.pop==='more'?`<div class="tk-pop is-menu" role="menu"><button type="button" data-act="dup-project" ${id}>${svg('copy')}Duplicate</button><button type="button" class="is-bad" data-act="del-project" ${id}>${svg('trash')}Delete</button></div>`:''}</span></div></header>
  <div class="tk-controls">${seg('set-status','Status',STATUS.map(s=>[s,s]),p.status)}
   ${select('tkPriority','Priority',PRIO.map(s=>[s,s]),p.priority||'Normal')}
   ${select('tkMode','Progress',[['auto','From actions'],['manual','Set by me']],p.progressMode==='manual'?'manual':'auto')}
   ${p.progressMode==='manual'?`<label class="tk-range"><span>Progress</span><input type="range" id="tkProgress" min="0" max="100" step="5" value="${clamp(p.progress)}"></label>`:''}</div>
  <div class="tk-cols">
   <div>${box(`Action items · ${open} open`,actionRows(acts)||'<p class="tk-empty">No action items yet.</p>',ico('plus','Add an action item',`data-act="add-action" data-ctx="project" ${id}`))}
    ${box('Goal and key details',p.goal?`<p class="tk-pre">${E(p.goal)}</p>`:'<p class="tk-empty">What does success look like? Add it with the pencil.</p>')}</div>
   <div>${box(next?'Next meeting':'Meetings',(next?meetingRow(next):'<p class="tk-empty">No meeting planned.</p>')+(earlier.length?`<details class="tk-earlier"><summary>${plural(earlier.length,'other meeting')} · notes kept</summary>${earlier.slice().reverse().map(meetingRow).join('')}</details>`:''))}
    ${box('Updates',ups.map(u=>`<div class="tk-upd"><time>${E(short(u.date))}</time><p>${E(u.text)}</p>${ico('x','Delete update',`data-act="del-update" data-id="${E(u.id)}"`)}</div>`).join('')||'<p class="tk-empty">No updates yet.</p>',ico('plus','Add an update',`data-act="add-update" ${id}`))}</div>
  </div>`;
}
function projectsHTML(){
 const w=W(),open=w.actions.filter(a=>!a.done),late=open.filter(overdue).length;
 const next=w.meetings.filter(m=>m.status==='scheduled'&&m.date>=today()).sort((a,b)=>mKey(a).localeCompare(mKey(b)))[0];
 const count=g=>w.projects.filter(p=>projectGroup(p)===g).length;
 const list=projectList();
 let p=P(ui.pid);if(!p){p=list[0]||null;ui.pid=p?p.id:'';}
 return `<p class="tk-sum"><span><b>${count('Active')}</b> active</span><span><b>${count('On hold')}</b> on hold</span><span><b>${open.length}</b> open actions</span><span><i class="tk-mark is-bad"></i><b>${late}</b> overdue</span><span>${next?`next meeting ${E(dow(next.date))} ${E(short(next.date))}`:'no meeting planned'}</span>${savedHTML()}</p>
  ${syncHTML()}
  <div class="tk-body is-split">
   <section class="tk-card tk-list" aria-label="Projects">
    <div class="tk-lh">${searchHTML('tkSearch',ui.pq,'Search projects and updates')}
     <div class="tk-chips">${['Active','On hold','Completed'].map(g=>`<button type="button" class="ds-chip" data-act="pf" data-v="${g}" aria-pressed="${ui.pf===g}">${g} <b>${count(g)}</b></button>`).join('')}</div></div>
    <div id="tkListBody">${projectCards(list)}</div>
   </section>
   <article class="tk-card tk-detail" id="tkDetail">${closeBar()}${projectDetail(p)}</article>
  </div>`;
}

/* ---------- meetings ---------- */
function dateTile(m){
 const d=parse(m.date);
 return `<span class="tk-date"><b>${d?d.getDate():'?'}</b><small>${d?MON[d.getMonth()]:'TBC'}</small></span>`;
}
function meetingGroups(){
 const q=ui.mq.trim(),w=W(),t=today();
 const list=w.meetings.filter(m=>(!ui.mp||m.projectId===ui.mp)&&match(q,m.title,m.attendees,m.agenda,m.notes,m.decisions,m.location,P(m.projectId)?.name,actionsOfMeeting(m.id).map(a=>a.text).join(' ')));
 const tbd=list.filter(m=>m.status==='scheduled'&&!m.date);
 const up=list.filter(m=>m.status==='scheduled'&&m.date&&m.date>=t).sort((a,b)=>mKey(a).localeCompare(mKey(b)));
 const past=list.filter(m=>!up.includes(m)&&!tbd.includes(m)).sort((a,b)=>mKey(b).localeCompare(mKey(a)));
 return [['tbd','To be scheduled',tbd],['up','Upcoming',up],['past','Past',past]];
}
/* past meetings stay folded, except while searching; the ones still needing notes always show */
function meetingCards(all){
 const row=m=>{
  const mark=needsNotes(m)?'<span class="tk-pill p-yl">Add notes</span>':m.status==='done'?'<span class="tk-pill p-up">Done</span>':m.status==='cancelled'?'<span class="tk-pill p-nt">Cancelled</span>':m.date?`<span class="tk-pill p-nt">${E(rel(m.date).replace(/^In/,'in'))}</span>`:'';
  return `<button type="button" class="tk-meet" data-act="open-meeting" data-id="${E(m.id)}"${ui.mid===m.id?' aria-current="true"':''}>${dateTile(m)}<span class="tk-t"><b>${E(m.title||'Untitled meeting')}</b><small>${E([timeRange(m),P(m.projectId)?.name].filter(Boolean).join(' · ')||'—')}</small></span>${mark}</button>`;
 };
 const html=all.map(([k,label,items])=>{
  if(!items.length)return '';
  const fold=k==='past'&&!ui.past&&!ui.mq;
  const shown=fold?items.filter(needsNotes):items;
  return `<h3 class="tk-gh"><span>${label}</span><b>${items.length}</b>${k==='past'?`<button type="button" class="tk-link" data-act="past" aria-expanded="${!fold}">${fold?'Show':'Hide'}</button>`:''}</h3>${shown.map(row).join('')}`;
 }).join('');
 return html||`<p class="tk-empty">${ui.mq?'Nothing matches that search.':'No meetings yet. Use + to plan one.'}</p>`;
}
function place(location){
 const v=String(location||'').trim();
 if(!v)return '<span class="tk-muted">Not set</span>';
 const link=v.match(/https?:\/\/[^\s<>"]+/);
 if(!link)return E(v);
 const rest=v.replace(link[0],'').trim();
 return `${rest?E(rest)+' · ':''}<a href="${E(link[0])}" target="_blank" rel="noopener noreferrer">Open link</a>`;
}
function stack(text){
 const names=String(text||'').split(/[,，]/).map(s=>s.trim()).filter(Boolean);
 if(!names.length)return '<span class="tk-muted">Nobody listed</span>';
 if(names.length===1)return E(names[0]);
 return `<span class="tk-stack" title="${E(names.join(', '))}">${names.slice(0,3).map(n=>`<span class="tk-av${isMe(n)?' is-me':''}">${E(initials(n))}</span>`).join('')}${names.length>3?`<span class="tk-av">+${names.length-3}</span>`:''}</span><span>${names.length} people</span>`;
}
function meetingDetail(m){
 if(!m)return `<div class="tk-blank"><h2>Pick a meeting</h2><p>Choose a meeting on the left, or plan a new one with +. Notes save as you type.</p></div>`;
 const acts=actionsOfMeeting(m.id),id=`data-id="${E(m.id)}"`,n=away(m.date);
 const eye=[MSTAT[m.status]||'',m.date?`${dow(m.date)} ${nice(m.date)}`:'no date yet',m.date&&m.status==='scheduled'?rel(m.date):''].filter(Boolean).join(' · ');
 const area=(field,label,rows,ph)=>box(label,`<textarea data-m="${E(m.id)}" data-f="${field}" rows="${rows}" placeholder="${E(ph)}" aria-label="${E(label)}">${E(m[field]||'')}</textarea>`);
 const repeat=REPEAT.find(r=>r[0]===m.repeat);
 const fact=(icon,label,html)=>`<div class="tk-fact">${svg(icon)}<div><small>${label}</small><div>${html}</div></div></div>`;
 return `<header class="tk-dh"><div class="tk-dt"><p class="tk-eye${needsNotes(m)?' is-warn':''}">${E(eye)}${needsNotes(m)?' · add notes':''}</p><h2>${E(m.title||'Untitled meeting')}</h2></div>
   <div class="tk-btns">${m.status==='scheduled'?`<button type="button" class="ds-btn ds-pri" data-act="meeting-status" data-s="done" ${id}>${svg('check')}<span>Mark done</span></button>`:`<button type="button" class="ds-btn ds-pri" data-act="meeting-status" data-s="scheduled" ${id}>${svg('undo')}<span>Reopen</span></button>`}
    ${ico('calplus','Add to calendar (.ics)',`data-act="ics" ${id}`)}${ico('copy','Duplicate',`data-act="dup-meeting" ${id}`)}${ico('pen','Edit meeting',`data-act="edit-meeting" ${id}`)}
    <span class="tk-popwrap">${ico('dots','More: cancel, delete',`data-act="pop" data-v="more" aria-expanded="${ui.pop==='more'}"`)}${ui.pop==='more'?`<div class="tk-pop is-menu" role="menu">${m.status==='scheduled'?`<button type="button" data-act="meeting-status" data-s="cancelled" ${id}>${svg('x')}Cancel meeting</button>`:''}<button type="button" class="is-bad" data-act="del-meeting" ${id}>${svg('trash')}Delete</button></div>`:''}</span></div></header>
  <div class="tk-facts">
   ${fact('clock','Time',E([timeRange(m)||'Not set',repeat&&repeat[0]!=='none'?repeat[1].toLowerCase():''].filter(Boolean).join(' · ')))}
   ${fact('pin','Where',place(m.location))}
   ${fact('clip','Project',P(m.projectId)?`<button type="button" class="tk-link" data-act="open-project" data-id="${E(m.projectId)}">${E(P(m.projectId).name||'Untitled project')}</button>`:'<span class="tk-muted">No project</span>')}
   ${fact('people','Attending',stack(m.attendees))}
  </div>
  <div class="tk-cols">
   <div>${area('agenda','Agenda',4,'Topics to cover, questions to ask, things to decide')}${area('notes','Notes',8,'Notes save as you type…')}${area('decisions','Decisions',3,'The outcomes everyone agreed on')}</div>
   <div>${box('Action items from this meeting',(actionRows(acts)||'<p class="tk-empty">No action items yet.</p>')+'<p class="tk-hint">These also show on the Tasks tab, marked “From a meeting”.</p>',ico('plus','Add an action item',`data-act="add-action" data-ctx="meeting" ${id}`))}</div>
  </div>`;
}
function meetingsHTML(){
 const w=W(),t=today(),sched=w.meetings.filter(m=>m.status==='scheduled');
 const n=f=>sched.filter(f).length,all=meetingGroups();
 let m=M(ui.mid);if(!m){m=all[1][2][0]||all[0][2][0]||all[2][2][0]||null;ui.mid=m?m.id:'';}
 return `<p class="tk-sum"><span><b>${n(x=>x.date===t)}</b> today</span><span><b>${n(x=>x.date>t&&days(x.date,t)<=7)}</b> next 7 days</span><span><b>${n(x=>!x.date)}</b> still to schedule</span><span><i class="tk-mark is-warn"></i><b>${w.meetings.filter(needsNotes).length}</b> ${w.meetings.filter(needsNotes).length===1?'needs':'need'} notes</span>${savedHTML()}</p>
  ${syncHTML()}
  <div class="tk-body is-split">
   <section class="tk-card tk-list" aria-label="Meetings">
    <div class="tk-lh">${searchHTML('tkSearch',ui.mq,'Search meetings and notes')}
     ${select('tkProject','Project',[['','All projects'],...w.projects.map(p=>[p.id,p.name||'Untitled project'])],ui.mp)}</div>
    <div id="tkListBody">${meetingCards(all)}</div>
   </section>
   <article class="tk-card tk-detail" id="tkDetail">${closeBar()}${meetingDetail(m)}</article>
  </div>`;
}

/* ---------- drawing ---------- */
const section=()=>$('tasks');
const visible=()=>{const s=section();return !!s&&!s.hidden;};
function topbar(){
 const bar=$('hdgTop');if(!bar)return null;
 let el=$('tkTop');
 if(!el){el=document.createElement('div');el.id='tkTop';el.className='no-print';bar.insertBefore(el,bar.querySelector('.hs-controls'));el.addEventListener('click',onClick);}
 return el;
}
function drawTop(){
 const el=topbar();if(!el)return;
 el.hidden=!visible();document.body.classList.toggle('tk-on',visible());
 /* leaving the screen also takes the phone's bars back */
 if(!visible()){document.body.classList.remove('tk-sheet-on');ui.open=false;}
 if(!visible()){el.replaceChildren();return;}
 const u=activeDashboardUser(),v=view();
 let tabs='';
 if(canPrivate()){
  const w=W(),openTasks=allTasks().filter(isOpen).length;
  tabs=seg('view','Tasks, projects or meetings',[['tasks','Tasks',openTasks],['projects','Projects',w.projects.filter(p=>p.status!=='Completed').length],['meetings','Meetings',w.meetings.filter(m=>m.status==='scheduled'&&(!m.date||m.date>=today())).length]],v);
 }
 const scope=v==='tasks'?(u.role==='division-director'?seg('area','Area',[['','All areas'],...areaList().map(a=>[a,a])],ui.area,'tk-areas'):''):`<span class="tk-private">${svg('lock')}Private · only you</span>`;
 const add=v==='tasks'?(WEB?'':ico('plus','New task','data-act="new-task"','ds-pri')):ico('plus',v==='projects'?'New project':'New meeting',`data-act="${v==='projects'?'new-project':'new-meeting'}"`,'ds-pri');
 el.innerHTML=tabs+scope+add;
}
const typing=()=>{const a=document.activeElement;return !!a&&!!section()?.contains(a)&&a.matches('textarea,input[type=search],input[type=text],input[type=range]');};
/* a redraw asked for by someone else (new data, sync) must not take the cursor away from someone typing */
function render(force){
 const root=$('tkRoot');if(!root)return;
 drawTop();badge();
 if(!force&&typing()){showStatus();return;}
 const v=view(),focus=document.activeElement&&root.contains(document.activeElement)?describe(document.activeElement):'';
 root.dataset.view=v;
 root.classList.toggle('tk-sheetopen',ui.open);
 document.body.classList.toggle('tk-sheet-on',ui.open&&visible());
 root.innerHTML=v==='projects'?projectsHTML():v==='meetings'?meetingsHTML():tasksHTML();
 if(focus)root.querySelector(focus)?.focus({preventScroll:true});
 grow(root);
}
function describe(el){
 if(el.id)return '#'+el.id;
 if(!el.dataset?.act)return '';
 let s=`[data-act="${el.dataset.act}"]`;
 if(el.dataset.id)s+=`[data-id="${CSS.escape(el.dataset.id)}"]`;
 if(el.dataset.v!=null)s+=`[data-v="${CSS.escape(el.dataset.v)}"]`;
 return el.classList.contains('tk-row')?'.tk-row'+s:s;
}
function grow(root){
 root.querySelectorAll('textarea').forEach(t=>{if(!t.scrollHeight)return;t.style.height='auto';t.style.height=Math.min(480,t.scrollHeight+2)+'px';});
}
function drawList(){
 const body=$('tkListBody');if(!body)return;
 const v=view();
 body.innerHTML=v==='projects'?projectCards(projectList()):v==='meetings'?meetingCards(meetingGroups()):listBodyHTML(allTasks());
}
/* called whenever the dashboard data changes: the bell, the sidebar badge and, if showing, the screen */
function draw(){
 const u=activeDashboardUser();
 const open=visibleTasksForUser(u).filter(t=>isOpen(t)&&!snoozedUntil(t.id));
 renderTaskBell(open,open.filter(t=>t.priority==='urgent'));
 render(false);
}
window.hdTasksDraw=draw;

function route(requested){
 const want=requested==='projects'||requested==='meetings'?requested:'tasks';
 if(want!==ui.view){ui.view=want;ui.open=false;ui.pop='';justDone.clear();}
 render(true);
}
window.hdTasksRoute=route;
function show(v){
 ui.view=v;ui.open=false;ui.pop='';justDone.clear();
 history.replaceState(null,'','#'+v);
 render(true);window.scrollTo({top:0,left:0,behavior:'auto'});
}

/* ---------- sheets ---------- */
let privateSheet=false;
const field=(id,label,control,cls='')=>`<div class="hds-f ${cls}"><label for="${id}">${label}</label>${control}</div>`;
const input=(id,value,type='text',extra='')=>`<input id="${id}" type="${type}" value="${E(value)}" ${extra}>`;
const textarea=(id,value,rows,ph='')=>`<textarea id="${id}" rows="${rows}" placeholder="${E(ph)}">${E(value)}</textarea>`;
const pick=(id,items,current,extra='')=>`<select id="${id}" ${extra}>${items.map(([v,l])=>`<option value="${E(v)}"${String(v)===String(current)?' selected':''}>${E(l)}</option>`).join('')}</select>`;
const part=(icon,title,body)=>`<section><h3 data-ic="${icon}">${title}</h3><div class="hds-g2">${body}</div></section>`;
function sheet(o){
 const form=document.createElement('form');form.id='tkForm';form.innerHTML=o.html;
 form.addEventListener('submit',e=>{e.preventDefault();if(o.submit(e)!==false){window.hdSheet.close(true);render(true);}});
 const opened=window.hdSheet.open({form,eyebrow:o.eyebrow,title:o.title,sub:o.sub,saveLabel:o.saveLabel,del:o.del,delLabel:o.delLabel,focus:o.focus,closed:()=>{privateSheet=false;}});
 if(opened)privateSheet=!!o.private;
}
const val=id=>String($(id)?.value||'').trim();

function taskSheet(){
 const u=activeDashboardUser(),people=Object.values(dashboardUserCatalog()).filter(x=>x.role!=='member');
 sheet({eyebrow:'Tasks',title:'New task',saveLabel:'Add task',focus:'#manualTaskTitle',
  html:part('report','Task',field('manualTaskTitle','Title',input('manualTaskTitle','','text','required maxlength="256"'),'full')
    +field('manualTaskPriority','Priority',pick('manualTaskPriority',[['low','Low'],['medium','Medium'],['high','High'],['urgent','Urgent']],'medium','data-seg'),'full')
    +field('manualTaskDue','Due',input('manualTaskDue','','date'))
    +(u.role==='division-director'?field('manualTaskAssignee','Assigned to',pick('manualTaskAssignee',people.map(x=>[x.id,x.id===u.id?`You · ${x.label}`:`${x.name} · ${x.label}`]),u.id)):'')
    +field('manualTaskTarget','Opens',pick('manualTaskTarget',[['tasks','No page'],['clubs','Clubs'],['area','Area / My Area'],['tli','TLI'],['contests','Contests'],['community','Community']],'tasks'))
    +field('manualTaskNotes','Notes',textarea('manualTaskNotes','',4),'full')),
  submit:e=>{
   if(!val('manualTaskTitle')){$('manualTaskTitle').focus();return false;}
   ui.status='open';ui.chip='open';saveManualTask(e);ui.sel=db.database.tasks[0]?.id||'';
  }});
}
function assignSheet(id){
 const t=db.database.tasks.find(x=>x.id===id);if(!t)return;
 const people=Object.values(dashboardUserCatalog()).filter(x=>x.role!=='member');
 sheet({eyebrow:'Tasks',title:'Assign to someone',sub:t.title,
  html:part('people','Person',field('tkWho','Assigned to',pick('tkWho',people.map(x=>[x.id,`${x.name} · ${x.label}`]),t.assignedUser),'full')),
  submit:()=>{t.assignedUser=$('tkWho').value;saveData();}});
}
function remindSheet(t){
 const current=noteOf(t.id)?.snoozeUntil||'';
 const nextMonday=addDays(today(),((8-new Date().getDay())%7)||7);
 const options=[[addDays(today(),1),'Tomorrow'],[addDays(today(),3),'In 3 days'],[nextMonday,'Next Monday'],['','On a date']];
 sheet({eyebrow:'Tasks',title:'Remind me later',sub:titleOf(t).full,saveLabel:'Set reminder',
  del:current&&current>today()?()=>{noteFor(t.id).snoozeUntil='';persist();window.hdSheet.close(true);draw();render(true);}:null,delLabel:'Remove the reminder',
  html:part('cal','Come back to it',field('tkWhen','When',pick('tkWhen',options,current>today()?'':options[0][0],'data-seg'),'full')
   +field('tkOn','Date (when “On a date” is chosen)',input('tkOn',current>today()?current:'','date',`min="${addDays(today(),1)}"`),'full'))
   +'<p class="tk-hint">Until then it moves to Later and stops counting as urgent. Only you see this.</p>',
  submit:()=>{
   const until=$('tkWhen').value||val('tkOn');
   if(!until||until<=today()){$('tkOn').focus();return false;}
   noteFor(t.id).snoozeUntil=until;persist();draw();
  }});
}
function dismissSheet(t){
 sheet({eyebrow:'Tasks',title:'Dismiss this task?',sub:titleOf(t).full,saveLabel:'Dismiss',focus:'#tkReason',
  html:part('report','Reason',field('tkReason','Reason (optional)',textarea('tkReason',window.hdgDismissDefault?.(t)||'',3),'full'))
   +'<p class="tk-hint">This does not change the underlying club or dashboard status.</p>',
  submit:()=>{dismissAutoTask(t.id,val('tkReason'));}});
}

function projectSheet(p){
 const isNew=!p;p=p||{name:'',status:'Active',priority:'Normal',due:'',goal:'',progressMode:'auto',progress:0};
 sheet({private:true,eyebrow:'Project',title:isNew?'New project':'Edit project',saveLabel:isNew?'Add project':'Save',focus:isNew?'#tkName':'',
  del:isNew?null:()=>{if(removeProject(p.id))window.hdSheet.close(true);},delLabel:'Delete project',
  html:part('report','Project',field('tkName','Name',input('tkName',p.name,'text','maxlength="256" placeholder="e.g. TLI planning"'),'full')
    +field('tkSt','Status',pick('tkSt',STATUS.map(s=>[s,s]),p.status,'data-seg'),'full')
    +field('tkPr','Priority',pick('tkPr',PRIO.map(s=>[s,s]),p.priority||'Normal','data-seg'))
    +field('tkDue','Target date',input('tkDue',p.due,'date'))
    +field('tkPm','Progress',pick('tkPm',[['auto','From actions'],['manual','Set by me']],p.progressMode==='manual'?'manual':'auto','data-seg'),'full')
    +field('tkGoal','Goal and key details',textarea('tkGoal',p.goal,5,'What does success look like? Who is involved?'),'full')),
  submit:()=>{
   const values={name:val('tkName'),status:$('tkSt').value,priority:$('tkPr').value,due:val('tkDue'),progressMode:$('tkPm').value,goal:val('tkGoal')};
   if(isNew){const row={id:newId('p'),progress:0,created:new Date().toISOString(),...values};W().projects.push(row);ui.pid=row.id;ui.view='projects';ui.pf=projectGroup(row);ui.pq='';ui.open=true;history.replaceState(null,'','#projects');}
   else{const row=P(p.id);if(!row)return;Object.assign(row,values);ui.pf=projectGroup(row);}
   persist();
  }});
}
function meetingSheet(m,pid){
 const isNew=!m;
 m=m||{projectId:pid||'',title:'',date:today(),start:'',end:'',tz:'WIB',repeat:'none',location:'',attendees:''};
 sheet({private:true,eyebrow:'Meeting',title:isNew?'New meeting':'Edit meeting',saveLabel:isNew?'Add meeting':'Save',focus:isNew?'#tkTitle':'',
  del:isNew?null:()=>{if(removeMeeting(m.id))window.hdSheet.close(true);},delLabel:'Delete meeting',
  html:part('cal','Meeting',field('tkTitle','Title',input('tkTitle',m.title,'text','maxlength="256" placeholder="e.g. TLI planning with Area Directors"'),'full')
    +field('tkProj','Project',pick('tkProj',[['','No project'],...W().projects.map(p=>[p.id,p.name||'Untitled project'])],m.projectId||''),'full')
    +field('tkDate','Date',input('tkDate',m.date,'date'))
    +field('tkRepeat','Repeat',pick('tkRepeat',REPEAT,m.repeat||'none'))
    +field('tkStart','Starts',input('tkStart',m.start,'time'))
    +field('tkEnd','Ends',input('tkEnd',m.end,'time'))
    +field('tkTz','Time zone',pick('tkTz',['WIB','WITA','WIT'].map(z=>[z,z]),m.tz||'WIB','data-seg'),'full'))
   +part('pin','Where and who',field('tkLoc','Where or link',input('tkLoc',m.location,'text','placeholder="Venue, Zoom or Google Meet link"'),'full')
    +field('tkPeople','Who is attending',input('tkPeople',m.attendees,'text','data-chips'),'full')),
  submit:()=>{
   const values={title:val('tkTitle'),projectId:$('tkProj').value,date:val('tkDate'),start:val('tkStart'),end:val('tkEnd'),tz:$('tkTz').value,repeat:$('tkRepeat').value,location:val('tkLoc'),attendees:val('tkPeople')};
   if(isNew){
    const row={id:newId('m'),agenda:'',notes:'',decisions:'',status:'scheduled',created:new Date().toISOString(),...values};
    W().meetings.push(row);ui.mid=row.id;ui.view='meetings';ui.mq='';ui.mp='';ui.open=true;history.replaceState(null,'','#meetings');
   }else{
    const row=M(m.id);if(!row)return;
    const moved=(row.projectId||'')!==values.projectId;
    Object.assign(row,values);
    if(moved)actionsOfMeeting(row.id).forEach(a=>{a.projectId=row.projectId;});
   }
   persist();
  }});
}
function actionSheet(a,ctx,cid){
 const isNew=!a;a=a||{text:'',owner:'',due:''};
 sheet({private:true,eyebrow:'Action item',title:isNew?'New action item':'Edit action item',saveLabel:isNew?'Add':'Save',focus:isNew?'#tkText':'',
  del:isNew?null:()=>{const w=W();w.actions=w.actions.filter(x=>x.id!==a.id);persist();window.hdSheet.close(true);draw();render(true);},delLabel:'Delete action item',
  html:part('report','Action item',field('tkText','What needs doing',input('tkText',a.text,'text','required maxlength="1000"'),'full')
   +field('tkOwner','Who',input('tkOwner',a.owner||'','text','maxlength="200"'))
   +field('tkOwnDue','Due',input('tkOwnDue',a.due||'','date'))),
  submit:()=>{
   const text=val('tkText');if(!text){$('tkText').focus();return false;}
   if(isNew){
    const m=ctx==='meeting'?M(cid):null;
    W().actions.push({id:newId('a'),text,owner:val('tkOwner'),due:val('tkOwnDue'),done:false,doneAt:'',projectId:ctx==='meeting'?(m?.projectId||''):cid,meetingId:ctx==='meeting'?cid:'',created:new Date().toISOString()});
   }else{const row=A(a.id);if(!row)return;row.text=text;row.owner=val('tkOwner');row.due=val('tkOwnDue');}
   persist();draw();
  }});
}
function updateSheet(pid){
 sheet({private:true,eyebrow:'Project',title:'New update',sub:P(pid)?.name,saveLabel:'Add',focus:'#tkText',
  html:part('pin','Progress log',field('tkText','What moved forward?',textarea('tkText','',4),'full')),
  submit:()=>{
   const text=val('tkText');if(!text){$('tkText').focus();return false;}
   W().updates.push({id:newId('u'),projectId:pid,date:today(),text});persist();
  }});
}

/* ---------- deleting, repeating, exporting ---------- */
function removeProject(id){
 const p=P(id);if(!p||!confirm(`Delete the project “${p.name||'Untitled'}” and its progress log? Its meetings and action items are kept, but no longer linked to it.`))return false;
 const w=W();
 w.projects=w.projects.filter(x=>x.id!==id);w.updates=w.updates.filter(u=>u.projectId!==id);
 w.meetings.forEach(m=>{if(m.projectId===id)m.projectId='';});w.actions.forEach(a=>{if(a.projectId===id)a.projectId='';});
 ui.pid='';ui.open=false;persist();render(true);return true;
}
function removeMeeting(id){
 const m=M(id);if(!m||!confirm(`Delete “${m.title||'this meeting'}”, its notes and its action items? This cannot be undone.`))return false;
 const w=W();
 w.meetings=w.meetings.filter(x=>x.id!==id);w.actions=w.actions.filter(a=>a.meetingId!==id);
 ui.mid='';ui.open=false;persist();render(true);return true;
}
function nextRepeat(m){
 if(!m.repeat||m.repeat==='none'||m.nextId||!m.date)return false;
 const date=m.repeat==='weekly'?addDays(m.date,7):m.repeat==='biweekly'?addDays(m.date,14):addMonths(m.date,1);
 const n={...m,id:newId('m'),date,status:'scheduled',agenda:'',notes:'',decisions:'',nextId:'',created:new Date().toISOString()};
 delete n.version;
 W().meetings.push(n);m.nextId=n.id;return true;
}
function copyMeeting(m){
 const n={...m,id:newId('m'),title:`${m.title||'Meeting'} (copy)`,status:'scheduled',notes:'',decisions:'',nextId:'',created:new Date().toISOString()};
 delete n.version;W().meetings.push(n);ui.mid=n.id;persist();render(true);
}
/* a copy of the project and its goal; meetings, actions and updates stay with the original */
function copyProject(p){
 const n={...p,id:newId('p'),name:`${p.name||'Project'} (copy)`,status:'Planning',progress:0,created:new Date().toISOString()};
 delete n.version;W().projects.push(n);ui.pid=n.id;ui.pf='Active';persist();render(true);
}
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);}
const safeName=s=>String(s||'meeting').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-').slice(0,60)||'meeting';
const icsText=s=>String(s||'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
function exportIcs(m){
 const d=String(m.date||'').replace(/-/g,'');if(!d){flash('Set a date first, then download the calendar file');return;}
 const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
 const off=TZ[m.tz||'WIB']||7,utc=t=>{const [y,mo,da]=m.date.split('-').map(Number),[h,mi]=String(t).split(':').map(Number);const x=new Date(Date.UTC(y,mo-1,da,h-off,mi));return `${x.getUTCFullYear()}${pad(x.getUTCMonth()+1)}${pad(x.getUTCDate())}T${pad(x.getUTCHours())}${pad(x.getUTCMinutes())}00Z`;};
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Hello Division G//Projects and Meetings//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:${m.id}@hello-division-g`,`DTSTAMP:${stamp}`];
 if(m.start){lines.push(`DTSTART:${utc(m.start)}`);lines.push(`DTEND:${utc(m.end||(String((+m.start.slice(0,2)+1)%24).padStart(2,'0')+m.start.slice(2)))}`);}
 else{lines.push(`DTSTART;VALUE=DATE:${d}`,`DTEND;VALUE=DATE:${String(addDays(m.date,1)).replace(/-/g,'')}`);}
 lines.push(`SUMMARY:${icsText(m.title||'Meeting')}`);
 if(m.location)lines.push(`LOCATION:${icsText(m.location)}`);
 const desc=[P(m.projectId)?`Project: ${P(m.projectId).name}`:'',m.attendees?`Attending: ${m.attendees}`:'',m.agenda?`Agenda:\n${m.agenda}`:''].filter(Boolean).join('\n\n');
 if(desc)lines.push(`DESCRIPTION:${icsText(desc)}`);
 lines.push('BEGIN:VALARM','TRIGGER:-PT30M','ACTION:DISPLAY','DESCRIPTION:Meeting reminder','END:VALARM','END:VEVENT','END:VCALENDAR');
 download(`${safeName(m.title)}-${m.date}.ics`,lines.join('\r\n'),'text/calendar');flash('Calendar file downloaded');
}
function exportMd(p){
 const out=[`# ${p.name||'Project'}`,'',`- Status: ${p.status||''}`,`- Priority: ${p.priority||'Normal'}`,...(p.due?[`- Target date: ${nice(p.due)}`]:[]),`- Progress: ${progressOf(p)}%`,''];
 if(p.goal)out.push('## Goal & key details','',p.goal,'');
 const ups=W().updates.filter(u=>u.projectId===p.id).sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
 if(ups.length){out.push('## Progress log','');ups.forEach(u=>out.push(`- ${nice(u.date)}: ${u.text}`));out.push('');}
 const line=x=>`- [${x.done?'x':' '}] ${x.text}${x.owner?` — ${x.owner}`:''}${x.due?` (due ${nice(x.due)})`:''}`;
 const ms=meetingsOf(p.id);
 if(ms.length){out.push('## Meetings','');ms.forEach(m=>{
  out.push(`### ${nice(m.date)} — ${m.title||'Meeting'} (${MSTAT[m.status]||''})`,'');
  if(timeRange(m)||m.location)out.push([timeRange(m),m.location].filter(Boolean).join(' · '),'');
  if(m.attendees)out.push(`**Attending:** ${m.attendees}`,'');
  if(m.agenda)out.push('**Agenda**','',m.agenda,'');
  if(m.notes)out.push('**Notes**','',m.notes,'');
  if(m.decisions)out.push('**Decisions**','',m.decisions,'');
  const a=actionsOfMeeting(m.id);if(a.length){out.push('**Action items**','');a.forEach(x=>out.push(line(x)));out.push('');}
 });}
 const loose=actionsOfProject(p.id).filter(a=>!a.meetingId);
 if(loose.length){out.push('## Other action items','');loose.forEach(x=>out.push(line(x)));out.push('');}
 download(`${safeName(p.name||'project')}-notes.md`,out.filter(l=>l!==undefined).join('\n'),'text/markdown');flash('Notes exported');
}

/* ---------- website backup import ---------- */
async function chooseBackup(file){
 if(!canPrivate()||!file)return;
 const checked=generation;preview=null;reading=true;render(true);
 try{
  const prepared=await workspace.previewImport(JSON.parse(await file.text()));
  if(checked===generation&&canPrivate()){preview=prepared;message='';}
 }catch(_){
  if(checked===generation&&canPrivate())message='That file is not a supported offline Projects backup.';
 }finally{
  if(checked===generation&&canPrivate()){reading=false;render(true);}
 }
}
async function confirmImport(){
 if(!preview||!canPrivate())return;
 const prepared=preview,checked=generation;
 preview=null;render(true);
 try{await workspace.importBackup(prepared);}
 catch(_){if(checked===generation&&canPrivate())flash('Could not queue the import. Select the file and try again.');}
}

/* ---------- clicks and typing ---------- */
function setDone(a,done){a.done=done;a.doneAt=done?new Date().toISOString():'';}
function tick(id){
 const t=allTasks().find(x=>x.id===id);if(!t)return;
 if(!t.completed)justDone.add(id);else justDone.delete(id);
 if(t.type==='action'){const a=A(t.actionId);if(!a)return;setDone(a,!a.done);persist();draw();render(true);}
 else{toggleManualTask(id);render(true);}
}
function openDetail(){
 ui.open=true;render(true);
 const d=$('tkDetail');if(d&&matchMedia('(max-width:820px)').matches){d.scrollTop=0;d.querySelector('.tk-close button')?.focus({preventScroll:true});}
}
function onClick(e){
 const b=e.target.closest('[data-act]');if(!b)return;
 const act=b.dataset.act,id=b.dataset.id,v=b.dataset.v;
 if(act!=='pop'&&ui.pop&&!b.closest('.tk-pop:not(.is-menu)'))ui.pop='';
 if(act==='view')show(v);
 else if(act==='area'){ui.area=v;ui.sel='';render(true);}
 else if(act==='chip'){ui.chip=v;ui.status='open';ui.sel='';justDone.clear();render(true);}
 else if(act==='group'){ui.group=v;render(true);}
 else if(act==='later'){ui.later=!ui.later;render(true);}
 else if(act==='past'){ui.past=!ui.past;render(true);}
 else if(act==='pf'){ui.pf=v;ui.pid='';ui.pq='';render(true);}
 else if(act==='pop'){ui.pop=ui.pop===v?'':v;render(true);}
 else if(act==='tick')tick(id);
 else if(act==='open-task'){ui.sel=id;openDetail();}
 else if(act==='close-detail'){ui.open=false;render(true);}
 else if(act==='go'){
  const t=allTasks().find(x=>x.id===id);if(!t)return;
  if(t.type==='action'){if(t.meetingId){ui.mid=t.meetingId;ui.mq='';ui.mp='';show('meetings');openDetail();}else{const p=P(t.projectId);if(!p)return;ui.pid=p.id;ui.pf=projectGroup(p);ui.pq='';show('projects');openDetail();}}
  else openTaskTarget(t.target||'tasks',t.clubNumber||'');
 }
 else if(act==='new-task')taskSheet();
 else if(act==='assign')assignSheet(id);
 else if(act==='remind'){const t=allTasks().find(x=>x.id===id);if(t)remindSheet(t);}
 else if(act==='dismiss'){const t=allTasks().find(x=>x.id===id);if(t)dismissSheet(t);}
 else if(act==='restore'){restoreAutoTask(id);render(true);}
 else if(act==='del-task'){deleteManualTask(id);render(true);}
 else if(!canPrivate())return;
 else if(act==='new-project')projectSheet(null);
 else if(act==='new-meeting')meetingSheet(null,b.dataset.pid||ui.mp||'');
 else if(act==='open-project'){const p=P(id);if(!p)return;ui.pid=id;ui.pf=projectGroup(p);if(view()!=='projects'){ui.pq='';show('projects');}openDetail();}
 else if(act==='open-meeting'){ui.mid=id;if(view()!=='meetings'){ui.mq='';ui.mp='';show('meetings');}openDetail();}
 else if(act==='edit-project'){const p=P(id);if(p)projectSheet(p);}
 else if(act==='edit-meeting'){const m=M(id);if(m)meetingSheet(m);}
 else if(act==='set-status'){const p=P(ui.pid);if(!p)return;p.status=v;ui.pf=projectGroup(p);persist();render(true);}
 else if(act==='dup-project'){const p=P(id);if(p)copyProject(p);}
 else if(act==='del-project')removeProject(id);
 else if(act==='del-meeting')removeMeeting(id);
 else if(act==='meeting-status'){const m=M(id);if(!m)return;m.status=b.dataset.s;const again=m.status==='done'&&nextRepeat(m);persist();render(true);flash(again?'Marked done — next meeting scheduled':'Updated');}
 else if(act==='ics'){const m=M(id);if(m)exportIcs(m);}
 else if(act==='export-md'){const p=P(id);if(p)exportMd(p);}
 else if(act==='dup-meeting'){const m=M(id);if(m)copyMeeting(m);}
 else if(act==='add-action')actionSheet(null,b.dataset.ctx,id);
 else if(act==='edit-action'){const a=A(id);if(a)actionSheet(a);}
 else if(act==='tick-action'){const a=A(id);if(!a)return;setDone(a,!a.done);persist();draw();render(true);}
 else if(act==='add-update')updateSheet(id);
 else if(act==='del-update'){const w=W();w.updates=w.updates.filter(u=>u.id!==id);persist();render(true);}
 else if(act==='sync'){message='';showStatus();void workspace.sync().catch(()=>flash('Could not sync. Try again.'));}
 else if(act==='choose-backup')$('pwBackupFile')?.click();
 else if(act==='confirm-import')void confirmImport();
 else if(act==='cancel-import'){preview=null;render(true);}
 else if(act==='discard-blocked'&&confirm('Discard the edit that is blocking sync?'))void workspace.discard(cloudState.blockedRequest).catch(()=>flash('Could not discard the edit.'));
}
function onInput(e){
 const el=e.target;
 if(el.id==='tkSearch'){
  const v=view();if(v==='projects')ui.pq=el.value;else if(v==='meetings')ui.mq=el.value;else ui.q=el.value;
  drawList();return;
 }
 if(el.dataset.note!==undefined){noteFor(el.dataset.note).note=el.value;persist();grow(el.parentElement);return;}
 if(el.dataset.m!==undefined){if(!canPrivate())return;const m=M(el.dataset.m);if(!m)return;m[el.dataset.f]=el.value;persist();grow(el.parentElement);return;}
 if(el.id==='tkProgress'){const p=P(ui.pid);if(!p)return;p.progress=clamp(el.value);const n=$('pwPct');if(n){n.textContent=p.progress+'%';n.parentElement.style.setProperty('--pct',p.progress);}persist();}
}
function onChange(e){
 const el=e.target;
 if(el.id==='tkType'){ui.type=el.value;ui.sel='';render(true);}
 else if(el.id==='tkPrio'){ui.prio=el.value;ui.sel='';render(true);}
 else if(el.id==='tkStatus'){ui.status=el.value;ui.chip='open';ui.sel='';justDone.clear();render(true);}
 else if(el.id==='tkProject'){ui.mp=el.value;ui.mid='';render(true);}
 else if(el.id==='pwBackupFile'){void chooseBackup(el.files[0]);}
 else if(el.id==='tkPriority'||el.id==='tkMode'){const p=P(ui.pid);if(!p)return;if(el.id==='tkPriority')p.priority=el.value;else{if(el.value==='manual'&&p.progressMode!=='manual')p.progress=progressOf(p);p.progressMode=el.value;}persist();render(true);}
 else if(el.id==='tkProgress'){render(true);}
}
function onKey(e){
 if(e.key!=='Escape'||window.hdSheet?.isOpen())return;
 if(ui.pop){ui.pop='';render(true);}
 else if(ui.open&&visible()&&matchMedia('(max-width:820px)').matches){ui.open=false;render(true);}
}

/* ---------- website: the private workspace tells us when it changes ---------- */
function refreshAccess(next){
 const previous=cloudState;
 cloudState=next;
 if(!(next.loaded&&authorised())){
  /* signed out or no longer allowed: nothing private stays on the screen or in memory */
  generation++;cloud=model.editorState([]);before=model.editorState([]);preview=null;reading=false;message='';
  if(privateSheet)window.hdSheet?.close(true);
  Object.assign(ui,{pid:'',mid:'',pq:'',mq:'',mp:'',sel:'',q:'',open:false,pop:''});
  $('tkRoot')?.replaceChildren();
  draw();render(true);return;
 }
 const latest=model.editorState(next.items);
 const changed=model.changesBetween(before,latest).length>0;
 cloud=latest;before=structuredClone(latest);
 if(message==='Saving on this device…')message='';
 const controls=!previous||!previous.loaded||previous.imported!==next.imported||previous.importing!==next.importing||previous.blockedRequest!==next.blockedRequest||
  (previous.recovery||[]).map(i=>i.request_id).join()!==(next.recovery||[]).map(i=>i.request_id).join();
 if(changed||controls)render(false);else{showStatus();badge();}
}

/*__SEED__*/

function mount(){
 const root=$('tkRoot'),sec=section();if(!root||!sec||root.dataset.mounted)return;root.dataset.mounted='1';
 root.addEventListener('click',onClick);root.addEventListener('input',onInput);root.addEventListener('change',onChange);
 document.addEventListener('keydown',onKey);
 document.addEventListener('click',e=>{if(ui.pop&&!e.target.closest('.tk-popwrap')){ui.pop='';render(false);}});
 new MutationObserver(()=>{if(!sec.hidden)render(true);else drawTop();}).observe(sec,{attributes:true,attributeFilter:['hidden']});
 const hash=location.hash.slice(1);ui.view=hash==='projects'||hash==='meetings'?hash:'tasks';
 if(WEB)workspace.subscribe(refreshAccess);else seed();
 draw();
}
if(!WEB){
 /* other parts of the app read the offline workspace through this */
 window.pwWorkspaceV614={render:()=>render(false),badge,store:W};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
