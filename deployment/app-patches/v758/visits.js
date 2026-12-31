/* v758: Area Director visit reports as their own screen, #visit-reports. The email import, the report records,
   the visit rules, the merge and the downloads are the app's own functions; only the screen is new. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const H=v=>esc(v==null?'':v);
/* hand-added tasks are kept in the offline file only; the website's shared record refuses them */
const WEB=!!(window.hdgPersonalWorkspace&&window.hdgProjectsModel);
/* Area Directors read their own area's reports, as before; every change below also checks this */
const readOnly=()=>activeDashboardUser().role==='area-director';

/* ---------- icons ---------- */
const ICON={
 search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
 sort:'<path d="M7 5v14m0 0-3-3m3 3 3-3M17 19V5m0 0-3 3m3-3 3 3"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 check:'<path d="m5 12 4 4 10-10"/>',
 x:'<path d="m6 6 12 12M18 6 6 18"/>',
 mailin:'<path d="M12 19H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5M3 7l9 6 9-6M18 14v7m0 0-3-3m3 3 3-3"/>',
 mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
 down:'<path d="M12 4v12m0 0-5-5m5 5 5-5M5 20h14"/>',
 file:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
 pen:'<path d="M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3"/>',
 dots:'<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
 trash:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
 open:'<path d="M7 17 17 7M9 7h8v8"/>',
 pin:'<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 flag:'<path d="M5 21V4h11l-2 4 2 4H5"/>',
 task:'<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 3h6v4H9zM9 14l2 2 4-4"/>',
 up:'<path d="M7 17 17 7M9 7h8v8"/>',
 dn:'<path d="M7 7l10 10M17 9v8H9"/>',
 same:'<path d="M5 12h14M14 7l5 5-5 5"/>'
};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const ico=(icon,label,attrs='',cls='ds-quiet')=>`<button type="button" class="ds-btn ds-m ${cls} ds-ico" aria-label="${H(label)}" ${attrs}>${svg(icon)}</button>`;

/* ---------- the data, read through the app's own functions ---------- */
const bare=v=>String(v||'').replace(/^0+/,'');
const today=()=>cspCalendarDate();
const deadlineOf=round=>round===1?hdgDeadlines().visitR1:hdgDeadlines().visitR2;
const currentRound=()=>today()>=hdgDeadlines().visitR2Start?2:1;
const areaCodes=()=>(db.areas||[]).map(a=>a.code);
/* an Area's colour goes by its place in the Area list; it only marks which Area something is */
const toneOf=code=>`var(--ds-area-${Math.max(0,areaCodes().indexOf(code))%4+1})`;
const directorOf=code=>String((db.areas||[]).find(a=>a.code===code)?.director||'').trim();

const ui={round:0,area:'',chip:'all',q:'',sel:'',sort:'new',legacy:false,open:false,pop:'',mark:''};
const shownArea=()=>readOnly()?activeDashboardUser().area:ui.area;
const inArea=code=>!shownArea()||code===shownArea();
const clubsShown=()=>roleClubs().filter(c=>inArea(c.area));
const clubOf=r=>(db.clubs||[]).find(c=>(r.clubId&&c.id===r.clubId)||(bare(r.clubNumber)&&bare(c.number)===bare(r.clubNumber)));
const shortName=c=>(taskClubShortName({clubNumber:c.number})||c.name||'');
const rowName=r=>{const c=clubOf(r);return c?shortName(c):(r.clubName||'Club visit');};
const authorOf=r=>v730Author(r)||directorOf(r.area);
const isDone=r=>['Completed','Submitted'].includes(String(r.status||''));
const isEmail=r=>!!(r.rawEml||r.sourceFilename||/email/i.test(String(r.source||'')));
const words=v=>String(v||'').toLowerCase().replace(/\s+/g,' ').trim().replace(/expectation\b/,'expectations').replace(/concern\b/,'concerns');

/* ---------- ratings: a field's scale is its form's own list of words, lowest first ---------- */
const PARTS=[['meetingObservationScore','reportMeetingScore','Meeting','meetingObservation'],['clubExperienceScore','reportExperienceScore','Club experience','clubExperience'],
 ['clubSupportScore','reportSupportScore','Club support','clubSupport'],['clubConcernsScore','reportConcernsScore','Concerns','clubConcerns']];
const scaleOf=id=>[...($(id)?.options||[])].filter(o=>o.value&&!o.dataset.stored).map(o=>o.value);
function rating(r,field,id){
 const value=v730Has(r?.[field])?String(r[field]).trim():'',scale=scaleOf(id);
 const step=scale.findIndex(x=>words(x)===words(value))+1,at=value?v730Level(field,value):null;
 let tone='';
 if(at){
  if(field==='clubConcernsScore')tone=at.level===1?'bad':at.level===2?'warn':'good';
  else if(field==='summaryScore')tone=at.level===1?'warn':at.level===2?'blue':'good';
  else tone=at.level===1?'warn':'blue';
 }
 return {value,step,of:scale.length,tone,level:at?at.level:0};
}
const bar=(x,cls)=>`<span class="${cls} t-${x.tone||'none'}" aria-hidden="true">${Array.from({length:x.of},(_,i)=>`<i${i<x.step?' class="on"':''}></i>`).join('')}</span>`;
const overall=r=>rating(r,'summaryScore','reportSummaryScore');

