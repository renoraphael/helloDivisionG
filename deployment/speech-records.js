(function(){
'use strict';
/* Speech records (schema 027, owner request 6 December 2026): every member's speeches across clubs, tied to the
   member ID. Saved meetings write them automatically. A "Speeches" Community tab shows:
   - My speeches: timeline, progress per pathway, and speeches added by the member (given outside the app);
   - Club speech log (officers and leaders): speeches at the club, members' progress, members speaking elsewhere;
   - Import a club roster sheet (one column per meeting) for history. */
if(window.__hdgSpeeches)return;window.__hdgSpeeches=true;
const H=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));
const day=v=>{if(!v)return '';const d=new Date(String(v).length===10?v+'T00:00:00':v);return isNaN(d)?String(v):d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});};
const cn=v=>String(v||'').replace(/\D/g,'').replace(/^0+/,'');
const cloud=()=>window.HDGCloud;
const STATUS={planned:'Planned',delivered:'Delivered',cancelled:'Cancelled'};
/* Meeting series (e.g. Bali Toastmasters in Canggu) keep their own roster. Names come from the app's series settings. */
function clubObj(no){try{return (typeof db!=='undefined'&&(db.clubs||[]).find(c=>cn(c.number)===cn(no)))||null;}catch(_){return null;}}
function seriesName(no,key){
 if(!key)return '';
 try{const c=clubObj(no);if(c&&typeof window.seriesDisplayNameV502==='function'){const n=window.seriesDisplayNameV502(c,key);if(n)return n;}}catch(_){}
 return key.replace(/-/g,' ').replace(/\b\w/g,m=>m.toUpperCase());
}
function rostersOf(no,known){
 const keys=new Set(['']);
 try{const c=clubObj(no);if(c&&typeof window.meetingSeriesOfClubV500==='function')window.meetingSeriesOfClubV500(c).forEach(x=>keys.add(x.key||''));}catch(_){}
 (known||[]).forEach(k=>keys.add(k||''));
 return [...keys];
}
const where=s=>(s.clubName||s.club||'')+(s.series?' · '+seriesName(s.club,s.series):'');
const st={view:'mine',mine:null,clubs:[],club:'',series:'',log:null,members:null,adding:false,msg:'',busy:false,importText:'',preview:null,importMsg:'',year:'',q:''};
function body(){return document.getElementById('hdgSpeechBody');}
function toast(t,kind){if(typeof window.showDataSafetyNotice==='function'){try{window.showDataSafetyNotice(t,kind||'good');}catch(_){}}}

/* ---------- tab ---------- */
function addTab(){
 const tabs=document.querySelector('#community .community-tabs');
 if(!tabs||document.querySelector('[data-community-panel="speeches"]'))return;
 const b=document.createElement('button');b.type='button';b.dataset.communityPanel='speeches';b.textContent='Speeches';
 b.addEventListener('click',()=>window.showCommunityPanel('speeches'));tabs.appendChild(b);
 const panels=[...document.querySelectorAll('#community .community-panel')];
 const panel=document.createElement('div');panel.className='community-panel';panel.id='communityPanelSpeeches';
 panel.innerHTML='<div class="community-panel-head"><div><h2>Speeches</h2><div class="small">Every speech, tied to the member ID, at any club. Saved agendas add them automatically.</div></div></div><div id="hdgSpeechBody" class="hdg-sp"></div>';
 (panels[panels.length-1]||tabs).after(panel);
 const nav=document.querySelector('.member-community-nav');
 if(nav&&!nav.querySelector('[data-member-community-panel="speeches"]')){
  const l=document.createElement('button');l.type='button';l.className='member-community-link';l.dataset.memberCommunityPanel='speeches';l.setAttribute('aria-current','false');
  l.innerHTML='<span class="member-community-icon" aria-hidden="true">🎤</span><span><strong>My speeches</strong><small>Your speeches at every club</small></span>';
  l.addEventListener('click',()=>typeof window.openMemberCommunityPanel==='function'?window.openMemberCommunityPanel('speeches'):window.showCommunityPanel('speeches'));
  nav.appendChild(l);
 }
 const show=window.showCommunityPanel;
 if(typeof show==='function'&&!show.__speeches){
  const wrapped=function(p){const r=show.apply(this,arguments);if(p==='speeches')open();return r;};
  wrapped.__speeches=true;window.showCommunityPanel=wrapped;
 }
}
async function open(){
 if(!st.mine)await loadMine();else render();
}
async function loadMine(){
 const el=body();if(el)el.innerHTML='<div class="hdg-sp-note">Loading…</div>';
 try{st.mine=await cloud().mySpeeches();}catch(e){st.mine={speeches:[],evaluated:[],error:String(e&&e.message||e)};}
 render();
}
async function loadClub(){
 if(!st.club){st.log=null;render();return;}
 const el=body();if(el)el.querySelector('#hdgSpClub')?.insertAdjacentHTML('beforeend','<div class="hdg-sp-note">Loading…</div>');
 try{
  const [log,ex]=await Promise.all([cloud().clubSpeeches(st.club,null,null,st.series),st.series?null:cloud().clubExco(st.club).catch(()=>null)]);
  st.known=st.known||{};st.known[st.club]=log&&log.series||[];
  st.log=log;st.members=(ex&&ex.candidates)||null;
 }catch(e){st.log={error:String(e&&e.message||e)};}
 render();
}

/* ---------- pieces ---------- */
/* v681 redesign (owner request 8 December 2026): the club log reads like the roster sheet. A club picker with the
   club's meeting series as buttons, a summary strip, a speaker queue that puts the members waiting longest first,
   and the speeches grouped by meeting instead of one long table with a button on every row. */
