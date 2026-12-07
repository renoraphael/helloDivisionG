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
const st={view:'mine',mine:null,clubs:[],club:'',series:'',log:null,members:null,adding:false,msg:'',busy:false,importText:'',preview:null,importMsg:''};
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
function pill(s){return `<span class="hdg-sp-pill ${H(s.status)}">${H(STATUS[s.status]||s.status)}</span>`;}
function proj(s){return [s.projectCode,s.projectName].filter(Boolean).join(' ');}
function row(s,opts={}){
 const who=opts.who?`<td><b>${H(s.speaker)}</b>${s.memberId?` <small>#${H(cn(s.memberId))}</small>`:''}</td>`:'';
 const whereCell=opts.club?`<td>${H(where(s))}</td>`:'';
 const act=opts.manage?`<td class="hdg-sp-act">${s.status==='cancelled'?`<button type="button" class="btn ghost" data-sp="uncancel" data-id="${H(s.id)}">Restore</button>`:`<button type="button" class="btn ghost" data-sp="cancel" data-id="${H(s.id)}">Mark cancelled</button>`}</td>`
  :opts.own&&s.source==='member'?`<td class="hdg-sp-act"><button type="button" class="btn ghost" data-sp="delete" data-id="${H(s.id)}">Remove</button></td>`:opts.own||opts.manage?'<td></td>':'';
 return `<tr class="${s.status==='cancelled'?'is-cancelled':''}"><td class="hdg-sp-date">${H(day(s.date))}</td>${who}${whereCell}
  <td>${s.kind==='education'?'<span class="hdg-sp-kind">Education</span> ':''}${H(s.title||'')}${s.title?'':'<span class="hdg-sp-muted">No title</span>'}</td>
  <td>${H(s.pathway||'')}${s.pathway&&proj(s)?'<br>':''}<small>${H(proj(s))}</small></td><td>${H(s.evaluator||'')}</td><td>${pill(s)}</td>${act}</tr>`;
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
function table(list,opts,empty){
 if(!list.length)return `<p class="hdg-sp-muted">${H(empty)}</p>`;
 const head=`<tr><th>Date</th>${opts.who?'<th>Speaker</th>':''}${opts.club?'<th>Club</th>':''}<th>Title</th><th>Project</th><th>Evaluator</th><th>Status</th>${opts.own||opts.manage?'<th></th>':''}</tr>`;
 return `<div class="hdg-sp-wrap"><table class="hdg-sp-table"><thead>${head}</thead><tbody>${list.map(s=>row(s,opts)).join('')}</tbody></table></div>`;
}

/* One option per roster: the club's main meetings, then each of its meeting series. */
function rosterPicker(){
 const opts=st.clubs.map(c=>rostersOf(c.club,(st.known||{})[c.club]).map(k=>{const v=c.club+'|'+k,sel=c.club===st.club&&k===st.series;
  return `<option value="${H(v)}"${sel?' selected':''}>${H(c.name)}${k?' · '+H(seriesName(c.club,k)):''}</option>`;}).join('')).join('');
 return `<label class="hdg-sp-club"><span>Roster</span><select id="hdgSpClubPick"><option value="">Choose a club</option>${opts}</select></label>`;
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
  ${up.length?`<div class="hdg-sp-card"><div class="hdg-sp-kicker">Coming up</div>${table(up,{club:1,own:1},'')}</div>`:''}
  <div class="hdg-sp-card"><div class="hdg-sp-kicker">Speeches given</div>${table(past,{club:1,own:1},'No speeches recorded yet. They appear here when a club saves an agenda with you as a speaker.')}
   <div class="hdg-sp-add">${add}</div></div>
  ${(m.evaluated||[]).length?`<div class="hdg-sp-card"><div class="hdg-sp-kicker">Speeches you evaluated</div>${table(m.evaluated,{who:1,club:1},'')}</div>`:''}`;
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
function clubView(){
 const picker=rosterPicker();
 const l=st.log;
 if(!st.club)return `<div class="hdg-sp-card" id="hdgSpClub">${picker}</div>`;
 if(!l)return `<div class="hdg-sp-card" id="hdgSpClub">${picker}<div class="hdg-sp-note">Loading…</div></div>`;
 if(l.error)return `<div class="hdg-sp-card" id="hdgSpClub">${picker}<div class="hdg-sp-note bad">${H(l.error)}</div></div>`;
 const at=l.atClub||[],up=at.filter(s=>s.status==='planned').reverse(),past=at.filter(s=>s.status!=='planned');
 return `<div class="hdg-sp-card" id="hdgSpClub">${picker}</div>
  ${st.series?`<p class="hdg-sp-muted">This roster is ${H(seriesName(st.club,st.series))}, kept separate from the club's main meetings.</p>`:membersGrid(at.concat(l.membersElsewhere||[]))}
  <div class="hdg-sp-card"><div class="hdg-sp-kicker">Coming up</div>${table(up,{who:1,manage:1},'No upcoming speeches on saved agendas.')}</div>
  <div class="hdg-sp-card"><div class="hdg-sp-kicker">${st.series?'Speeches at '+H(seriesName(st.club,st.series)):'Speeches at this club'}</div>${table(past,{who:1,manage:1},'No speeches recorded at this club yet.')}</div>
  ${st.series?'':`<div class="hdg-sp-card"><div class="hdg-sp-kicker">Your members at other clubs</div>${table(l.membersElsewhere||[],{who:1,club:1},'None recorded.')}</div>`}`;
}
/* Members' progress: everyone in the club's member list, with their latest speech and how long ago. */
function membersGrid(all){
 const members=st.members;if(!Array.isArray(members)||!members.length)return '';
 const today=new Date();const weeks=d=>d?Math.floor((today-new Date(d+'T00:00:00'))/(7*864e5)):null;
 const rows=members.map(m=>{
  const mine=all.filter(s=>s.person===m.person&&s.status==='delivered'&&s.kind==='speech').sort((a,b)=>String(b.date).localeCompare(a.date));
  const next=all.find(s=>s.person===m.person&&s.status==='planned');
  const w=weeks(mine[0]&&mine[0].date);
  return {m,mine,next,w};
 }).sort((a,b)=>(b.w??999)-(a.w??999));
 const quiet=rows.filter(r=>!r.next&&(r.w===null||r.w>=8)).length;
 return `<div class="hdg-sp-card"><div class="hdg-sp-kicker">Members</div><p class="hdg-sp-muted">${quiet} member${quiet===1?'':'s'} with no speech in the last 8 weeks and none planned.</p>
  <div class="hdg-sp-wrap"><table class="hdg-sp-table"><thead><tr><th>Member</th><th>Speeches</th><th>Latest</th><th>Next</th></tr></thead><tbody>${rows.map(r=>`
   <tr class="${!r.next&&(r.w===null||r.w>=8)?'is-quiet':''}"><td><b>${H(r.m.name)}</b></td><td>${r.mine.length}</td>
   <td>${r.mine[0]?`${H(proj(r.mine[0])||r.mine[0].title||'')}<br><small>${H(day(r.mine[0].date))} · ${H(where(r.mine[0]))} · ${r.w===0?'this week':r.w+' week'+(r.w===1?'':'s')+' ago'}</small>`:'<span class="hdg-sp-muted">No speech recorded</span>'}</td>
   <td>${r.next?`${H(day(r.next.date))}<br><small>${H(where(r.next))}</small>`:''}</td></tr>`).join('')}</tbody></table></div></div>`;
}

/* ---------- roster sheet import (one column per meeting) ---------- */
function importView(){
 const picker=rosterPicker();
 const p=st.preview;
 return `<div class="hdg-sp-card">${picker}
  <p class="hdg-sp-muted">Choose the roster the sheet belongs to: the club's main meetings or one of its meeting series (each keeps its own roster). In Google Sheets open the roster tab (one column per meeting, rows like "Speaker 1", "-- Title", "-- Pathway", "-- Project Num.", "-- Evaluator 1"), then File → Download → CSV, and choose the file here. Only speeches are read: other rows (roles, Word of the Day) are ignored.</p>
  <input type="file" id="hdgSpFile" accept=".csv,text/csv">
  ${p?`<div class="hdg-sp-preview"><b>${p.rows.length} speeches found</b> in ${p.meetings} meetings (${H(day(p.first))} to ${H(day(p.last))}).${p.skipped?` ${p.skipped} empty or placeholder slots skipped.`:''}
   <div class="hdg-sp-wrap">${table(p.rows.slice(0,8).map(r=>({date:r.date,speaker:r.speaker,title:r.title,pathway:r.pathway,projectCode:r.projectCode,projectName:r.projectName,evaluator:r.evaluator,status:'delivered',kind:r.kind})),{who:1},'')}</div>
   ${p.rows.length>8?`<p class="hdg-sp-muted">…and ${p.rows.length-8} more.</p>`:''}
   <div class="hdg-sp-actions"><span class="hdg-sp-msg" role="status">${H(st.importMsg)}</span><button type="button" class="btn primary" data-sp="import"${st.busy||!st.club?' disabled':''}>${st.busy?'Importing…':'Import '+p.rows.length+' speeches'}</button></div></div>`:st.importMsg?`<p class="hdg-sp-msg">${H(st.importMsg)}</p>`:''}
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
});
document.addEventListener('change',async e=>{
 if(e.target&&e.target.id==='hdgSpClubPick'){const [c,k]=String(e.target.value||'').split('|');st.club=c||'';st.series=k||'';st.log=null;st.members=null;if(st.view==='club')loadClub();else render();}
 if(e.target&&e.target.id==='hdgSpFile'&&e.target.files&&e.target.files[0]){
  const text=await e.target.files[0].text();const p=rosterRows(text);
  if(!p||!p.rows.length){st.preview=null;st.importMsg='No speeches found. Download the roster tab itself as CSV (one column per meeting, dates in the first rows).';}
  else{st.preview=p;st.importMsg='';}
  render();
 }
});