/* ---------- concerns and follow-up ---------- */
const NOTHING=/^\s*(none|no|n\/?a|nil|[—–-]*)\s*\.?\s*$/i;
const notesOf=r=>NOTHING.test(String(r.concernsNotes||''))?'':String(r.concernsNotes).trim();
/* what the Area Director wrote under Club Concerns in the TI email: not the score, the fixed questions or bare yes/no */
function emailConcernLines(r){
 const lines=String(r.sections?.clubConcerns||'').split('\n').map(s=>s.trim()).filter(Boolean),written=[],yes=[];
 let question='';
 for(const line of lines){
  if(/^score\s*:/i.test(line))continue;
  if(/^(are there any|do you anticipate|as area director, do you anticipate)/i.test(line)){question=line;continue;}
  if(NOTHING.test(line))continue;
  if(/^yes\s*\.?$/i.test(line)){if(/^are there any|needing support/i.test(question))yes.push(`${question} Yes`);continue;}
  written.push(line);
 }
 return written.length?written:yes;
}
const concernText=r=>notesOf(r)||emailConcernLines(r).join('\n');
/* concern notes, or a Club Concerns score of Minor, Moderate or Major */
const hasConcern=r=>{if(notesOf(r))return true;const at=v730Has(r.clubConcernsScore)?v730Level('clubConcernsScore',r.clubConcernsScore):null;return !!at&&at.level<3;};
const needsFollowUp=r=>hasConcern(r)&&!r.followedUpAt;

/* ---------- which reports ---------- */
/* v774: on the website an Area Director sees their own Area only; unset (offline) or null means all */
const visitReports=()=>roleScopedReports().filter(r=>r.type==='clubVisit'&&(!window.hdgVisitAreas||window.hdgVisitAreas.includes(r.area)));
const legacyReports=()=>roleScopedReports().filter(r=>r.type!=='clubVisit'&&inArea(r.area));
const roundReports=()=>visitReports().filter(r=>n(r.round)===ui.round&&inArea(r.area||clubOf(r)?.area));
const CHIPS=[['all','All',()=>true],['done','Completed',isDone],['draft','Drafts',r=>r.status==='Draft'],['follow','Needs follow-up',needsFollowUp]];
function searchText(r){
 return [r.clubName,rowName(r),hdgClubNo(r.clubNumber),r.area,authorOf(r),r.period,r.nextGoals,r.observations,r.supportNeeded,r.concernsNotes,r.futureLeaders,r.eventsPlanned,
  r.challenges,r.nextPlan,r.successor,...Object.values(r.sections||{})].filter(Boolean).join(' ').toLowerCase();
}
const byDate=(a,b)=>String(b.date||'').localeCompare(String(a.date||''));
const SORTS=[['new','Newest first',byDate],['club','Club name',(a,b)=>rowName(a).localeCompare(rowName(b))||byDate(a,b)],
 ['area','Area',(a,b)=>String(a.area||'').localeCompare(String(b.area||''))||rowName(a).localeCompare(rowName(b))],
 ['score','Overall score',(a,b)=>overall(b).step-overall(a).step||byDate(a,b)]];
function listed(){
 let list=ui.legacy?legacyReports():roundReports().filter(CHIPS.find(c=>c[0]===ui.chip)[2]);
 const q=ui.q.trim().toLowerCase();
 if(q)list=list.filter(r=>searchText(r).includes(q));
 return [...list].sort(SORTS.find(s=>s[0]===ui.sort)[2]);
}
const selected=()=>roleScopedReports().find(r=>r.id===ui.sel)||null;

/* one club in one round: done, a draft, past the deadline or not visited yet */
function tileState(c,round){
 if(clubVisitCompleted(c,round))return 'done';
 if(clubVisitReport(c,round)?.status==='Draft')return 'draft';
 return hdgVisitState(c,round).state==='overdue'?'late':'need';
}
const doneCount=(list,round)=>list.filter(c=>clubVisitCompleted(c,round)).length;