function pill(s){return s.status==='delivered'?'':`<span class="hdg-sp-pill ${H(s.status)}">${H(STATUS[s.status]||s.status)}</span>`;}
function proj(s){return [s.projectCode,s.projectName].filter(Boolean).join(' ');}
function tmYear(d){const m=String(d||'').match(/^(\d{4})-(\d{2})/);if(!m)return null;return +m[2]>=7?+m[1]:+m[1]-1;}
const yearLabel=y=>`${y}/${String(y+1).slice(2)}`;
function nowYear(){const t=new Date();return t.getMonth()>=6?t.getFullYear():t.getFullYear()-1;}
const wday=v=>{const d=new Date(String(v)+'T00:00:00');return isNaN(d)?day(v):d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'});};
function weeksAgo(v){if(!v)return null;return Math.floor((new Date()-new Date(v+'T00:00:00'))/(7*864e5));}
const ago=w=>w===null?'':w<=0?'this week':w===1?'last week':w+' weeks ago';
function memberOf(s){return Array.isArray(st.members)&&s.person?st.members.find(m=>m.person===s.person)||null:null;}
function speakerHTML(s,withClub){
 const m=memberOf(s),name=m?m.name:(s.speaker||'Speaker');
 const nick=m&&s.speaker&&s.speaker.toLowerCase()!==String(m.name).toLowerCase()&&!String(m.name).toLowerCase().includes(s.speaker.toLowerCase())?`“${s.speaker}”`:'';
 const id=s.memberId?'#'+cn(s.memberId):'';
 const sub=[nick,withClub?where(s):'',id].filter(Boolean).map(H).join(' · ');
 return `<div class="hdg-sp-who"><b>${H(name)}</b>${sub?`<small>${sub}</small>`:''}</div>`;
}
function codeChip(s){
 if(s.kind==='education')return '<span class="hdg-sp-code edu">Education</span>';
 return s.projectCode?`<span class="hdg-sp-code">${H(s.projectCode)}</span>`:'';
}
function item(s,opts){
 const act=opts.manage?`<button type="button" class="hdg-sp-link" data-sp="${s.status==='cancelled'?'uncancel':'cancel'}" data-id="${H(s.id)}">${s.status==='cancelled'?'Restore':'Mark cancelled'}</button>`
  :opts.own&&s.source==='member'?`<button type="button" class="hdg-sp-link" data-sp="delete" data-id="${H(s.id)}">Remove</button>`:'';
 const projLine=[s.projectName,s.pathway].filter(Boolean).map(H).join(' · ');
 return `<div class="hdg-sp-item${s.status==='cancelled'?' is-cancelled':''}">
  ${opts.who?speakerHTML(s,opts.club):''}
  <div class="hdg-sp-what"><span class="hdg-sp-title">${s.title?H(s.title):'<span class="hdg-sp-muted">No title</span>'}</span>
   <span class="hdg-sp-proj">${codeChip(s)}${projLine?`<span>${projLine}</span>`:''}</span></div>
  <div class="hdg-sp-eval">${s.evaluator?`<small>Evaluator</small><b>${H(s.evaluator)}</b>`:''}</div>
  <div class="hdg-sp-side">${pill(s)}${act}</div>
 </div>`;
}
/* Speeches grouped by meeting (date and place), newest first; upcoming ones soonest first. */
function byMeeting(list,opts,empty){
 if(!list.length)return `<p class="hdg-sp-muted">${H(empty)}</p>`;
 const groups=new Map();
 for(const s of list){const k=s.date+'|'+(opts.club||opts.where?where(s):'');if(!groups.has(k))groups.set(k,[]);groups.get(k).push(s);}
 return `<div class="hdg-sp-log">${[...groups].map(([k,arr])=>{
  const [d,place]=k.split('|');arr.sort((a,b)=>(a.kind==='education')-(b.kind==='education')||(a.slot||0)-(b.slot||0));
  const n=arr.filter(s=>s.kind==='speech').length,e=arr.length-n,w=weeksAgo(d);
  const when=arr[0].status==='planned'?'':ago(w);
  return `<section class="hdg-sp-meet"><header><b>${H(wday(d))}</b>${place?`<span>${H(place)}</span>`:''}<small>${n} speech${n===1?'':'es'}${e?` · ${e} education`:''}${when?' · '+when:''}</small></header>${arr.map(s=>item(s,opts)).join('')}</section>`;
 }).join('')}</div>`;
}
/* Kept for My speeches and the import preview: a plain table. */
function row(s,opts={}){
 const who=opts.who?`<td><b>${H(s.speaker)}</b></td>`:'';
 const whereCell=opts.club?`<td>${H(where(s))}</td>`:'';
 return `<tr><td class="hdg-sp-date">${H(day(s.date))}</td>${who}${whereCell}<td>${H(s.title||'')}</td><td>${codeChip(s)} <small>${H(s.projectName||'')}</small></td><td>${H(s.evaluator||'')}</td></tr>`;
}
function table(list,opts,empty){
 if(!list.length)return `<p class="hdg-sp-muted">${H(empty)}</p>`;
 const head=`<tr><th>Date</th>${opts.who?'<th>Speaker</th>':''}${opts.club?'<th>Club</th>':''}<th>Title</th><th>Project</th><th>Evaluator</th></tr>`;
 return `<div class="hdg-sp-wrap"><table class="hdg-sp-table"><thead>${head}</thead><tbody>${list.map(s=>row(s,opts)).join('')}</tbody></table></div>`;
}
/* Progress per pathway: delivered projects by level. */
function progress(list){
 const by=new Map();
 for(const s of list){if(s.status!=='delivered'||s.kind!=='speech')continue;const p=s.pathway||'Pathway not given';if(!by.has(p))by.set(p,[]);by.get(p).push(s);}
 if(!by.size)return '<p class="hdg-sp-muted">No delivered speeches yet.</p>';
 return `<div class="hdg-sp-paths">${[...by].map(([p,arr])=>{
  const levels=[1,2,3,4,5].map(l=>{const n=arr.filter(s=>new RegExp('^L'+l,'i').test(s.projectCode||'')).length;return `<span class="hdg-sp-lv${n?' on':''}" title="Level ${l}: ${n} speech${n===1?'':'es'}">L${l}${n?` · ${n}`:''}</span>`;}).join('');
  const last=arr[0];
  return `<div class="hdg-sp-path"><div class="hdg-sp-path-top"><b>${H(p)}</b><small>${arr.length} speech${arr.length===1?'':'es'}</small></div><div class="hdg-sp-levels">${levels}</div><small>Latest: ${H(proj(last)||last.title||'')} · ${H(day(last.date))} · ${H(where(last))}</small></div>`;
 }).join('')}</div>`;
}

/* Club picker plus, when the club runs meeting series (e.g. Canggu), one button per roster. */
function toolbar(){
 /* Grouped by Area (G1, G2, ...); clubs with no known Area come last. A single group needs no heading. */
 const opt=c=>`<option value="${H(c.club)}"${c.club===st.club?' selected':''}>${H(c.name)}</option>`;
 st.clubs.forEach(c=>{if(!c.area)c.area=areaOf(c.club);}); /* looked up when drawn: the club lists may load after boot */
 const areas=[...new Set(st.clubs.map(c=>c.area||''))].sort((a,b)=>!a?1:!b?-1:a.localeCompare(b,undefined,{numeric:true}));
 const clubOpts=areas.length<2?st.clubs.map(opt).join('')
  :areas.map(a=>`<optgroup label="${H(a?'Area '+a:'Other clubs')}">${st.clubs.filter(c=>(c.area||'')===a).map(opt).join('')}</optgroup>`).join('');
 const keys=st.club?rostersOf(st.club,(st.known||{})[st.club]):[];
 const seg=keys.length>1?`<div class="hdg-sp-field"><span>Roster</span><div class="hdg-sp-seg" role="group" aria-label="Roster">${keys.map(k=>`<button type="button" data-sp-series="${H(k)}" aria-pressed="${k===st.series}">${H(k?seriesName(st.club,k):'Main meetings')}</button>`).join('')}</div></div>`:'';
 return `<div class="hdg-sp-bar"><label class="hdg-sp-club"><span>Club</span><select id="hdgSpClubPick"><option value="">Choose a club</option>${clubOpts}</select></label>${seg}</div>`;
}
/* ---------- views ---------- */
function render(){
 const el=body();if(!el)return;
 const canClub=st.clubs.length>0;
 const tabs=`<div class="hdg-sp-tabs" role="tablist"><button type="button" class="${st.view==='mine'?'on':''}" data-sp-view="mine">My speeches</button>${canClub?`<button type="button" class="${st.view==='club'?'on':''}" data-sp-view="club">Club speech log</button><button type="button" class="${st.view==='import'?'on':''}" data-sp-view="import">Import roster sheet</button>`:''}</div>`;
 el.innerHTML=tabs+(st.view==='club'?clubView():st.view==='import'?importView():mineView());
}
function mineView(){
 const m=st.mine||{speeches:[],evaluated:[]};
 if(m.error)return `<div class="hdg-sp-note bad">Could not load your speeches: ${H(m.error)}</div>`;
 const list=m.speeches||[];
 const up=list.filter(s=>s.status==='planned').reverse(),past=list.filter(s=>s.status!=='planned');
 const add=st.adding?addForm():`<button type="button" class="btn primary" data-sp="add">Add a speech the app missed</button>`;
 return `<div class="hdg-sp-card"><div class="hdg-sp-kicker">Progress</div>${progress(list)}</div>
  ${up.length?`<div class="hdg-sp-card"><div class="hdg-sp-kicker">Coming up</div>${byMeeting(up,{where:1,own:1},'')}</div>`:''}
  <div class="hdg-sp-card"><div class="hdg-sp-kicker">Speeches given</div>${byMeeting(past,{where:1,own:1},'No speeches recorded yet. They appear here when a club saves an agenda with you as a speaker.')}
   <div class="hdg-sp-add">${add}</div></div>
  ${(m.evaluated||[]).length?`<div class="hdg-sp-card"><div class="hdg-sp-kicker">Speeches you evaluated</div>${byMeeting(m.evaluated,{who:1,where:1},'')}</div>`:''}`;
}
function addForm(){
 return `<div class="hdg-sp-editor">
  <div class="hdg-sp-grid">
   <label><span>Date</span><input type="date" id="spDate" required></label>
   <label><span>Club</span><input id="spClub" placeholder="Club name, e.g. an online or overseas club"></label>
   <label class="wide"><span>Title</span><input id="spTitle"></label>
   <label><span>Pathway</span><input id="spPath" placeholder="Presentation Mastery"></label>
   <label><span>Project</span><input id="spProj" placeholder="L2P1 Understanding Your Communication Style"></label>
   <label><span>Evaluator</span><input id="spEval"></label>
  </div>
  <p class="hdg-sp-muted">Only for speeches no agenda in the app recorded, for example at a club outside District 87.</p>
  <div class="hdg-sp-actions"><span class="hdg-sp-msg" role="status">${H(st.msg)}</span><button type="button" class="btn ghost" data-sp="add-cancel">Cancel</button><button type="button" class="btn primary" data-sp="add-save"${st.busy?' disabled':''}>${st.busy?'Saving…':'Save'}</button></div>
 </div>`;
}
function inYear(s){return st.year==='all'||tmYear(s.date)===+st.year;}
function match(s){
 const q=String(st.q||'').trim().toLowerCase();if(!q)return true;
 const m=memberOf(s);
 return [s.speaker,m&&m.name,s.memberId,s.title,s.projectCode,s.projectName,s.pathway,s.evaluator].some(v=>String(v||'').toLowerCase().includes(q));
}
function clubView(){
 const bar=toolbar();
 const l=st.log;
 if(!st.club)return `<div class="hdg-sp-card" id="hdgSpClub">${bar}<p class="hdg-sp-muted">Choose a club to see its speeches, who is waiting for a speech, and its members' speeches at other clubs.</p></div>`;
 if(!l)return `<div class="hdg-sp-card" id="hdgSpClub">${bar}<div class="hdg-sp-note">Loading…</div></div>`;
 if(l.error)return `<div class="hdg-sp-card" id="hdgSpClub">${bar}<div class="hdg-sp-note bad">${H(l.error)}</div></div>`;
 const at=l.atClub||[];
 const years=[...new Set(at.map(s=>tmYear(s.date)).filter(Boolean).concat(nowYear()))].sort((a,b)=>b-a);
 if(st.year!=='all'&&!years.includes(+st.year))st.year=String(nowYear());
 const filters=`<div class="hdg-sp-filters"><div class="hdg-sp-seg small" role="group" aria-label="Toastmasters year">${years.map(y=>`<button type="button" data-sp-year="${y}" aria-pressed="${String(y)===String(st.year)}">${yearLabel(y)}</button>`).join('')}<button type="button" data-sp-year="all" aria-pressed="${st.year==='all'}">All</button></div>
  <label class="hdg-sp-search"><span class="sr-only">Find a speech</span><input type="search" id="hdgSpQ" placeholder="Find a speaker, project or evaluator" value="${H(st.q||'')}"></label></div>`;
 const name=st.series?seriesName(st.club,st.series):'this club';
 return `<div class="hdg-sp-card" id="hdgSpClub">${bar}${summary(at)}</div>
  ${st.series?`<p class="hdg-sp-muted hdg-sp-sep">${H(seriesName(st.club,st.series))} keeps its own roster, separate from the club's main meetings.</p>`:membersBlock(at.concat(l.membersElsewhere||[]))}
  <div class="hdg-sp-card"><div class="hdg-sp-head"><div class="hdg-sp-kicker">Speeches at ${H(name)}</div></div>${filters}<div id="hdgSpLog">${logHTML()}</div></div>
  ${!st.series&&(l.membersElsewhere||[]).length?`<div class="hdg-sp-card"><div class="hdg-sp-kicker">Your members at other clubs</div>${byMeeting(l.membersElsewhere.filter(inYear),{who:1,club:1},'None in this year.')}</div>`:''}`;
}
function logHTML(){
 const at=(st.log&&st.log.atClub)||[];
 const up=at.filter(s=>s.status==='planned'&&match(s)).sort((a,b)=>String(a.date).localeCompare(b.date));
 const past=at.filter(s=>s.status!=='planned'&&inYear(s)&&match(s));
 return `${up.length?`<div class="hdg-sp-sub">Coming up</div>${byMeeting(up,{who:1,manage:1},'')}<div class="hdg-sp-sub">Given</div>`:''}
  ${byMeeting(past,{who:1,manage:1},st.q?'No speech matches that search.':st.year==='all'?'No speeches recorded here yet. Saved agendas add them, or import the roster sheet.':`No speeches recorded in ${yearLabel(+st.year)}. Saved agendas add them, or import the roster sheet.`)}`;
}
/* Four figures for the selected year. */
function summary(at){
 const given=at.filter(s=>s.status==='delivered'&&inYear(s));
 const sp=given.filter(s=>s.kind==='speech'),edu=given.length-sp.length;
 const meetings=new Set(sp.map(s=>s.date)).size;
 const speakers=new Set(sp.map(s=>s.person||s.speaker)).size;
 const next=at.filter(s=>s.status==='planned').sort((a,b)=>String(a.date).localeCompare(b.date))[0];
 const yl=st.year==='all'?'all years':yearLabel(+st.year);
 const q=st.series?null:queue(at.concat((st.log&&st.log.membersElsewhere)||[]));
 const tile=(n,l,s,cls)=>`<div class="hdg-sp-tile${cls?' '+cls:''}"><b>${n}</b><span>${l}</span>${s?`<small>${s}</small>`:''}</div>`;
 return `<div class="hdg-sp-tiles">
  ${tile(sp.length,'Speeches',`${meetings} meeting${meetings===1?'':'s'} · ${H(yl)}${edu?` · ${edu} education`:''}`)}
  ${tile(speakers,'Speakers',q?`of ${q.rows.length} members`:H(yl))}
  ${q?tile(q.waiting.length,'Waiting','no speech in 8 weeks, none planned',q.waiting.length?'is-alert':''):''}
  ${tile(next?'<span class="is-date">'+H(day(next.date))+'</span>':'—','Next speech',next?H((memberOf(next)||{}).name||next.speaker||''):'None on saved agendas')}
 </div>`;
}
function queue(all){
 const members=st.members;if(!Array.isArray(members)||!members.length)return null;
 const rows=members.map(m=>{
  const mine=all.filter(s=>s.person===m.person&&s.status==='delivered'&&s.kind==='speech').sort((a,b)=>String(b.date).localeCompare(a.date));
  const next=all.filter(s=>s.person===m.person&&s.status==='planned').sort((a,b)=>String(a.date).localeCompare(b.date))[0];
  return {m,mine,next,w:weeksAgo(mine[0]&&mine[0].date)};
 });
 const waiting=rows.filter(r=>!r.next&&(r.w===null||r.w>=8)).sort((a,b)=>(b.w??1e4)-(a.w??1e4)||String(a.m.name).localeCompare(b.m.name));
 const active=rows.filter(r=>!waiting.includes(r)).sort((a,b)=>(a.next?0:1)-(b.next?0:1)||String(a.next?.date||'').localeCompare(String(b.next?.date||''))||String(b.mine[0]?.date||'').localeCompare(String(a.mine[0]?.date||'')));
 return {rows,waiting,active};
}
/* VPE view: who to schedule next, then everyone who spoke recently or is booked. */
function membersBlock(all){
 const q=queue(all);if(!q)return '';
 const chips=q.waiting.map(r=>`<li class="hdg-sp-chip${r.w===null?' never':''}"><b>${H(r.m.name)}</b><small>${r.w===null?'No speech recorded':`Last spoke ${ago(r.w)}`}</small></li>`).join('');
 const rows=q.active.map(r=>{const s=r.mine[0];return `<li class="hdg-sp-mrow">
   <div class="hdg-sp-who"><b>${H(r.m.name)}</b><small>${r.mine.length} speech${r.mine.length===1?'':'es'}</small></div>
   <div class="hdg-sp-what">${s?`<span class="hdg-sp-proj">${codeChip(s)}<span>${H(s.projectName||s.title||'')}</span></span><small>${H(day(s.date))}${s.club!==st.club?' · '+H(where(s)):''} · ${ago(r.w)}</small>`:'<small class="hdg-sp-muted">No speech recorded yet</small>'}</div>
   <div class="hdg-sp-next">${r.next?`<span class="hdg-sp-pill planned">Booked ${H(day(r.next.date))}</span>`:''}</div></li>`;}).join('');
 return `<div class="hdg-sp-card"><div class="hdg-sp-head"><div class="hdg-sp-kicker">Speaker queue</div><small class="hdg-sp-muted">From the club's member list</small></div>
  ${q.waiting.length?`<div class="hdg-sp-sub">Waiting for a speech · ${q.waiting.length}</div><p class="hdg-sp-muted">No speech in the last 8 weeks and none booked. Longest wait first.</p><ul class="hdg-sp-chips">${chips}</ul>`:'<p class="hdg-sp-muted">Every member has spoken in the last 8 weeks or is booked.</p>'}
  ${rows?`<div class="hdg-sp-sub">Booked or spoke recently · ${q.active.length}</div><ul class="hdg-sp-mlist">${rows}</ul>`:''}
 </div>`;
}

/* ---------- roster sheet import (one column per meeting) ---------- */
function importView(){
 const p=st.preview;
 const target=st.club?(st.clubs.find(c=>c.club===st.club)||{}).name+(st.series?' · '+seriesName(st.club,st.series):''):'';
 return `<div class="hdg-sp-card hdg-sp-steps">
  <ol>
   <li><div class="hdg-sp-step-n">1</div><div><b>Choose the roster</b><p class="hdg-sp-muted">The club's main meetings or one of its meeting series. Each keeps its own roster.</p>${toolbar()}</div></li>
   <li><div class="hdg-sp-step-n">2</div><div><b>Download the roster tab as CSV</b><p class="hdg-sp-muted">In Google Sheets open the roster tab (one column per meeting), then <b>File → Download → Comma-separated values (.csv)</b>.</p>
    <details class="hdg-sp-more"><summary>What is read from the sheet</summary><p class="hdg-sp-muted">Dates in the first rows; for each meeting the rows "Speaker 1", "-- Title", "-- Pathway", "-- Project Num.", "-- Evaluator 1" and the education session. Roles, Word of the Day and empty or "choose…" slots are ignored. Importing again updates the same speeches instead of adding copies.</p></details></div></li>
   <li><div class="hdg-sp-step-n">3</div><div><b>Add the file</b>
    <label class="hdg-sp-drop${st.club?'':' is-off'}" id="hdgSpDrop"><input type="file" id="hdgSpFile" accept=".csv,text/csv"${st.club?'':' disabled'}><span class="hdg-sp-drop-ic" aria-hidden="true">⤓</span><span><b>${!st.club?'Choose the roster first':p&&st.fileName?H(st.fileName):'Drop the CSV here or choose a file'}</b><small>${!st.club?'Step 1':p?'Drop another file to replace it':'Imports into '+H(target)}</small></span></label></div></li>
  </ol>
  ${p?`<div class="hdg-sp-preview"><div class="hdg-sp-tiles">${[[p.rows.filter(r=>r.kind==='speech').length,'Speeches'],[p.rows.filter(r=>r.kind==='education').length,'Education'],[p.meetings,'Meetings'],[p.skipped,'Empty slots skipped']].map(([n,l])=>`<div class="hdg-sp-tile"><b>${n}</b><span>${l}</span></div>`).join('')}</div>
   <p class="hdg-sp-muted">${H(day(p.first))} to ${H(day(p.last))}. First ${Math.min(8,p.rows.length)} shown.</p>
   ${table(p.rows.slice(0,8).map(r=>({date:r.date,speaker:r.speaker,title:r.title,pathway:r.pathway,projectCode:r.projectCode,projectName:r.projectName,evaluator:r.evaluator,status:'delivered',kind:r.kind})),{who:1},'')}
   <div class="hdg-sp-actions"><span class="hdg-sp-msg" role="status">${H(st.importMsg)}</span><button type="button" class="btn ghost" data-sp="import-clear">Choose another file</button><button type="button" class="btn primary" data-sp="import"${st.busy||!st.club?' disabled':''}>${st.busy?'Importing…':`Import ${p.rows.length} into ${H(target)}`}</button></div></div>`:st.importMsg?`<p class="hdg-sp-msg">${H(st.importMsg)}</p>`:''}
 </div>`;
}
function parseCsv(text){
 const rows=[];let row=[],cell='',q=false;
 for(let i=0;i<text.length;i++){const c=text[i];
  if(q){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else q=false;}else cell+=c;}
  else if(c==='"')q=true;else if(c===','){row.push(cell);cell='';}else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell='';}else cell+=c;}
 if(cell||row.length){row.push(cell);rows.push(row);}
 return rows;
}
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
function headerDate(v){const m=String(v||'').match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/);if(!m||!MON[m[2].toLowerCase()])return '';return `${m[3]}-${String(MON[m[2].toLowerCase()]).padStart(2,'0')}-${m[1].padStart(2,'0')}`;}
/* Empty slots: "-", "TBA", "(open)", and the sheet's dropdown prompts ("choose speaker...", "path...") */
const PLACE=/^(\(?\s*(open|tba|tbd|tbc|vacant|-+|…+|\.+)\s*\)?|speaker|name|title|path|pathway|project)$|(\.\.\.|…)\s*$|^choose\b|^select\b/i;
/* "L1P4 part 2" -> L1P4b, "L3e2" -> L3E2, "l2p1" -> L2P1 */
function codeOf(v){
 let s=String(v||'').trim();if(!s||PLACE.test(s))return '';
 const part=s.match(/^(L\d+\s*P\d+)\s*part\s*(\d)/i);
 if(part)return part[1].replace(/\s+/g,'').toUpperCase()+(part[2]==='1'?'a':part[2]==='2'?'b':part[2]);
 return /^L\d+\s*[PE]\d*[ab]?$/i.test(s)?s.replace(/\s+/g,'').toUpperCase():s;
}
function rosterRows(text){
 const g=parseCsv(text);if(!g.length)return null;
 const A=g.map(r=>String(r[0]||'').trim());
 let dateRow=-1,cols=[];
 for(let i=0;i<Math.min(g.length,5)&&dateRow<0;i++){const c=g[i].map((v,j)=>[j,headerDate(v)]).filter(x=>x[1]);if(c.length>=2){dateRow=i;cols=c;}}
 if(dateRow<0)return null;
 const find=(re,from)=>{for(let i=from;i<A.length;i++)if(re.test(A[i]))return i;return -1;};
 const out=[];let skipped=0;
 const blocks=[];for(let i=0;i<A.length;i++){const m=A[i].match(/^speaker\s*(\d+)/i);if(m)blocks.push({slot:+m[1],i});}
 const edu=find(/^edu(cation)?\s*session/i,0);
 for(const [j,date] of cols){
  for(const b of blocks){
   const cell=k=>{const i=k<0?-1:k;return i>=0?String((g[i]||[])[j]||'').trim():'';};
   const near=(re)=>{for(let i=b.i+1;i<Math.min(A.length,b.i+9);i++){if(/^speaker\s*\d+/i.test(A[i])||/^edu/i.test(A[i]))break;if(re.test(A[i].replace(/^[-\s]+/,'')))return i;}return -1;};
   const speaker=cell(b.i).replace(/\s+/g,' ');
   if(!speaker||PLACE.test(speaker)){if(speaker)skipped++;continue;}
   const v=re=>{const x=cell(near(re));return PLACE.test(x)||/\.\.\.$/.test(x)?'':x;};
   out.push({date,slot:b.slot,kind:'speech',speaker,title:v(/^title/i),pathway:v(/^path/i),projectCode:codeOf(v(/^project\s*num/i)),projectName:v(/^project\s*name/i)||v(/^-*\s*project\s*name/i),duration:v(/^time/i),evaluator:v(/^evaluator/i)});
  }
  if(edu>=0){const s=String((g[edu]||[])[j]||'').trim();
   if(s&&!PLACE.test(s)){const nx=re=>{for(let i=edu+1;i<Math.min(A.length,edu+5);i++)if(re.test(A[i].replace(/^[-\s]+/,'')))return String((g[i]||[])[j]||'').trim();return '';};
    out.push({date,slot:0,kind:'education',speaker:s,title:nx(/^title/i),duration:nx(/^time/i)});}}
 }
 out.forEach(r=>Object.keys(r).forEach(k=>{if(r[k]===''||r[k]==null)delete r[k];}));
 const ds=cols.map(c=>c[1]).sort();
 return {rows:out,meetings:cols.length,first:ds[0],last:ds[ds.length-1],skipped};
}
async function doImport(){
 if(!st.preview||!st.club)return;st.busy=true;st.importMsg='';render();
 try{
  const res=await cloud().importClubSpeeches(st.club,st.preview.rows,'Roster sheet import',st.series);
  st.importMsg=`Imported: ${res.added} added, ${res.updated} updated${res.keptFromMeetings?`, ${res.keptFromMeetings} kept from saved agendas`:''}${res.skipped?`, ${res.skipped} skipped`:''}.`;
  st.preview=null;st.log=null;toast(st.importMsg);
 }catch(e){st.importMsg=String(e&&e.message||e);}
 st.busy=false;render();
}

/* ---------- events ---------- */
document.addEventListener('click',async e=>{
 const panel=e.target.closest&&e.target.closest('#communityPanelSpeeches');if(!panel)return;
 const v=e.target.closest('[data-sp-view]');if(v){st.view=v.dataset.spView;render();if(st.view==='club'&&st.club&&!st.log)loadClub();return;}
 const sr=e.target.closest('[data-sp-series]');if(sr){if(sr.dataset.spSeries===st.series)return;st.series=sr.dataset.spSeries;st.log=null;st.members=null;st.preview=null;if(st.view==='club')loadClub();else render();return;}
 const yr=e.target.closest('[data-sp-year]');if(yr){st.year=yr.dataset.spYear;render();return;}
 const a=e.target.closest('[data-sp]');if(!a)return;
 const act=a.dataset.sp,id=a.dataset.id;
 if(act==='add'){st.adding=true;st.msg='';render();return;}
 if(act==='add-cancel'){st.adding=false;render();return;}
 if(act==='add-save'){
  const val=x=>(document.getElementById(x)||{}).value||'';
  if(!val('spDate')||!val('spClub').trim()){st.msg='Date and club are needed.';render();return;}
  const pj=val('spProj').trim(),m=pj.match(/^(L\d+\s*[PE]\d*[a-z]?)\s*(.*)$/i);
  st.busy=true;render();
  try{await cloud().addMySpeech({date:val('spDate'),clubLabel:val('spClub').trim(),title:val('spTitle').trim(),pathway:val('spPath').trim(),
    projectCode:m?m[1].replace(/\s+/g,'').toUpperCase():'',projectName:m?m[2]:pj,evaluator:val('spEval').trim()});
   st.adding=false;st.busy=false;toast('Speech added to your record.');await loadMine();}
  catch(err){st.busy=false;st.msg=String(err&&err.message||err);render();}
  return;
 }
 if(act==='delete'){if(!confirm('Remove this speech from your record?'))return;
  try{await cloud().deleteMySpeech(id);await loadMine();}catch(err){toast(String(err&&err.message||err),'warn');}return;}
 if(act==='cancel'||act==='uncancel'){
  try{await cloud().updateSpeech(id,{cancelled:act==='cancel'});await loadClub();}catch(err){toast(String(err&&err.message||err),'warn');}return;}
 if(act==='import')doImport();
 if(act==='import-clear'){st.preview=null;st.importMsg='';render();}
});
async function readRoster(file){
 if(!file)return;
 const text=await file.text();const p=rosterRows(text);st.fileName=file.name;
 if(!p||!p.rows.length){st.preview=null;st.importMsg='No speeches found in '+file.name+'. Download the roster tab itself as CSV (one column per meeting, dates in the first rows).';}
 else{st.preview=p;st.importMsg='';}
 render();
}
document.addEventListener('change',async e=>{
 if(e.target&&e.target.id==='hdgSpClubPick'){st.club=String(e.target.value||'');st.series='';st.log=null;st.members=null;st.preview=null;if(st.view==='club')loadClub();else render();}
 if(e.target&&e.target.id==='hdgSpFile'&&e.target.files&&e.target.files[0])readRoster(e.target.files[0]);
});
document.addEventListener('input',e=>{
 if(e.target&&e.target.id==='hdgSpQ'){st.q=e.target.value;const box=document.getElementById('hdgSpLog');if(box)box.innerHTML=logHTML();}
});
['dragenter','dragover'].forEach(t=>document.addEventListener(t,e=>{const d=e.target.closest&&e.target.closest('#hdgSpDrop');if(!d||!st.club)return;e.preventDefault();d.classList.add('is-over');}));
document.addEventListener('dragleave',e=>{const d=e.target.closest&&e.target.closest('#hdgSpDrop');if(d)d.classList.remove('is-over');});
document.addEventListener('drop',e=>{const d=e.target.closest&&e.target.closest('#hdgSpDrop');if(!d)return;e.preventDefault();d.classList.remove('is-over');if(st.club)readRoster(e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0]);});

/* ---------- agenda: a linked speaker's history under their row ---------- */
const hist=new Map(); /* member ID -> Promise of speeches */
function historyFor(memberId){
 if(!hist.has(memberId))hist.set(memberId,cloud().speechHistory(memberId,null,null).catch(()=>null));
 return hist.get(memberId);
}
function hintHTML(list,row){
 if(!Array.isArray(list))return '';
 /* v689: leave out the meeting being edited (same date and club). The date used to be read from a
    data-meeting-date attribute the agenda editor never has, so a saved agenda warned about itself. */
 let rec=null;try{rec=typeof communityAgendaCurrentRecord==='function'?communityAgendaCurrentRecord():null;}catch(_){}
 const date=String(rec&&rec.meetingDate||row.closest('[data-meeting-date]')?.dataset.meetingDate||'').slice(0,10);
 const club=rec&&rec.clubNumber?cn(rec.clubNumber):'';
 const sameMeeting=s=>!!date&&String(s.date||'').slice(0,10)===date&&(!club||!s.club||cn(s.club)===club);
 const done=list.filter(s=>s.status==='delivered'&&s.kind==='speech'&&!sameMeeting(s));
 const code=String((row.querySelector('.agenda-sp-project-num')||{}).value||'').replace(/\s+/g,'').toUpperCase();
 const repeat=code&&done.find(s=>String(s.projectCode||'').replace(/\s+/g,'').toUpperCase()===code);
 const recent=done.slice(0,3).map(s=>`${H(s.projectCode||s.title||'Speech')} · ${H(day(s.date))} · ${H(s.clubName||'')}`).join(' &nbsp;|&nbsp; ');
 const evals=[...new Set(done.map(s=>s.evaluator).filter(Boolean))].slice(0,3);
 if(!done.length)return '<div class="hdg-sp-hint">No earlier speeches recorded.</div>';
 return `<div class="hdg-sp-hint">${repeat?`<b class="hdg-sp-hint-warn">${H(code)} was already given on ${H(day(repeat.date))} at ${H(repeat.clubName||'')}.</b> `:''}
  Last speeches: ${recent}${evals.length?`<br>Evaluated recently by ${evals.map(H).join(', ')}`:''}</div>`;
}
let hintTimer=0;
function decorateAgenda(){
 clearTimeout(hintTimer);
 hintTimer=setTimeout(()=>{
  if(!cloud()||typeof cloud().speechHistory!=='function'||typeof window.resolveMemberIdentity!=='function')return;
  document.querySelectorAll('.agenda-speaker-edit-row').forEach(async row=>{
   const name=(row.querySelector('.agenda-sp-name')||{}).value||'';
   let hit=null;try{hit=window.resolveMemberIdentity(name,'');}catch(_){}
   const mid=hit&&hit.memberId?String(hit.memberId):'';
   const old=row.querySelector('.hdg-sp-hint');
   if(!mid){if(old)old.remove();return;}
   if(old&&old.dataset.mid===mid&&old.dataset.code===(row.querySelector('.agenda-sp-project-num')||{}).value)return;
   const list=await historyFor(mid);
   const html=hintHTML(list,row);
   const now=row.querySelector('.hdg-sp-hint');if(now)now.remove();
   if(!html)return;
   const note=row.querySelector('.agenda-speaker-profile-note')||row.lastElementChild;
   note.insertAdjacentHTML('afterend',html);
   const el=row.querySelector('.hdg-sp-hint');if(el){el.dataset.mid=mid;el.dataset.code=(row.querySelector('.agenda-sp-project-num')||{}).value||'';}
  });
 },250);
}
new MutationObserver(muts=>{if(muts.some(m=>[...m.addedNodes].some(n=>n.nodeType===1&&(n.matches?.('.agenda-speaker-edit-row')||n.querySelector?.('.agenda-speaker-edit-row')))))decorateAgenda();})
 .observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('change',e=>{if(e.target&&e.target.closest&&e.target.closest('.agenda-speaker-edit-row'))decorateAgenda();});

/* ---------- start ---------- */
async function clubsICanSee(){
 const out=new Map();
 try{(await cloud().myExcoClubs()||[]).forEach(c=>out.set(cn(c.club),{club:cn(c.club),name:c.name}));}catch(_){}
 /* Leader app: the clubs in the division's lists. The server still checks each one. */
 try{if(typeof db!=='undefined'&&document.getElementById('officers'))(db.clubs||[]).forEach(c=>{const k=cn(c.number);if(k&&!out.has(k))out.set(k,{club:k,name:c.name});});}catch(_){}
 return [...out.values()].sort((a,b)=>String(a.name).localeCompare(b.name));
}
/* The club's Area (e.g. "G1"), from the division's lists or the District 87 directory; '' when unknown. */
function areaOf(k){
 try{if(typeof db!=='undefined'){const c=(db.clubs||[]).find(x=>cn(x.number)===k);if(c&&c.area)return String(c.area).trim().toUpperCase();}}catch(_){}
 try{if(typeof district87DirectoryRows==='function'){const c=district87DirectoryRows().find(x=>cn(x.number)===k);
  if(c&&c.area){const a=String(c.area).trim().toUpperCase();return /^[A-Z]/.test(a)?a:String(c.division||'').toUpperCase()+(Number(a)||a);}}}catch(_){}
 return '';
}
async function boot(tries=0){
 const c=cloud();
 if(!c||typeof c.mySpeeches!=='function'||typeof c.accountId!=='function'||!c.accountId()){if(tries<40)setTimeout(()=>boot(tries+1),1500);return;}
 st.clubs=await clubsICanSee();
 addTab();
}
window.hdgSpeechRoster=rosterRows; /* for tests */

const css=document.createElement('style');css.id='hdg-speeches-style';css.textContent=`
.hdg-sp{display:grid;gap:14px;--sp-line:var(--v6-line,rgba(255,255,255,.18));--sp-mut:var(--v6-mut,#b7c6da);--sp-acc:var(--v6-acc,#f2b94b)}
.hdg-sp .sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.hdg-sp-tabs{display:flex;flex-wrap:wrap;gap:6px}
.hdg-sp-tabs button{min-height:38px;padding:0 14px;border-radius:999px;border:1px solid var(--sp-line);background:transparent;color:inherit;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}
.hdg-sp-tabs button.on{background:var(--sp-acc);border-color:var(--sp-acc);color:#092d56}
.hdg-sp-card{border:1px solid var(--sp-line);border-radius:16px;background:var(--v6-card,#083f79);padding:16px 18px;display:grid;gap:12px;color:#fff;min-width:0}
.hdg-sp-head{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}
.hdg-sp-kicker{font-size:12px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--sp-acc)}
.hdg-sp-sub{font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--sp-mut);margin-top:4px}
.hdg-sp-muted,.hdg-sp small{color:var(--sp-mut)}
.hdg-sp-muted{font-size:13.5px;margin:0}
.hdg-sp-sep{margin:-4px 4px}
/* picker */
.hdg-sp-bar{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px 18px}
.hdg-sp-club,.hdg-sp-field{display:grid;gap:5px;font-size:12.5px;font-weight:700;color:var(--sp-mut)}
.hdg-sp-club{flex:0 1 340px;min-width:220px}
.hdg-sp-club select{min-height:40px;padding:6px 12px;border-radius:11px;border:1px solid var(--sp-line);background:var(--v6-in,#06386f);color:#fff;font:inherit;font-size:15px;font-weight:700}
.hdg-sp-seg{display:inline-flex;flex-wrap:wrap;gap:2px;padding:3px;border-radius:12px;background:rgba(0,0,0,.18);border:1px solid var(--sp-line)}
.hdg-sp-seg button{min-height:34px;padding:0 13px;border:0;border-radius:9px;background:transparent;color:#dfe8f3;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer;white-space:nowrap}
.hdg-sp-seg button[aria-pressed="true"]{background:var(--sp-acc);color:#092d56}
.hdg-sp-seg.small button{min-height:30px;padding:0 11px;font-size:13px}
/* summary */
.hdg-sp-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.hdg-sp-tile{display:grid;gap:1px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08)}
.hdg-sp-tile b{font-size:22px;line-height:1.15;font-weight:800}
.hdg-sp-tile>span{font-size:13px;font-weight:700}
.hdg-sp-tile small{font-size:12px}
/* v683: was "warn", which the Toastmasters themes paint pale yellow app-wide (unreadable gold on cream). */
.hdg-sp-tile.is-alert{background:rgba(242,185,75,.14);border-color:rgba(242,185,75,.55)}
.hdg-sp-tile.is-alert b{color:#ffd28a}
.hdg-sp-tile.is-alert>span{color:#fff}
.hdg-sp-tile.is-alert small{color:#ffe2a8}
.hdg-sp-tile b .is-date{font-size:19px;font-weight:800}
/* filters */
.hdg-sp-filters{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between}
.hdg-sp-search{flex:1 1 220px;max-width:360px}
.hdg-sp-search input{width:100%;min-height:36px;padding:6px 12px;border-radius:10px;border:1px solid var(--sp-line);background:var(--v6-in,#06386f);color:#fff;font:inherit;font-size:14px}
/* speeches by meeting */
.hdg-sp-log{display:grid;gap:10px}
.hdg-sp-meet{border:1px solid rgba(255,255,255,.1);border-radius:12px;overflow:hidden}
.hdg-sp-meet header{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;padding:8px 12px;background:rgba(255,255,255,.05)}
.hdg-sp-meet header b{font-size:14px}
.hdg-sp-meet header span{font-size:13px;font-weight:700;color:#dfe8f3}
.hdg-sp-meet header small{font-size:12.5px;margin-left:auto}
.hdg-sp-item{display:grid;grid-template-columns:minmax(140px,1fr) minmax(0,2.2fr) minmax(90px,.8fr) 118px;gap:4px 16px;align-items:center;padding:9px 12px;border-top:1px solid rgba(255,255,255,.07)}
.hdg-sp-meet header+.hdg-sp-item{border-top:0}
.hdg-sp-item:not(:has(.hdg-sp-who)){grid-template-columns:minmax(0,2.4fr) minmax(90px,.8fr) 118px}
.hdg-sp-who,.hdg-sp-what,.hdg-sp-eval{display:grid;gap:2px;min-width:0}
.hdg-sp-who b{font-size:14.5px}
.hdg-sp-who small,.hdg-sp-eval small,.hdg-sp-what>small{font-size:12px}
.hdg-sp-title{font-size:14.5px;font-weight:600}
.hdg-sp-proj{display:flex;flex-wrap:wrap;align-items:center;gap:4px 7px;font-size:13px;color:#cfdced}
.hdg-sp-code{display:inline-block;font-size:11.5px;font-weight:800;letter-spacing:.02em;padding:1px 7px;border-radius:6px;background:rgba(242,185,75,.18);color:#ffe2a8;border:1px solid rgba(242,185,75,.4)}
.hdg-sp-code.edu{background:rgba(118,175,255,.18);color:#d6e7ff;border-color:rgba(118,175,255,.45)}
.hdg-sp-eval b{font-size:13.5px;font-weight:600}
.hdg-sp-side{display:flex;align-items:center;gap:8px;justify-content:flex-end}
.hdg-sp-link{border:0;background:transparent;color:var(--sp-mut);font:inherit;font-size:12.5px;font-weight:700;padding:4px 6px;border-radius:7px;cursor:pointer;opacity:0;transition:opacity .15s}
.hdg-sp-item:hover .hdg-sp-link,.hdg-sp-link:focus-visible{opacity:1}
.hdg-sp-link:hover{color:#fff;background:rgba(255,255,255,.1)}
@media(hover:none){.hdg-sp-link{opacity:1}}
.hdg-sp-item.is-cancelled .hdg-sp-who,.hdg-sp-item.is-cancelled .hdg-sp-what,.hdg-sp-item.is-cancelled .hdg-sp-eval{opacity:.5;text-decoration:line-through}
.hdg-sp-item.is-cancelled .hdg-sp-link{opacity:1}
.hdg-sp-pill{display:inline-block;font-size:11.5px;font-weight:800;padding:2px 9px;border-radius:99px;white-space:nowrap}
.hdg-sp-pill.planned{background:rgba(118,175,255,.22);color:#d6e7ff}
.hdg-sp-pill.cancelled{border:1px solid rgba(255,255,255,.3);color:var(--sp-mut)}
/* speaker queue */
.hdg-sp-chips{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.hdg-sp-chip{display:grid;gap:0;padding:6px 11px;border-radius:11px;border:1px solid rgba(255,210,138,.45);background:rgba(255,210,138,.08)}
.hdg-sp-chip b{font-size:13.5px}
.hdg-sp-chip small{font-size:11.5px}
.hdg-sp-chip.never{border-style:dashed}
.hdg-sp-mlist{list-style:none;margin:0;padding:0;display:grid}
.hdg-sp-next{text-align:right}
.hdg-sp-mrow{display:grid;grid-template-columns:minmax(160px,1fr) minmax(0,2.4fr) 160px;gap:4px 16px;align-items:center;padding:8px 2px;border-top:1px solid rgba(255,255,255,.07)}
/* My speeches */
.hdg-sp-paths{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:10px}
.hdg-sp-path{border:1px solid var(--sp-line);border-radius:12px;padding:10px 12px;display:grid;gap:6px}
.hdg-sp-path-top{display:flex;justify-content:space-between;gap:8px}
.hdg-sp-levels{display:flex;gap:4px;flex-wrap:wrap}
.hdg-sp-lv{font-size:12px;font-weight:800;padding:3px 8px;border-radius:8px;border:1px solid var(--sp-line);color:var(--sp-mut)}
.hdg-sp-lv.on{background:var(--sp-acc);border-color:var(--sp-acc);color:#092d56}
.hdg-sp-add{padding-top:4px}
.hdg-sp-editor{border:1px solid var(--sp-acc);border-radius:14px;padding:14px;display:grid;gap:10px}
.hdg-sp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px}
.hdg-sp-grid label{display:grid;gap:5px;font-size:13px;font-weight:700;color:var(--sp-mut)}
.hdg-sp-grid .wide{grid-column:1/-1}
.hdg-sp-grid input{min-height:42px;padding:8px 12px;border-radius:12px;border:1px solid var(--sp-line);background:var(--v6-in,#06386f);color:#fff;font:inherit;font-size:16px}
.hdg-sp-actions{display:flex;align-items:center;gap:10px;justify-content:flex-end;flex-wrap:wrap}
.hdg-sp-actions .btn{min-height:42px;padding:0 18px;opacity:1!important}
.hdg-sp-msg{flex:1;font-size:13.5px;font-weight:600}
.hdg-sp-note{padding:14px;border:1px dashed var(--sp-line);border-radius:12px;color:var(--sp-mut)}
.hdg-sp-note.bad{color:#ffc9c9}
/* tables (My speeches import preview) */
.hdg-sp-wrap{overflow-x:auto}
.hdg-sp-table{width:100%;border-collapse:collapse}
.hdg-sp-table th{text-align:left;font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--sp-mut);padding:7px 9px;border-bottom:1px solid var(--sp-line)}
.hdg-sp-table td{padding:8px 9px;border-bottom:1px solid rgba(255,255,255,.08);font-size:14px;vertical-align:top}
.hdg-sp-date{white-space:nowrap;font-weight:700}
/* import steps */
.hdg-sp-steps ol{list-style:none;margin:0;padding:0;display:grid;gap:16px}
.hdg-sp-steps li{display:grid;grid-template-columns:30px minmax(0,1fr);gap:12px}
.hdg-sp-steps li>div:last-child{display:grid;gap:7px;min-width:0}
.hdg-sp-steps li b{font-size:15px}
.hdg-sp-step-n{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:14px;background:var(--sp-acc);color:#092d56}
.hdg-sp-more summary{cursor:pointer;font-size:13px;font-weight:700;color:#dfe8f3}
.hdg-sp-more p{margin-top:6px}
.hdg-sp-drop{position:relative;display:flex;align-items:center;gap:14px;padding:18px;border:2px dashed rgba(255,255,255,.3);border-radius:14px;cursor:pointer;transition:background .15s,border-color .15s}
.hdg-sp-drop:hover,.hdg-sp-drop.is-over{border-color:var(--sp-acc);background:rgba(242,185,75,.08)}
.hdg-sp-drop.is-off{opacity:.55;cursor:not-allowed}
.hdg-sp-drop input{position:absolute;inset:0;opacity:0;cursor:inherit}
.hdg-sp-drop>span:last-child{display:grid;gap:2px}
.hdg-sp-drop-ic{font-size:26px;line-height:1;color:var(--sp-acc)}
.hdg-sp-preview{display:grid;gap:10px;border-top:1px solid var(--sp-line);padding-top:14px}
.hdg-sp-hint{grid-column:1/-1;font-size:12.5px;line-height:1.45;color:var(--sp-mut,#b7c6da);padding:6px 10px;border-left:3px solid var(--v6-acc,#f2b94b);border-radius:0;margin-top:4px}
.hdg-sp-hint-warn{color:#ffd28a}
@media(max-width:720px){
 .hdg-sp-item,.hdg-sp-item:not(:has(.hdg-sp-who)),.hdg-sp-mrow{grid-template-columns:minmax(0,1fr) auto}
 .hdg-sp-item .hdg-sp-who{grid-column:1/-1}
 .hdg-sp-item .hdg-sp-eval{grid-column:1;grid-row:auto}
 .hdg-sp-mrow .hdg-sp-what{grid-column:1/-1;grid-row:2}
 .hdg-sp-meet header small{margin-left:0;width:100%}
 .hdg-sp-table thead{display:none}.hdg-sp-table tr{display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:8px 0;border-bottom:1px solid var(--sp-line)}.hdg-sp-table td{border:0;padding:2px 4px}
}
`;
document.head.appendChild(css);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>boot(),{once:true});else boot();
})();