/* ---------- agenda: a linked speaker's history under their row ---------- */
const hist=new Map(); /* member ID -> Promise of speeches */
function historyFor(memberId){
 if(!hist.has(memberId))hist.set(memberId,cloud().speechHistory(memberId,null,null).catch(()=>null));
 return hist.get(memberId);
}
function hintHTML(list,row){
 if(!Array.isArray(list))return '';
 const done=list.filter(s=>s.status==='delivered'&&s.kind==='speech');
 const code=String((row.querySelector('.agenda-sp-project-num')||{}).value||'').replace(/\s+/g,'').toUpperCase();
 const date=row.closest('[data-meeting-date]')?.dataset.meetingDate||'';
 const repeat=code&&done.find(s=>String(s.projectCode||'').toUpperCase()===code&&s.date!==date);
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
async function boot(tries=0){
 const c=cloud();
 if(!c||typeof c.mySpeeches!=='function'||typeof c.accountId!=='function'||!c.accountId()){if(tries<40)setTimeout(()=>boot(tries+1),1500);return;}
 st.clubs=await clubsICanSee();
 addTab();
}
window.hdgSpeechRoster=rosterRows; /* for tests */

const css=document.createElement('style');css.id='hdg-speeches-style';css.textContent=`
.hdg-sp{display:grid;gap:14px}
.hdg-sp-tabs{display:flex;flex-wrap:wrap;gap:6px}
.hdg-sp-tabs button{min-height:38px;padding:0 14px;border-radius:999px;border:1px solid var(--v6-line,rgba(255,255,255,.25));background:transparent;color:inherit;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}
.hdg-sp-tabs button.on{background:var(--v6-acc,#f2b94b);border-color:var(--v6-acc,#f2b94b);color:#092d56}
.hdg-sp-card{border:1px solid var(--v6-line,rgba(255,255,255,.2));border-radius:16px;background:var(--v6-card,#083f79);padding:16px;display:grid;gap:10px;color:#fff}
.hdg-sp-kicker{font-size:12px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--v6-acc,#f2b94b)}
.hdg-sp-wrap{overflow-x:auto}
.hdg-sp-table{width:100%;border-collapse:collapse}
.hdg-sp-table th{text-align:left;font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--v6-mut,#b7c6da);padding:7px 9px;border-bottom:1px solid var(--v6-line,rgba(255,255,255,.2))}
.hdg-sp-table td{padding:9px;border-bottom:1px solid var(--v6-line,rgba(255,255,255,.12));font-size:14px;vertical-align:top}
.hdg-sp-table small,.hdg-sp-muted{color:var(--v6-mut,#b7c6da);font-size:13px}
.hdg-sp-date{white-space:nowrap;font-weight:700}
.hdg-sp-table tr.is-cancelled td{opacity:.55;text-decoration:line-through}
.hdg-sp-table tr.is-quiet td:first-child b{color:#ffd28a}
.hdg-sp-pill{display:inline-block;font-size:11.5px;font-weight:800;padding:2px 9px;border-radius:99px;white-space:nowrap}
.hdg-sp-pill.delivered{background:rgba(79,204,151,.2);color:#c9f5df}
.hdg-sp-pill.planned{background:rgba(118,175,255,.22);color:#d6e7ff}
.hdg-sp-pill.cancelled{border:1px solid rgba(255,255,255,.3);color:var(--v6-mut,#b7c6da)}
.hdg-sp-kind{font-size:11px;font-weight:800;text-transform:uppercase;color:var(--v6-acc,#f2b94b)}
.hdg-sp-act{text-align:right}.hdg-sp-act .btn{min-height:34px;padding:0 12px;opacity:1!important}
.hdg-sp-paths{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:10px}
.hdg-sp-path{border:1px solid var(--v6-line,rgba(255,255,255,.15));border-radius:12px;padding:10px 12px;display:grid;gap:6px}
.hdg-sp-path-top{display:flex;justify-content:space-between;gap:8px}
.hdg-sp-levels{display:flex;gap:4px;flex-wrap:wrap}
.hdg-sp-lv{font-size:12px;font-weight:800;padding:3px 8px;border-radius:8px;border:1px solid var(--v6-line,rgba(255,255,255,.2));color:var(--v6-mut,#b7c6da)}
.hdg-sp-lv.on{background:var(--v6-acc,#f2b94b);border-color:var(--v6-acc,#f2b94b);color:#092d56}
.hdg-sp-add{padding-top:4px}
.hdg-sp-editor{border:1px solid var(--v6-acc,#f2b94b);border-radius:14px;padding:14px;display:grid;gap:10px}
.hdg-sp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px}
.hdg-sp-grid label,.hdg-sp-club{display:grid;gap:5px;font-size:13px;font-weight:700;color:var(--v6-mut,#b7c6da)}
.hdg-sp-grid .wide{grid-column:1/-1}
.hdg-sp-grid input,.hdg-sp-club select{min-height:42px;padding:8px 12px;border-radius:12px;border:1px solid var(--v6-line,rgba(255,255,255,.25));background:var(--v6-in,#06386f);color:#fff;font:inherit;font-size:16px}
.hdg-sp-club{max-width:420px}
.hdg-sp-actions{display:flex;align-items:center;gap:10px;justify-content:flex-end;flex-wrap:wrap}
.hdg-sp-actions .btn{min-height:42px;padding:0 18px;opacity:1!important}
.hdg-sp-msg{flex:1;font-size:13.5px;font-weight:600}
.hdg-sp-note{padding:14px;border:1px dashed var(--v6-line,rgba(255,255,255,.25));border-radius:12px;color:var(--v6-mut,#b7c6da)}
.hdg-sp-note.bad{color:#ffc9c9}
.hdg-sp-hint{grid-column:1/-1;font-size:12.5px;line-height:1.45;color:var(--v6-mut,#b7c6da);padding:6px 10px;border-left:3px solid var(--v6-acc,#f2b94b);border-radius:0;margin-top:4px}
.hdg-sp-hint-warn{color:#ffd28a}
.hdg-sp-preview{display:grid;gap:8px;border-top:1px solid var(--v6-line,rgba(255,255,255,.15));padding-top:10px}
@media(max-width:640px){.hdg-sp-table thead{display:none}.hdg-sp-table tr{display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:8px 0;border-bottom:1px solid var(--v6-line,rgba(255,255,255,.12))}.hdg-sp-table td{border:0;padding:2px 4px}}
`;
document.head.appendChild(css);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>boot(),{once:true});else boot();
})();