/* ---------- the parts of the screen ---------- */
function summaryHTML(){
 const list=clubsShown(),round=ui.round,done=doneCount(list,round),drafts=list.filter(c=>tileState(c,round)==='draft').length,left=list.length-done-drafts;
 const due=deadlineOf(round),days=Math.round((Date.parse(due)-Date.parse(today()))/86400000);
 const missed=round===2?list.length-doneCount(list,1):0;
 return `<p class="vr-sum">
  <span><i class="vr-mark t-good"></i><b>${done}</b> <em>of ${list.length} Round ${round} visits done</em></span>
  <span><i class="vr-mark t-warn"></i><b>${drafts}</b> <em>${drafts===1?'draft':'drafts'}</em></span>
  <span><b>${left}</b> <em>still to visit</em></span>
  <span class="${days<0?'is-late':''}">${svg('flag')}<em>deadline</em> <b>${H(hdgDayMonth(due))}</b> <em>· ${days<0?`${-days} ${days===-1?'day':'days'} ago`:days===0?'today':`${days} ${days===1?'day':'days'} left`}</em></span>
  ${missed?`<span><i class="vr-mark t-bad"></i><b>${missed}</b> <em>Round 1 ${missed===1?'visit':'visits'} never reported</em></span>`:''}
 </p>`;
}
const TILE_WORD={done:'done',draft:'draft',late:'past the deadline',need:'not visited yet'};
function boardHTML(){
 const round=ui.round,all=clubsShown(),ro=readOnly();
 const rows=areaCodes().filter(inArea).map(code=>{
  const list=all.filter(c=>c.area===code);
  if(!list.length)return '';
  const done=doneCount(list,round),late=list.some(c=>tileState(c,round)==='late');
  const tiles=list.map(c=>{
   const state=tileState(c,round),r=clubVisitReport(c,round),can=!!r||!ro;
   const what=r?'Open the report':ro?'No report':'Add a report';
   return `<button type="button" class="vr-tile is-${state}" data-act="tile" data-id="${H(c.id)}"${can?'':' disabled'}${r&&r.id===ui.sel?' aria-current="true"':''}${ui.mark===c.id?' data-mark':''} aria-label="${H(`${c.name}: ${TILE_WORD[state]}. ${what}`)}" title="${H(`${c.name}: ${TILE_WORD[state]}`)}">${state==='done'?svg('check'):state==='draft'?svg('pen'):''}<span>${H(shortName(c))}</span></button>`;
  }).join('');
  return `<div class="vr-brow" style="--area:${toneOf(code)}">
   <div class="vr-who"><span class="vr-ab">${H(code)}</span><div><p>${H(directorOf(code)||`Area ${code}`)}</p><small>${list.length} ${list.length===1?'club':'clubs'}</small></div></div>
   <div class="vr-tiles">${tiles}</div>
   <span class="vr-pill ${done===list.length?'p-good':late?'p-bad':''}">${done} / ${list.length}</span>
  </div>`;
 }).join('');
 return `<section class="vr-card vr-board" aria-label="Visit board">
  <header><h2>Visit board · Round ${round}</h2><small>Each tile is a club. Click to open its report.</small></header>
  ${rows||'<p class="vr-empty">No clubs in this view.</p>'}
  <p class="vr-legend"><span><i class="k-done"></i>Report done</span><span><i class="k-draft"></i>Draft</span><span><i class="k-need"></i>Not visited yet</span><span><i class="k-late"></i>Past the deadline</span></p>
 </section>`;
}
const statusPill=r=>`<span class="vr-pill ${isDone(r)?'p-good':r.status==='Draft'?'p-warn':''}">${H(r.status||'Completed')}</span>`;
function rowHTML(r){
 const at=`data-act="open" data-id="${H(r.id)}" role="button" tabindex="0" style="--area:${toneOf(r.area)}"${r.id===ui.sel?' aria-current="true"':''}`;
 if(r.type!=='clubVisit')return `<div class="vr-row is-legacy" ${at}><span class="vr-tileicon">${svg('file')}</span><span class="vr-tt"><b>${H(r.area||'Area report')}</b><small>${H(r.period||'Legacy narrative report')}</small></span><span></span><span class="vr-pill">Legacy</span><span></span></div>`;
 const x=overall(r),mail=isEmail(r),number=hdgClubNo(r.clubNumber||clubOf(r)?.number);
 return `<div class="vr-row" ${at}>
  <span class="vr-tileicon">${svg('pin')}</span>
  <span class="vr-tt"><b>${H(rowName(r))} · Round ${n(r.round)||1}</b><small>${H([r.area,number?`Club ${number}`:'',r.date?prettyDate(r.date):'No date',authorOf(r)].filter(Boolean).join(' · '))}</small></span>
  <span class="vr-scorebox" title="${H(`Overall: ${x.value||'not recorded yet'}`)}">${bar(x,'vr-score')}<span class="vr-sr">Overall: ${H(x.value||'not recorded')}</span></span>
  ${statusPill(r)}
  <span class="vr-src" role="img" aria-label="${mail?'From the TI email':'Added by hand'}" title="${mail?(r.rawEml?'Imported from the TI email · source saved':'Imported from the TI email'):'Added by hand'}">${svg(mail?'mail':'pen')}</span>
 </div>`;
}
function rowsHTML(){
 const list=listed();
 if(list.length)return list.map(rowHTML).join('');
 const none=ui.legacy?'No older narrative reports.':ui.q?'No report matches that search.':ui.chip!=='all'?'No report in this group.':`No Round ${ui.round} reports yet.`;
 return `<p class="vr-empty">${none}</p>`;
}
function chipsHTML(){
 const round=roundReports();
 return CHIPS.map(([key,label,test])=>`<button type="button" class="ds-chip" data-act="chip" data-v="${key}" aria-pressed="${!ui.legacy&&ui.chip===key}">${label} <b>${round.filter(test).length}</b></button>`).join('');
}
function listHTML(){
 const legacy=legacyReports().length;
 const menu=ui.pop==='sort'?`<div class="vr-pop" role="menu">${SORTS.map(([k,l])=>`<button type="button" role="menuitemradio" aria-checked="${ui.sort===k}" data-act="setsort" data-v="${k}">${l}</button>`).join('')}${legacy?`<button type="button" role="menuitemcheckbox" aria-checked="${ui.legacy}" data-act="legacy">Legacy reports (${legacy})</button>`:''}</div>`:'';
 const foot=ui.legacy?'Older narrative reports, kept as written.':[`Round ${ui.round===1?2:1} reports: switch at the top.`,legacy?`${legacy} older narrative ${legacy===1?'report is':'reports are'} under “Legacy” in the sort menu.`:''].filter(Boolean).join(' ');
 return `<section class="vr-card vr-list" aria-label="Report list">
  <div class="vr-lh">
   <label class="vr-srch">${svg('search')}<input type="search" id="vrSearch" value="${H(ui.q)}" placeholder="Search reports, clubs or notes" aria-label="Search reports, clubs or notes"></label>
   <div class="vr-chips" id="vrChips">${chipsHTML()}</div>
   <span class="vr-popwrap">${ico('sort','Sort the list',`data-act="pop" data-v="sort" aria-haspopup="menu" aria-expanded="${ui.pop==='sort'}"`)}${menu}</span>
  </div>
  <div id="vrRows">${rowsHTML()}</div>
  <p class="vr-foot">${H(foot)}</p>
 </section>`;
}

/* a long note as the Area Director wrote it; "Item: Rating — comment." text is shown one row per item (v730 rules) */
function noteHTML(raw){
 const text=String(v730Text(raw)||'').trim(),entries=v730Entries(String(raw).trim());
 if(entries)return `<ul class="vr-items">${entries.map(e=>`<li${e.level===1?' class="is-low"':''}>${e.label?`<p><b>${H(e.label)}</b>${e.level?` <span class="vr-pill${e.level===1?' p-warn':''}">${H(e.word)}</span>`:''}</p>`:''}${e.comment.trim()?`<p>${H(v730Text(e.comment.trim()))}</p>`:''}</li>`).join('')}</ul><details class="vr-more"><summary>Show original</summary><p class="vr-pre">${H(raw)}</p></details>`;
 if(text.length>420)return `<details class="vr-more is-clamp"><summary><span class="vr-short">${H(text.slice(0,360).replace(/\s+\S*$/,''))}… <u>Read more</u></span><span class="vr-less"><u>Show less</u></span></summary><p class="vr-pre">${H(text)}</p></details>`;
 return `<p class="vr-pre">${H(text)}</p>`;
}
const block=(title,body,extra='')=>`<section class="vr-tx"><h3>${title}</h3>${body}${extra}</section>`;
function partsHTML(r){
 const club=clubOf(r),first=n(r.round)===2&&club?clubVisitReport(club,1):null;
 return PARTS.map(([field,id,label,section])=>{
  const x=rating(r,field,id),before=first?rating(first,field,id):null;
  let mark='';
  if(before&&before.value){
   const move=x.step&&before.step?(x.step>before.step?'up':x.step<before.step?'dn':'same'):'same';
   mark=`<span class="vr-r1 is-${move}" role="img" aria-label="Round 1: ${H(before.value)}" title="Round 1: ${H(before.value)}">${x.value?svg(move):''}R1</span>`;
  }
  const short=x.value.replace(/ Expectations?$/i,'').replace(/^No Concerns?$/i,'None').replace(/ Concerns?$/i,'');
  const head=`<span class="vr-pl">${label}</span>${bar(x,'vr-scale')}<span class="vr-pw${field==='clubConcernsScore'&&x.tone&&x.tone!=='good'?' is-warn':''}">${H(short||'—')}${mark}</span>`;
  const text=String(r.sections?.[section]||'').trim();
  return text?`<details class="vr-part" data-part="${section}"><summary title="Show what was written under ${H(label)}">${head}</summary><p class="vr-pre">${H(v730Text(text))}</p></details>`:`<div class="vr-part">${head}</div>`;
 }).join('');
}
const taskFor=r=>(db.database?.tasks||[]).find(t=>t.reportId===r.id);
const areaDirectorUser=code=>Object.values(dashboardUserCatalog()).find(u=>u.role==='area-director'&&u.area===code);
function concernHTML(r){
 const ro=readOnly(),notes=notesOf(r),text=concernText(r),flag=hasConcern(r);
 let body=text?noteHTML(text):`<p class="vr-dim">${flag?'No written notes.':'Nothing recorded.'}</p>`;
 if(text&&!notes)body=`<p class="vr-from">${svg('mail')}From the TI email</p>`+body;
 let extra='';
 const when=r.followedUpAt?prettyDate(String(r.followedUpAt).slice(0,10)):'';
 if(!ro&&(flag||r.followedUpAt))extra+=`<button type="button" class="vr-tick" role="checkbox" aria-checked="${!!r.followedUpAt}" data-act="follow" data-id="${H(r.id)}"><i>${svg('check')}</i><span>Followed up${when?` <small>${H(when)}</small>`:''}</span></button>`;
 else if(ro&&when)extra+=`<p class="vr-dim">Followed up ${H(when)}</p>`;
 if(!ro&&!WEB&&flag){
  const ad=areaDirectorUser(r.area),who=ad?ad.shortName:'you',task=taskFor(r);
  extra+=task
   ?`<div class="vr-turn">${svg('task')}<span>A task for this is on the list${task.completed?', done':''}.</span>${ico('open','Open the task list','data-act="goto-tasks"')}</div>`
   :`<div class="vr-turn">${svg('task')}<span>Turn this into a task for ${H(who)}</span>${ico('plus','Create a follow-up task',`data-act="task" data-id="${H(r.id)}"`)}</div>`;
 }
 return block('Concerns and follow-up',body,extra);
}
function panelHTML(r){
 const ro=readOnly(),waiting=!r&&ui.mark?roleClubs().find(c=>c.id===ui.mark):null;
 if(waiting)return `<div class="vr-blank"><h2>${H(waiting.name)}</h2><p>No Round ${ui.round} report yet.</p>${ro?'':`<button type="button" class="ds-btn ds-m ds-pri" data-act="tile" data-id="${H(waiting.id)}">${svg('plus')}<span>Add report</span></button>`}</div>`;
 if(!r)return `<div class="vr-blank"><h2>No report selected</h2><p>${ro?'Choose a report from the list or the visit board.':'Choose a report, import a Toastmasters visit email or add one by hand.'}</p></div>`;
 const more=ui.pop==='more'?`<div class="vr-pop" role="menu">${r.rawEml?`<button type="button" role="menuitem" data-act="source" data-id="${H(r.id)}">${svg('mail')}Show the original email</button>`:''}<button type="button" role="menuitem" class="is-bad" data-act="del" data-id="${H(r.id)}">${svg('trash')}Delete report</button></div>`:'';
 const moreBtn=ro?'':`<span class="vr-popwrap">${ico('dots','More: delete',`data-act="pop" data-v="more" aria-haspopup="menu" aria-expanded="${ui.pop==='more'}"`)}${more}</span>`;
 if(r.type!=='clubVisit')return `<div class="vr-pills"><span class="vr-pill">Legacy</span></div><h2>${H(r.area||'Area report')}</h2><p class="vr-dim">${H(r.period||'Legacy narrative report')}</p>
  <div class="vr-acts">${moreBtn}</div>${block('Challenges',noteHTML(r.challenges||'—'))}${block('Next plan',noteHTML(r.nextPlan||'—'))}${block('Successor',noteHTML(r.successor||'—'))}`;
 const club=clubOf(r),mail=isEmail(r),x=overall(r),scale=scaleOf('reportSummaryScore'),author=authorOf(r);
 const number=hdgClubNo(r.clubNumber||club?.number);
 const low=[['Summary','summaryScore','reportSummaryScore'],...PARTS.map(p=>[p[2],p[0],p[1]])].filter(([,f,id])=>rating(r,f,id).level===1).map(([label,f])=>`${label}: ${r[f]}`);
 const leaders=splitFutureLeaderEntries(r.futureLeaders);
 const started=r.reportStartDate?(typeof niceStampV599==='function'?niceStampV599(r.reportStartDate):r.reportStartDate):'';
 const line=mail?['Imported from the TI email',started?`report started ${started}`:'',r.rawEml?'source saved':''].filter(Boolean).join(' · '):'Added by hand';
 const downloads=ro?'':`${r.rawEml?ico('down','Download the original email',`data-act="dl-eml" data-id="${H(r.id)}"`):''}${ico('file','Download the parsed report',`data-act="dl-json" data-id="${H(r.id)}"`)}`;
 const text=(title,value)=>v730Has(value)?block(title,noteHTML(value)):'';
 return `<div class="vr-pills">${statusPill(r)}<span class="vr-pill">${svg('pin')}Round ${n(r.round)||1}</span><span class="vr-pill">${svg(mail?'mail':'pen')}${mail?'From the TI email':'Added by hand'}</span></div>
  <h2>${H(club?.name||r.clubName||'Club visit')}</h2>
  <p class="vr-dim">${H([number?`Club ${number}`:'',r.area,`visited ${r.date?prettyDate(r.date):'(no date)'}${author?` by ${author}`:''}`].filter(Boolean).join(' · '))}</p>
  <div class="vr-acts">${club?`<button type="button" class="ds-btn ds-m ds-pri" data-act="club" data-v="${H(club.number)}">${svg('open')}<span>Open club</span></button>`:''}${ro?'':ico('pen','Edit report',`data-act="edit" data-id="${H(r.id)}"`)}${moreBtn}</div>
  ${low.length?`<p class="vr-warn" role="note">${svg('flag')}<span>Needs attention: ${H(low.join(' · '))}</span></p>`:''}
  <div class="vr-overall"><div><h3>Overall summary</h3><span class="vr-pill ${x.tone?`p-${x.tone}`:''}">${H(x.value||'Not recorded')}</span></div>${bar(x,'vr-scale')}<p class="vr-ends"><span>${H(scale[0]||'')}</span><span>${H(String(scale[scale.length-1]||'').replace(/ Expectations$/,''))}</span></p></div>
  <h3 class="vr-sec">The four parts</h3>
  <div class="vr-parts">${partsHTML(r)}</div>
  ${text('Top goals for the next 6 months',r.nextGoals)}${text('Key observations',r.observations)}${text('Support needed from Area / District',r.supportNeeded)}
  ${concernHTML(r)}
  ${leaders.length?block('Future officers / District leaders',`<ul class="vr-people">${leaders.map(e=>`<li>${H(e)}</li>`).join('')}</ul>`):''}
  <div class="vr-log"${r.sourceFilename?` title="${H(r.sourceFilename)}"`:''}>${svg(mail?'mail':'pen')}<span>${H(line)}</span>${downloads}</div>`;
}

/* ---------- drawing ---------- */
const section=()=>$('visit-reports');
const visible=()=>{const s=section();return !!s&&!s.hidden;};
/* below this width the report opens over the list instead of beside it */
const narrow=()=>matchMedia('(max-width:1180px)').matches;
function topbar(){
 const top=$('hdgTop');if(!top)return null;
 let el=$('vrTop');
 if(!el){el=document.createElement('div');el.id='vrTop';el.className='no-print';top.insertBefore(el,top.querySelector('.hs-controls'));el.addEventListener('click',onClick);}
 return el;
}
function drawTop(){
 const el=topbar(),on=visible();
 document.body.classList.toggle('vr-on',on);
 const crumb=$('vrCrumb'),sep=$('vrCrumbSep');if(crumb){crumb.hidden=!on;sep.hidden=!on;crumb.textContent=readOnly()?'My Area':'Area Directors';}
 if(!el)return;
 el.hidden=!on;
 if(!on){el.replaceChildren();return;}
 const all=roleClubs().filter(c=>inArea(c.area)),seg=(act,label,items,current,cls='')=>`<div class="ds-seg ${cls}" role="group" aria-label="${label}">${items.map(([v,l,title])=>`<button type="button" data-act="${act}" data-v="${H(v)}" aria-pressed="${String(v)===String(current)}"${title?` title="${H(title)}"`:''}>${H(l)}</button>`).join('')}</div>`;
 const rounds=seg('round','Visit round',[1,2].map(x=>[x,`Round ${x} · ${doneCount(all,x)}/${all.length}`,`Round ${x}: ${doneCount(all,x)} of ${all.length} visits done`]),ui.round);
 const areas=readOnly()?`<span class="vr-locked">Area ${H(activeDashboardUser().area)}</span>`:seg('area','Area',[['','All areas'],...areaCodes().map(a=>[a,a])],ui.area,'vr-areas');
 const icons=readOnly()?'':`<div class="vr-icons">${ico('mailin','Import Toastmasters visit emails (.eml)','data-act="import"')}${ico('down','Download the report archive','data-act="archive"')}${ico('plus','Add a report by hand','data-act="new"','ds-pri')}</div>`;
 el.innerHTML=`<div class="vr-switches">${rounds}${areas}</div>${icons}`;
}
function sheetBox(){
 let d=$('vrSheet');
 if(!d){
  d=document.createElement('dialog');d.id='vrSheet';d.setAttribute('aria-label','Visit report');document.body.appendChild(d);
  d.addEventListener('cancel',e=>{e.preventDefault();closeSheet();});
  d.addEventListener('click',e=>{if(e.target===d){closeSheet();return;}onClick(e);});
  d.addEventListener('keydown',onKey);
 }
 return d;
}
/* the tooltip has to be inside an open dialog, or the dialog covers it */
function keepTip(into){const tip=$('dsTip');if(tip){tip.classList.remove('show');into.appendChild(tip);}}
function drawSheet(){
 const d=sheetBox(),r=selected(),want=visible()&&ui.open&&narrow()&&!!r;
 if(!want){if(d.open){keepTip(document.body);d.close();}d.replaceChildren();return;}
 const y=d.querySelector('.vr-sheet')?.scrollTop||0,same=d.dataset.id===r.id,open=openParts(d);
 d.dataset.id=r.id;
 d.innerHTML=`<div class="vr-sheet"><div class="vr-close">${ico('x','Close the report','data-act="close"')}</div><div class="vr-panel">${panelHTML(r)}</div></div>`;
 if(!d.open){d.showModal();keepTip(d);d.querySelector('.vr-close button')?.focus({preventScroll:true});}
 if(same){reopen(d,open);d.querySelector('.vr-sheet').scrollTop=y;}
}
const openParts=box=>[...box.querySelectorAll('details.vr-part[open]')].map(x=>x.dataset.part);
const reopen=(box,parts)=>parts.forEach(p=>{const x=box.querySelector(`details.vr-part[data-part="${p}"]`);if(x)x.open=true;});
function closeSheet(){ui.open=false;ui.pop='';drawSheet();document.querySelector(`#vrRows .vr-row[data-id="${CSS.escape(ui.sel)}"]`)?.focus({preventScroll:true});}

function describe(el){
 if(el.id)return '#'+el.id;
 if(!el.dataset?.act)return '';
 let s=`[data-act="${el.dataset.act}"]`;
 if(el.dataset.id)s+=`[data-id="${CSS.escape(el.dataset.id)}"]`;
 if(el.dataset.v!=null)s+=`[data-v="${CSS.escape(el.dataset.v)}"]`;
 return s;
}
function render(){
 const root=$('vrBody');if(!root)return;
 if(!ui.round)ui.round=currentRound();
 if(readOnly())ui.area='';
 if(!visible()){drawTop();drawSheet();return;}
 drawTop();
 /* the report beside the list: the chosen one, else the first in the list */
 let r=selected();
 const list=listed();
 if(!ui.open&&(!r||!list.some(x=>x.id===r.id))){r=ui.mark?null:list[0]||null;ui.sel=r?r.id:'';}
 const active=document.activeElement,focus=active&&root.contains(active)?describe(active):'',caret=active?.id==='vrSearch'?active.selectionStart:null;
 const side=$('vrPanel'),open=side?openParts(side):[],sameReport=side&&side.dataset.id===ui.sel,y=side?.scrollTop||0;
 root.innerHTML=`${summaryHTML()}<div class="vr-cols"><div class="vr-left">${boardHTML()}${listHTML()}</div><article class="vr-card vr-panel vr-side" id="vrPanel" data-id="${H(ui.sel)}">${panelHTML(r)}</article></div>`;
 if(sameReport){const next=$('vrPanel');reopen(next,open);next.scrollTop=y;}
 if(focus){const el=root.querySelector(focus);el?.focus({preventScroll:true});if(el&&caret!=null)el.setSelectionRange(caret,caret);}
 drawSheet();
}
/* typing in the search box redraws the rows only, so the cursor stays */
function drawRows(){const rows=$('vrRows');if(rows)rows.innerHTML=rowsHTML();}

/* ---------- adding and editing: today's form, shown in the edit sheet ---------- */
const form=()=>$('reportForm');
function openForm(r){
 if(readOnly())return;
 const f=form();
 window.hdSheet.open({form:f,eyebrow:'Visit report',title:r?'Edit report':'Add a report by hand',sub:r?`${r.clubName||''} · Round ${n(r.round)||1}`:'',saveLabel:r?'Save':'Add report',
  del:r?()=>{deleteReport(r.id);if(!(db.reports||[]).some(x=>x.id===r.id)){window.hdSheet.close(true);ui.open=false;render();}}:null,delLabel:'Delete report',
  clear:r?null:()=>resetVisitReportForm(),closed:()=>resetVisitReportForm()});
}
function newReport(club,round){
 if(readOnly())return;
 window.hdSheet?.close();if(window.hdSheet?.isOpen())return;
 resetVisitReportForm();
 if(club)$('reportClub').value=club.id;
 $('reportRound').value=String(round||ui.round);
 openForm(null);
}
function editReport(id){
 if(readOnly())return;
 const r=visitReports().find(x=>x.id===id);if(!r)return;
 window.hdSheet?.close();if(window.hdSheet?.isOpen())return;
 editVisitReport(id);
 openForm(r);
}
/* the app's own submit handler saves; this notes which report it was and closes the sheet once it has */
let before=null;
function watchForm(){
 const f=form();if(!f)return;
 f.addEventListener('submit',()=>{before={id:$('reportId').value,all:new Set((db.reports||[]).map(r=>r.id))};},true);
 f.addEventListener('submit',()=>{
  const was=before;before=null;
  if(!was||$('reportDate').value)return;
  const saved=was.id?(db.reports||[]).find(r=>r.id===was.id):(db.reports||[]).find(r=>!was.all.has(r.id));
  window.hdSheet.close(true);
  if(saved){ui.sel=saved.id;ui.round=n(saved.round)||1;ui.chip='all';ui.q='';ui.legacy=false;ui.open=narrow();}
  render();
 });
}

/* ---------- actions ---------- */
function followUp(id){
 if(readOnly())return;
 const r=visitReports().find(x=>x.id===id);if(!r)return;
 if(r.followedUpAt)delete r.followedUpAt;else r.followedUpAt=new Date().toISOString();
 saveData();render();
}
function makeTask(id){
 if(readOnly()||WEB)return;
 const r=visitReports().find(x=>x.id===id);if(!r||taskFor(r))return;
 ensureCentralDatabase(db);
 const u=activeDashboardUser(),club=clubOf(r),note=concernText(r)||`Club concerns: ${r.clubConcernsScore}`;
 db.database.tasks=db.database.tasks||[];
 db.database.tasks.unshift({id:`task-${uid()}`,type:'manual',title:`${club?shortName(club):r.clubName}: follow up on the visit concern`,
  notes:note,detail:note,priority:'medium',dueDate:'',assignedUser:areaDirectorUser(r.area)?.id||u.id,createdBy:u.id,category:'Manual',
  target:'visit-reports',reportId:r.id,clubNumber:club?.number||r.clubNumber||'',completed:false,createdAt:new Date().toISOString()});
 saveData();render();
}
function act(name,b){
 const id=b.dataset.id,v=b.dataset.v;
 if(name!=='pop'&&ui.pop&&!b.closest('.vr-pop'))ui.pop='';
 if(name==='round'){ui.round=+v;ui.chip='all';ui.sel='';ui.open=false;ui.legacy=false;ui.mark='';render();}
 else if(name==='area'){ui.area=v;ui.sel='';ui.open=false;ui.mark='';render();}
 else if(name==='chip'){ui.chip=v;ui.legacy=false;ui.sel='';ui.open=false;render();}
 else if(name==='pop'){ui.pop=ui.pop===v?'':v;render();}
 else if(name==='setsort'){ui.sort=v;ui.pop='';render();}
 else if(name==='legacy'){ui.legacy=!ui.legacy;ui.sel='';ui.open=false;ui.pop='';render();}
 else if(name==='open'){ui.sel=id;ui.open=true;ui.pop='';ui.mark='';render();}
 else if(name==='tile'){
  const c=roleClubs().find(x=>x.id===id);if(!c)return;
  const r=clubVisitReport(c,ui.round);
  ui.mark='';
  if(r){ui.sel=r.id;ui.open=true;ui.legacy=false;ui.chip='all';ui.q='';render();}
  else newReport(c,ui.round);
 }
 else if(name==='close')closeSheet();
 else if(name==='club'){if(ui.open&&narrow()){ui.open=false;drawSheet();}openClubDirectory(v);}
 else if(name==='goto-tasks'){ui.open=false;drawSheet();location.hash='#tasks';}
 else if(readOnly())return;
 else if(name==='import')$('adVisitEmailInput').click();
 else if(name==='archive')downloadVisitReportArchive();
 else if(name==='new')newReport(null,ui.round);
 else if(name==='edit')editReport(id);
 else if(name==='del'){ui.pop='';deleteReport(id);if(!(db.reports||[]).some(x=>x.id===id)){ui.sel='';ui.open=false;}render();}
 else if(name==='source'){ui.pop='';ui.open=false;render();viewReportSource(id);}
 else if(name==='dl-eml')downloadOriginalVisitEmail(id);
 else if(name==='dl-json')downloadParsedVisitReport(id);
 else if(name==='follow')followUp(id);
 else if(name==='task')makeTask(id);
}
function onClick(e){const b=e.target.closest('[data-act]');if(b&&!b.disabled)act(b.dataset.act,b);}
function onKey(e){
 if((e.key==='Enter'||e.key===' ')&&e.target.matches('.vr-row')){e.preventDefault();act('open',e.target);return;}
 if(e.key==='Escape'&&ui.pop){e.preventDefault();e.stopPropagation();const pop=ui.pop;ui.pop='';render();document.querySelector(`[data-act="pop"][data-v="${pop}"]`)?.focus();}
}

/* ---------- arriving from somewhere else ---------- */
function go(){if(location.hash!=='#visit-reports')location.hash='#visit-reports';else render();}
/* every "open the reports" link lands here; without an id the newest report is chosen */
window.openVisitReports=function(id){
 const mine=roleScopedReports();
 const r=id?mine.find(x=>x.id===id):mine.filter(x=>x.type==='clubVisit').sort(byDate)[0];
 ui.area='';ui.chip='all';ui.q='';ui.pop='';ui.mark='';
 if(r){ui.sel=r.id;ui.legacy=r.type!=='clubVisit';if(r.type==='clubVisit')ui.round=n(r.round)||1;}
 else{ui.round=currentRound();ui.legacy=false;ui.sel='';}
 ui.open=!!(id&&r)&&narrow();
 go();
};
/* a task's "Opens": the report it was made from, or the club's place on the board for a visit still to do */
window.hdOpenVisitTask=function(t){
 if(t.reportId){window.openVisitReports(t.reportId);return;}
 const m=String(t.id).match(/visit-r([12]):(.+)$/),club=m&&roleClubs().find(c=>bare(c.number)===bare(m[2]));
 if(!club){window.openVisitReports();return;}
 const r=clubVisitReport(club,+m[1]);
 if(r){window.openVisitReports(r.id);return;}
 ui.round=+m[1];ui.area=readOnly()?'':club.area;ui.chip='all';ui.q='';ui.legacy=false;ui.sel='';ui.open=false;ui.mark=club.id;
 go();
};
window.hdVisitsRoute=function(){
 if(!ui.round)ui.round=currentRound();
 render();
 if(ui.mark)setTimeout(()=>document.querySelector('#vrBody .vr-tile[data-mark]')?.focus(),0);
};
window.hdVisitsDraw=function(){render();};

function mount(){
 const sec=section();if(!sec)return;
 watchForm();
 sec.addEventListener('click',onClick);
 sec.addEventListener('keydown',onKey);
 sec.addEventListener('input',e=>{if(e.target.id==='vrSearch'){ui.q=e.target.value;drawRows();}});
 /* drop .eml files anywhere on the screen */
 const files=e=>!readOnly()&&[...(e.dataTransfer?.types||[])].includes('Files');
 sec.addEventListener('dragover',e=>{if(files(e)){e.preventDefault();sec.classList.add('vr-drag');}});
 sec.addEventListener('dragleave',e=>{if(!sec.contains(e.relatedTarget))sec.classList.remove('vr-drag');});
 sec.addEventListener('drop',e=>{if(!files(e))return;e.preventDefault();sec.classList.remove('vr-drag');importADVisitEmails(e.dataTransfer.files).then(render);});
 $('vrCrumb')?.addEventListener('click',()=>{location.hash='#'+taskTargetForArea();});
 document.addEventListener('click',e=>{if(ui.pop&&!e.target.closest('.vr-popwrap')){ui.pop='';render();}});
 window.addEventListener('resize',()=>{if(visible())drawSheet();});
 new MutationObserver(()=>{if(sec.hidden){ui.open=false;ui.pop='';ui.mark='';$('adVisitImportStatus').replaceChildren();drawTop();drawSheet();}else render();}).observe(sec,{attributes:true,attributeFilter:['hidden']});
 if(!sec.hidden)render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
