/* v753 edit sheet: the one shape for every add and edit form (project/DESIGN_LANGUAGE.md, "Edit sheet").
   hdSheet shows a plain <form> in a right-side sheet (full height from the bottom on a phone), counts unsaved
   changes, asks before discarding them and turns the form's own selects and inputs into segments, switches and
   chips. The form keeps its real controls, so each save reads them exactly as before.
   Below it: the Directory's four forms (club, officer, member, prospect). */
(function(){
'use strict';
if(window.hdSheet)return;
const $=id=>document.getElementById(id);
const H=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));
const ICON={
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 trash:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
 check:'<path d="m5 12 4 4 10-10"/>',
 clear:'<path d="M9 20h11M5.5 16.5 3.6 14.6a1.5 1.5 0 0 1 0-2.1l8.9-8.9a1.5 1.5 0 0 1 2.1 0l5.8 5.8a1.5 1.5 0 0 1 0 2.1L12 20H9zM8 9l7 7"/>',
 club:'<path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 10h4a1 1 0 0 1 1 1v10M3 21h18M8 8h3M8 12h3M8 16h3"/>',
 chart:'<path d="M5 20V10M12 20V4M19 20v-7"/>',
 cal:'<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
 report:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
 people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5.5a3 3 0 0 1 0 6M18 14.5c2 .7 3 2.3 3 5.5"/>',
 role:'<rect x="4" y="5" width="16" height="15" rx="2"/><circle cx="12" cy="11" r="2.5"/><path d="M8 17c.8-1.7 2.2-2.5 4-2.5s3.2.8 4 2.5M10 3h4"/>',
 phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
 pin:'<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 open:'<path d="M7 17 17 7M9 7h8v8"/>',
 swap:'<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
 archive:'<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11h14V8M10 12h4"/>',
 lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 star:'<path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7L8.2 13.3l-4-3.7L9.6 9z"/>',
 wa:'<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9.5c.3 1.8 1.8 3.6 4 4.5l1-1 1.8.8c-.2 1-1 1.6-2 1.6A6 6 0 0 1 8 9.6c0-1 .6-1.8 1.6-2l.8 1.8z"/>',
 path:'<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7"/>'
};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
/* tell the sheet a value changed; "quiet" keeps the name boxes from searching again while the sheet itself writes */
let quiet=false;
const fire=el=>{quiet=true;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));quiet=false;};

/* ================= the shared sheet ================= */
let dlg=null,cur=null,downOnBackdrop=false;
function make(){
 if(dlg)return dlg;
 dlg=document.createElement('dialog');dlg.id='hdSheet';dlg.className='hds';dlg.setAttribute('aria-labelledby','hdSheetTitle');
 dlg.innerHTML=`<div class="hds-panel" tabindex="-1">
  <header class="hds-head"><span class="hds-lead" aria-hidden="true" hidden></span><div><p class="hds-eye"></p><h2 id="hdSheetTitle"></h2><p class="hds-sub"></p><p class="hds-pills" hidden></p></div><button type="button" class="ds-btn ds-m ds-quiet ds-ico" data-hds="close" aria-label="Close">${svg('close')}</button></header>
  <div class="hds-body"></div>
  <footer class="hds-foot"><button type="button" class="ds-btn ds-m ds-danger ds-ico" data-hds="del">${svg('trash')}</button><button type="button" class="ds-btn ds-m ds-quiet ds-ico" data-hds="clear" aria-label="Clear all fields">${svg('clear')}</button><button type="button" class="ds-btn ds-m ds-quiet" data-hds="extra" hidden></button><span class="hds-n" role="status"></span><span class="hds-grow"></span><button type="button" class="ds-btn ds-quiet" data-hds="close">Cancel</button><button type="submit" class="ds-btn ds-pri" data-hds="save">${svg('check')}<span></span></button></footer>
 </div>`;
 document.body.appendChild(dlg);
 dlg.addEventListener('cancel',e=>{e.preventDefault();close();});
 dlg.addEventListener('close',()=>{if(!dlg.open)teardown();});
 dlg.addEventListener('pointerdown',e=>{downOnBackdrop=e.target===dlg;});
 dlg.addEventListener('click',e=>{
  if(e.target===dlg){if(downOnBackdrop)close();return;}
  const b=e.target.closest('[data-hds]');if(!b||!cur)return;
  const what=b.dataset.hds;
  if(what==='close')close();else if(what==='del')cur.del?.();else if(what==='clear'){cur.clear?.();enhance(cur.form);count();}else if(what==='extra')cur.extra?.run();
 });
 dlg.addEventListener('input',count);dlg.addEventListener('change',count);
 return dlg;
}
/* what would be lost: every named or identified control; hidden ones only when marked data-count */
const controls=form=>[...form.querySelectorAll('input,select,textarea')].filter(e=>(e.id||e.name)&&!e.matches('[data-nosnap]')&&(e.type!=='hidden'||e.hasAttribute('data-count')));
const snapshot=form=>new Map(controls(form).map(e=>[e.id||e.name,e.type==='checkbox'?String(e.checked):e.value]));
function changed(){
 if(!cur)return 0;
 let n=0;snapshot(cur.form).forEach((v,k)=>{if(cur.start.has(k)&&cur.start.get(k)!==v)n++;});return n;
}
function count(){
 if(!cur)return;
 const n=changed();dlg.querySelector('.hds-n').textContent=n?`${n} change${n===1?'':'s'}`:'';
 cur.form.querySelectorAll('[data-place]').forEach(f=>{f.hidden=cur.form.querySelector('#clubMode')?.value==='Online';});
}
function teardown(){
 if(!cur)return;
 const c=cur;cur=null;
 if(c.home)c.home.replaceWith(c.form);else c.form.remove();
 document.documentElement.classList.remove('hds-lock');
 const tip=$('dsTip');if(tip){tip.classList.remove('show');document.body.appendChild(tip);}
 c.closed?.();
}
/* close(true) after a save or a delete; close() asks first when something would be lost. Returns false if kept open. */
function close(force){
 if(!cur)return true;
 if(!force&&changed()&&!confirm('Discard your unsaved changes?'))return false;
 teardown();if(dlg.open)dlg.close();
 return true;
}
/* o: form, eyebrow, title, sub, saveLabel, del (and delLabel), clear, focus, closed */
function open(o){
 make();if(!close())return false;
 const home=o.form.isConnected?document.createComment('hds'):null;
 if(home)o.form.before(home);
 o.form.classList.add('hds-form');
 dlg.querySelector('.hds-body').replaceChildren(o.form);
 dlg.querySelector('.hds-eye').textContent=o.eyebrow||'';
 dlg.querySelector('h2').textContent=o.title||'';
 dlg.querySelector('.hds-sub').textContent=o.sub||'';
 const lead=dlg.querySelector('.hds-lead');lead.hidden=!o.lead;lead.textContent=o.lead||'';
 const pills=dlg.querySelector('.hds-pills');pills.hidden=!o.pills;pills.innerHTML=o.pills||'';
 const extra=dlg.querySelector('[data-hds="extra"]');extra.hidden=!o.extra;extra.innerHTML=o.extra?`${svg(o.extra.icon||'archive')}<span>${H(o.extra.label)}</span>`:'';if(o.extra?.tip)extra.title=o.extra.tip;else extra.removeAttribute('title');
 const del=dlg.querySelector('[data-hds="del"]');del.hidden=!o.del;del.setAttribute('aria-label',o.delLabel||'Delete');
 dlg.querySelector('[data-hds="clear"]').hidden=!o.clear;
 const save=dlg.querySelector('[data-hds="save"]');save.setAttribute('form',o.form.id);save.querySelector('span').textContent=o.saveLabel||'Save';
 cur={form:o.form,home,del:o.del,clear:o.clear,extra:o.extra,closed:o.closed,start:new Map()};
 enhance(o.form);
 cur.start=snapshot(o.form);count();
 document.documentElement.classList.add('hds-lock');
 if(!dlg.open)dlg.showModal();
 const tip=$('dsTip');if(tip)dlg.appendChild(tip); /* a modal dialog covers anything left in the page */
 dlg.querySelector('.hds-body').scrollTop=0;
 (o.focus?o.form.querySelector(o.focus):dlg.querySelector('.hds-panel'))?.focus({preventScroll:true});
 return true;
}

/* ---------- the controls ---------- */
function ui(after,cls,html){
 const box=document.createElement('div');box.className='hds-ui '+cls;box.innerHTML=html;after.after(box);return box;
}
function enhance(form){
 form.querySelectorAll('.hds-ui').forEach(x=>x.remove());
 form.querySelectorAll('h3[data-ic]').forEach(h=>{if(!h.querySelector(':scope>svg'))h.insertAdjacentHTML('afterbegin',svg(h.dataset.ic));});
 form.querySelectorAll('select[data-seg]').forEach(segment);
 form.querySelectorAll('select[data-switch]').forEach(toggle);
 form.querySelectorAll('input[data-chips]').forEach(chips);
 form.querySelectorAll('select[data-steps]').forEach(steps);
}
const native=el=>{el.classList.add('hds-native');el.tabIndex=-1;};
const nameOf=el=>el.labels?.[0]?.textContent||el.getAttribute('aria-label')||el.dataset.switch||'';
function segment(sel){
 native(sel);
 const kind=sel.dataset.seg,opts=[...sel.options];
 const box=ui(sel,kind==='grid'?'hds-grid':'hds-seg',opts.map((o,i)=>{
  const word=kind==='values'?(o.value||'Not set'):(o.dataset.short||o.textContent);
  return `<button type="button" role="radio" data-i="${i}" aria-checked="${i===sel.selectedIndex}"${o.dataset.tone?` data-tone="${o.dataset.tone}"`:''}${word!==o.textContent?` title="${H(o.textContent)}"`:''}>${H(word)}${kind==='grid'&&word!==o.textContent?`<small>${H(o.dataset.sub||o.textContent)}</small>`:''}</button>`;
 }).join(''));
 box.setAttribute('role','radiogroup');box.setAttribute('aria-label',nameOf(sel));
 box.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  sel.selectedIndex=+b.dataset.i;box.querySelectorAll('button').forEach(x=>x.setAttribute('aria-checked',String(x===b)));fire(sel);
 });
}
function toggle(sel){
 native(sel);
 const box=ui(sel,'hds-sw',`<button type="button" role="switch" aria-checked="${sel.value==='true'}"${sel.dataset.tone?` data-tone="${sel.dataset.tone}"`:''}><span>${H(sel.dataset.switch)}</span><i aria-hidden="true"></i></button>`);
 box.firstElementChild.addEventListener('click',e=>{
  const on=sel.value!=='true';sel.value=String(on);e.currentTarget.setAttribute('aria-checked',String(on));fire(sel);
 });
}
/* names shown as chips; the real input keeps the comma separated text the app has always saved */
function chips(input){
 native(input);
 let list=String(input.value||'').split(/[,，]/).map(s=>s.trim()).filter(Boolean);
 const label=nameOf(input);
 const box=ui(input,'hds-chips',`<span></span><input type="text" data-nosnap placeholder="Add…" aria-label="Add to ${H(label)}">`);
 const holder=box.firstElementChild,field=box.lastElementChild;
 const write=()=>{const typing=field.value.trim();input.value=[...list,...(typing?[typing]:[])].join(', ');};
 const paint=()=>{holder.innerHTML=list.map((n,i)=>`<b>${H(n)}<button type="button" data-i="${i}" aria-label="Remove ${H(n)}">×</button></b>`).join('');};
 const take=()=>{const more=field.value.split(/[,，]/).map(s=>s.trim()).filter(Boolean);field.value='';more.forEach(n=>{if(!list.some(x=>x.toLowerCase()===n.toLowerCase()))list.push(n);});paint();};
 field.addEventListener('input',e=>{e.stopPropagation();if(/[,，]/.test(field.value))take();write();fire(input);});
 field.addEventListener('change',e=>e.stopPropagation());
 field.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&field.value.trim()){e.preventDefault();take();write();fire(input);}
  else if(e.key==='Backspace'&&!field.value&&list.length){list.pop();paint();write();fire(input);}
 });
 field.addEventListener('blur',()=>{if(field.value.trim()){take();write();}});
 holder.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;list.splice(+b.dataset.i,1);paint();write();fire(input);field.focus();});
 paint();
}
function steps(sel){
 const note=sel.closest('section')?.querySelector('[data-stage-note]');
 const box=ui(sel,'hds-steps',[...sel.options].map((o,i)=>`<button type="button" data-i="${i}" aria-label="${H(o.textContent)}" title="${H(o.textContent)}"></button>`).join(''));
 sel.before(box);
 const paint=()=>{const at=sel.selectedIndex;box.querySelectorAll('button').forEach((b,i)=>{b.classList.toggle('on',i<=at);b.setAttribute('aria-pressed',String(i===at));});if(note)note.textContent=`step ${at+1} of ${sel.options.length}`;};
 box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;sel.selectedIndex=+b.dataset.i;fire(sel);});
 sel.onchange=paint;paint();
}

window.hdSheet={open,close,isOpen:()=>!!cur,form:()=>cur?.form||null,refresh:()=>{if(cur){enhance(cur.form);count();}}};
window.addEventListener('hashchange',()=>{if(cur)close();});

/* ================= the Directory's forms ================= */
const clubNo=v=>String(v||'').replace(/^0+/,'');
const same=(a,b)=>clubNo(a)===clubNo(b);
const user=()=>activeDashboardUser();
const nice=v=>/^\d{4}-\d{2}-\d{2}/.test(String(v||''))?prettyDate(String(v).slice(0,10)):v;
const say=text=>{try{showDataSafetyNotice(text,'good');}catch(_){}};
const done=()=>window.hdDirDraw?.();
/* a value saved earlier that is not in the list would show blank and be erased on save, so it is added for now */
function keep(sel,value){
 sel.querySelectorAll('option[data-kept]').forEach(o=>o.remove());
 if(value==null||value==='')return;
 if(![...sel.options].some(o=>o.value===String(value))){const o=document.createElement('option');o.value=o.textContent=String(value);o.dataset.kept='1';sel.appendChild(o);}
 sel.value=String(value);
}
const byAreaName=(a,b)=>String(a.area||'').localeCompare(String(b.area||''))||String(a.name||'').localeCompare(String(b.name||''));

/* ---------- club ---------- */
function clubTiles(club){
 const box=$('hdsClubTiles');
 if(!club){box.innerHTML='<p class="hds-empty">These fill in with the next Toastmasters import.</p>';return;}
 const safe=f=>{try{return f();}catch(_){return '—';}};
 const n=v=>Number.isFinite(+v)?+v:0;
 box.innerHTML=[['Base 1 Jul',n(club.baseMembers)],['Members now',safe(()=>currentClubMemberCount(club))],['New',n(club.newMembers)],['Renewed',n(club.renewedMembers)],
  ['Lost',n(club.lostMembers)],['Secured for Mar 2027',safe(()=>mar27SecuredCount(club))],['DCP goals',n(club.dcpGoals)+'/10'],['Officers trained',n(club.officersTrained)]]
  .map(([l,v])=>`<div><small>${H(l)}</small><b>${H(v)}</b></div>`).join('');
}
function openClub(id){
 const club=id?(db.clubs||[]).find(c=>c.id===id):null;
 if((id&&!club)||!hdSheet.close())return;
 const form=$('clubForm');
 form.querySelectorAll('option[data-kept]').forEach(o=>o.remove());
 if(club){
  setClubFormValues(club);
  for(const [fid,key] of [['clubMode','mode'],['clubStatus','status'],['renewalStatus','renewalStatus'],['clubArea','area']])keep($(fid),club[key]||$(fid).value);
 }else resetClubForm();
 const number=$('clubNumber');number.readOnly=!!club?.number;
 number.dataset.raw=number.readOnly?number.value:'';if(number.readOnly)number.value=clubNo(number.value);
 clubTiles(club);
 const online=/^online/i.test($('clubMode').value);
 open({form,eyebrow:club?`Area ${club.area||'—'} · Club${club.number?' '+clubNo(club.number):''}`:'New club',title:club?club.name:'Add a club',
  sub:club?(online?'Online':[club.city,club.island].filter(Boolean).join(' · ')):'Most numbers fill in from the Toastmasters imports.',
  saveLabel:club?'Save':'Add club',delLabel:'Delete club',focus:club?'':'#clubName',
  del:club?()=>{deleteClub(club.id);if(!(db.clubs||[]).some(c=>c.id===club.id)){close(true);done();say('Club deleted');}}:null});
}
/* the app's own handler saves; around it, keys the form does not know about are carried over, then the sheet closes */
let clubBefore=null;
$('clubForm').addEventListener('submit',()=>{const number=$('clubNumber');if(number.readOnly&&number.dataset.raw)number.value=number.dataset.raw;const id=$('clubId').value;clubBefore=id?{...((db.clubs||[]).find(c=>c.id===id)||{})}:null;},true);
$('clubForm').addEventListener('submit',()=>{
 const before=clubBefore;clubBefore=null;
 const now=before?.id&&(db.clubs||[]).find(c=>c.id===before.id);
 if(now){let restored=false;for(const k of Object.keys(before))if(!(k in now)){now[k]=before[k];restored=true;}if(restored)saveData();}
 close(true);done();say('Club saved');
});

/* ---------- officer ---------- */
let officer=null; /* the record being edited, its role as shown, and the clubs this user may choose */
const memberList=()=>db.memberRecords||db.database?.memberRecords||[];
const personKey=m=>String(m.memberId||'').trim()?'id:'+normalized(m.memberId):'n:'+normalized(m.name||'');
const memberNames=m=>[m.name,...memberNicknames(m),memberChineseName(m)].filter(Boolean);
const clubByNo=no=>(db.clubs||[]).find(c=>normalized(c.number)===normalized(no));
const where=m=>[clubByNo(m.clubNumber)?.name||m.clubName,m.active===false?'lapsed':m.renewThrough?'paid through '+nice(m.renewThrough):''].filter(Boolean).join(' · ');
/* v753 polish: shared bits for the edit sheets (approved Edit member / Edit officer mockup) */
const inits=n=>String(n||'').trim().split(/\s+/).filter(w=>/\p{L}/u.test(w)).slice(0,2).map(w=>w[0].toUpperCase()).join('')||'?';
function renew(m){
 if(m.active===false)return 'bad';
 const r=String(m.renewThrough||'').match(/^(\d{4})-(\d{2})/);if(!r)return 'good';
 const now=new Date(),month=now.getFullYear()*12+now.getMonth(),through=+r[1]*12+(+r[2]-1);
 return month<through?'good':month<=through+1?'soon':'bad';
}
const monthYear=v=>{const r=String(v||'').match(/^(\d{4})-(\d{2})/);return r?new Date(+r[1],+r[2]-1,1).toLocaleDateString('en-GB',{month:'short',year:'numeric'}):'';};
const pill=(text,tone='',tip='')=>`<span class="hds-pill${tone?' t-'+tone:''}"${tip?` title="${H(tip)}"`:''}>${tone&&tone!=='plain'?'<i></i>':''}${H(text)}</span>`;
function clubLook(c){
 let b=null;try{b=c?calendarClubBrand(c.number):null;}catch(_){}
 return {name:(b&&b.shortName)||String(c?.name||'Club').replace(/\s*\btoastmasters( club)?\b/ig,'').trim()||String(c?.name||'Club'),
  colour:b&&b.known&&/^[0-9a-f]{6}$/i.test(b.fill)?'#'+b.fill:''};
}
const termYears=t=>{const y=String(t||'').match(/\b(?:19|20)\d{2}\b/g)||[];const a=y[0],b=y[y.length-1];return a&&b&&a!==b?`${a}–${b.slice(2)}`:(a||'');};
const tliPill=(v,n)=>pill(`TLI ${n} ${v===true?'✓':v===false?'✗':'?'}`,v===true?'good':v===false?'bad':'plain',v===true?'Attended':v===false?'Missed':'Not known yet');
const phoneOf=m=>String(m?.phone||'').trim();
function linkedNote(member){
 const box=$('officerForm').querySelector('.hds-linked'),id=$('officerMemberIdEdit').value;
 const m=member||(id?memberList().find(x=>normalized(x.memberId||'')===normalized(id)):null);
 box.hidden=!m&&!id;
 box.closest('.hds-f').classList.toggle('is-linked',!box.hidden);
 const look=m?clubLook(clubByNo(m.clubNumber)):null,st=m?renew(m):'';
 box.innerHTML=box.hidden?'':`<span class="hds-mcard"${look?.colour?` style="--edge:${look.colour}"`:''}><i class="hds-av">${H(inits(m?.name||$('officerNameEdit').value))}</i><span class="hds-mc-t"><b>${H(m?.name||$('officerNameEdit').value||'Member')}</b><small>${m?H(look.name)+' member · <em class="t-'+st+'">'+(st==='bad'?'lapsed':'paid through '+H(monthYear(m.renewThrough)||'—'))+'</em>':'Member ID '+H(id)}</small></span>`
  +(m?`<button type="button" class="ds-btn ds-s ds-quiet ds-ico" data-open-member="${H(m.key)}" aria-label="Open member" title="Open member">${svg('open')}</button>`:'')
  +`<button type="button" class="ds-btn ds-s ds-quiet ds-ico" data-unlink aria-label="Change person" title="Change person">${svg('swap')}</button></span>`;
 phoneSwitch(m);
}
function openOfficer(id,clubNumber){
 const u=user(),o=id?(db.officerRecords||[]).find(x=>x.id===id):null;if(id&&!o)return;
 const clubs=(db.clubs||[]).filter(c=>u.role!=='area-director'||c.area===u.area).sort(byAreaName);
 const club=o?clubByNo(o.clubNumber):clubs.find(c=>same(c.number,clubNumber));
 if(o&&u.role==='area-director'&&(o.area||club?.area||'')!==u.area)return;
 if(!hdSheet.close())return;
 const form=$('officerForm'),tri=v=>v===true?'true':v===false?'false':'';
 $('officerRecordId').value=o?.id||'';
 $('officerNameEdit').value=o?.name||'';
 $('officerMemberIdEdit').value=o?.memberId||'';
 $('officerClubEdit').innerHTML='<option value="">Choose a club</option>'+clubs.map(c=>`<option value="${H(c.id)}">${H((c.area?c.area+' · ':'')+c.name)}</option>`).join('');
 $('officerClubEdit').value=club?.id||'';
 const role=o?canonicalExcoRole(o.role):'Club President';
 keep($('officerRoleEdit'),role);
 $('officerTli1Edit').value=tri(o?.tli1);$('officerTli2Edit').value=tri(o?.tli2);
 $('officerTermEdit').value=o?.term||'';$('officerContactEdit').value=o?.contact||'';
 form.querySelector('.hds-err').hidden=true;
 suggestOff();linkedNote();
 officer={o,role,clubs,memberId:o?.memberId||''};
 /* past roles: the same person's other Exco records (read only) */
 form.querySelector('.hds-past')?.remove();
 if(o){
  const me=normalized(o.memberId||''),nm=normalized(o.name||'');
  const past=(db.officerRecords||[]).filter(x=>x.id!==o.id&&(me?normalized(x.memberId||'')===me:normalized(x.name||'')===nm))
   .sort((a,b)=>String(b.term||'').localeCompare(String(a.term||'')));
  if(past.length){const sec=document.createElement('section');sec.className='hds-past';
   sec.innerHTML=`<h3 data-ic="cal">Past roles <small>read only</small></h3><ul class="hds-plist">${past.map(x=>`<li><span>${H([termYears(x.term)||'—',clubLook(clubByNo(x.clubNumber)).name].join(' · '))}</span><small>${H(typeof excoPositionLabel==='function'?excoPositionLabel(x.role):x.role||'')}</small></li>`).join('')}</ul>`;
   form.appendChild(sec);}
 }
 const look=club?clubLook(club):null,isPast=o&&officerIsPast(o);
 open({form,eyebrow:[look?.name||o?.clubName,(termYears(o?.term)?termYears(o.term)+' ':'')+(isPast?'Past Exco':'Exco')].filter(Boolean).join(' · '),title:o?(o.name||'Officer'):'Add an officer',
  sub:o?'':'For a seat the last officer list does not show yet.',saveLabel:o?'Save':'Add officer',delLabel:'Delete officer',focus:o?'':'#officerNameEdit',
  lead:o?inits(o.name):'',pills:o?pill(typeof excoPositionLabel==='function'?excoPositionLabel(o.role):(o.role||'Officer'),'role')+tliPill(o.tli1,1)+tliPill(o.tli2,2):'',
  extra:o&&!isPast?{label:'Move to past Exco',icon:'archive',tip:'Keeps the record under Past Exco',run:()=>{
   if(changed()&&!confirm('Move to past Exco without saving your other changes?'))return;
   o.past=true;try{updateOfficerCounts();}catch(_){}saveData();close(true);done();say('Moved to past Exco');}}:null,
  del:o?()=>{deleteOfficerRecord(o.id);if(!(db.officerRecords||[]).some(x=>x.id===o.id)){close(true);done();say('Officer removed');}}:null});
}
function officerError(id,text){
 const p=$('officerForm').querySelector('.hds-err');p.textContent=text;p.hidden=false;
 const el=$(id);el.setAttribute('aria-invalid','true');el.addEventListener('input',()=>el.removeAttribute('aria-invalid'),{once:true});el.focus();el.scrollIntoView({block:'center'});
}
$('officerForm').addEventListener('submit',e=>{
 e.preventDefault();if(!officer)return;
 const {o,role,clubs}=officer;
 const name=$('officerNameEdit').value.trim(),c=clubs.find(x=>x.id===$('officerClubEdit').value);
 if(!name)return officerError('officerNameEdit','Add the officer\'s name.');
 if(!c)return officerError('officerClubEdit','Choose the club.');
 const picked=$('officerRoleEdit').value,back=v=>v==='true'?true:v==='false'?false:null;
 const rec={name,role:o&&picked===role?o.role:picked,clubNumber:c.number,clubName:c.name,area:c.area,term:$('officerTermEdit').value.trim(),contact:$('officerContactEdit').value.trim(),tli1:back($('officerTli1Edit').value),tli2:back($('officerTli2Edit').value)};
 const memberId=$('officerMemberIdEdit').value;
 if(memberId!==officer.memberId)rec.memberId=memberId; /* only when someone was picked or unlinked */
 db.officerRecords=db.officerRecords||[];
 if(o){const moved=o.name!==rec.name||o.role!==rec.role||normalized(o.clubNumber)!==normalized(rec.clubNumber);Object.assign(o,rec);if(moved)o.key=officerKey(o);}
 else{
  const n={id:uid(),...rec};n.key=officerKey(n);
  if(db.officerRecords.some(x=>!x.past&&x.key&&x.key===n.key))return officerError('officerNameEdit',`${name} is already listed in this seat.`);
  db.officerRecords.push(n);
 }
 try{updateOfficerCounts();}catch(_){}
 close(true);saveData();try{render();}catch(_){}done();say(o?'Officer saved':`${name} added`);
});
/* typing a name offers matching members; picking one links the officer to that membership */
let found=[],at=-1;
function suggestOff(){const box=$('hdsSuggest');box.hidden=true;box.innerHTML='';found=[];at=-1;$('officerNameEdit').setAttribute('aria-expanded','false');}
function suggest(){
 const typed=$('officerNameEdit').value.trim(),q=normalized(typed),box=$('hdsSuggest');
 if(q.length<2)return suggestOff();
 const club=officer?.clubs.find(c=>c.id===$('officerClubEdit').value);
 const rank=m=>(m.active===false?2:0)+(club&&same(m.clubNumber,club.number)?0:1);
 const people=new Map();
 memberList().filter(m=>m.name&&memberNames(m).some(n=>normalized(n).includes(q))).sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name))
  .forEach(m=>{if(!people.has(personKey(m)))people.set(personKey(m),m);});
 found=[...people.values()].slice(0,6);at=-1;
 box.innerHTML=found.map((m,i)=>`<button type="button" role="option" id="hdsOpt${i}" data-i="${i}" aria-selected="false"><b>${H(m.name)}</b><small>${H(where(m))}</small></button>`).join('')+
  `<button type="button" role="option" data-new aria-selected="false"><small>Use “${H(typed)}” as a new name</small></button>`;
 box.hidden=false;$('officerNameEdit').setAttribute('aria-expanded','true');
}
function pick(m){
 $('officerNameEdit').value=m.name;
 $('officerMemberIdEdit').value=m.memberId||'';
 if(!$('officerClubEdit').value){const c=officer.clubs.find(c=>same(c.number,m.clubNumber));if(c)$('officerClubEdit').value=c.id;}
 suggestOff();linkedNote(m);fire($('officerNameEdit'));
}
$('officerNameEdit').addEventListener('input',()=>{if(!quiet)suggest();});
$('officerNameEdit').addEventListener('keydown',e=>{
 const box=$('hdsSuggest');if(box.hidden)return;
 const items=[...box.children];
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();at=(at+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;items.forEach((x,i)=>x.setAttribute('aria-selected',String(i===at)));items[at].scrollIntoView({block:'nearest'});}
 else if(e.key==='Enter'&&at>=0){e.preventDefault();items[at].click();}
 else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();suggestOff();}
});
$('officerNameEdit').addEventListener('blur',()=>setTimeout(()=>{if(!$('hdsSuggest').contains(document.activeElement))suggestOff();},150));
$('hdsSuggest').addEventListener('pointerdown',e=>e.preventDefault()); /* keep the caret in the name box */
$('hdsSuggest').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.i!=null)pick(found[+b.dataset.i]);else suggestOff();});
$('officerForm').querySelector('.hds-linked').addEventListener('click',e=>{
 const om=e.target.closest('[data-open-member]');
 if(om){if(close())window.hdDirOpenMember?.(om.dataset.openMember);return;}
 if(!e.target.closest('[data-unlink]'))return;$('officerMemberIdEdit').value='';linkedNote();fire($('officerMemberIdEdit'));$('officerNameEdit').focus();});
/* "use the member's phone": a switch when the linked member has a phone; on = the contact is that phone */
function phoneSwitch(m){
 const input=$('officerContactEdit'),f=input.closest('.hds-f');let sw=f.querySelector('.hds-usephone');
 const ph=phoneOf(m);
 if(!ph){if(sw)sw.remove();input.hidden=false;return;}
 if(!sw){sw=document.createElement('button');sw.type='button';sw.className='hds-usephone';sw.setAttribute('role','switch');f.prepend(sw);
  sw.addEventListener('click',()=>{const on=sw.getAttribute('aria-checked')!=='true';const p=sw.dataset.phone;input.value=on?p:(input.value===p?'':input.value);sw.setAttribute('aria-checked',String(on));input.hidden=on;fire(input);});}
 const on=!input.value.trim()||input.value.trim()===ph;
 if(on&&!input.value.trim())input.value=ph;
 sw.dataset.phone=ph;sw.setAttribute('aria-checked',String(on));input.hidden=on;
 sw.innerHTML=`<span>Use the member's phone <small>· ${H(ph)}</small></span><i aria-hidden="true"></i>`;
}

/* ---------- member: add ---------- */
let linked=null; /* the existing person the new membership was linked to */
function pathwayOptions(){
 const names=[...$('memberPathwayNames').options].map(o=>o.value);
 $('memberPathwayEdit').innerHTML='<option value="">None yet</option>'+names.map(n=>`<option>${H(n)}</option>`).join('');
}
function blankMember(clubId){
 refreshSelectOptions();resetMemberForm();pathwayOptions();
 const c=(db.clubs||[]).find(x=>x.id===clubId);if(c)$('memberClubEdit').value=c.id;
 $('memberStatusEdit').value='active';
 linked=null;$('hdsDup').hidden=true;
}
function openNewMember(clubId){
 if(!hdSheet.close())return;
 blankMember(clubId);
 open({form:$('memberForm'),eyebrow:'Members',title:'Add a member',saveLabel:'Add member',focus:'#memberNameEdit',clear:()=>blankMember(clubId)});
}
const words=s=>String(s||'').toLowerCase().replace(/^\s*(dtm|tm)\s+/,'').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/* someone who may be the same person: the same name or nickname, or the same first name and a matching last part */
function similar(typed){
 const q=normalized(typed),a=words(typed);if(q.length<3)return null;
 const club=(db.clubs||[]).find(c=>c.id===$('memberClubEdit').value);
 const hits=memberList().filter(m=>{
  if(!m.name)return false;
  if(memberNames(m).some(n=>normalized(n)===q))return true;
  const b=words(m.name);
  return a.length>1&&b.length>1&&a[0]===b[0]&&(b.at(-1).startsWith(a.at(-1))||a.at(-1).startsWith(b.at(-1)));
 });
 const rank=m=>(club&&same(m.clubNumber,club.number)?0:4)+(m.active===false?2:0)+(m.memberId?0:1); /* this club first, then a current record with a member ID */
 return hits.sort((x,y)=>rank(x)-rank(y))[0]||null;
}
function duplicate(){
 const box=$('hdsDup');if(linked)return;
 const m=similar($('memberNameEdit').value);
 box.hidden=!m;if(!m){box.innerHTML='';return;}
 box.dataset.key=m.key;
 box.innerHTML=`<span>A “${H(m.name)}” already exists at ${H(clubByNo(m.clubNumber)?.name||m.clubName||'another club')}. Same person?</span><button type="button" class="ds-btn ds-s" data-link>Link to that member</button>`;
}
/* one person is recognised by their member ID, or by the identical name when there is none, so linking copies
   the identity onto the new membership. In the same club there is nothing to add: the member is opened instead. */
function link(m){
 const club=(db.clubs||[]).find(c=>c.id===$('memberClubEdit').value);
 if(club&&same(club.number,m.clubNumber)){const key=m.key;if(close())openMember(key);return;}
 linked=m;
 $('memberNameEdit').value=m.name;
 $('memberIdEdit').value=m.memberId||'';
 if(!$('memberChineseNameEdit').value)$('memberChineseNameEdit').value=memberChineseName(m);
 const names=[...memberNicknames(m),...parseMemberNicknames($('memberNicknameEdit').value)];
 $('memberNicknameEdit').value=parseMemberNicknames(names.join(', ')).join(', ');
 if(!$('memberDesignationEdit').value)$('memberDesignationEdit').value=memberDesignation(m)==='DTM'?'DTM':'';
 const paths=memberPathways(m),main=paths.find(p=>p.primary&&p.status!=='completed')?.pathway||m.pathway||'';
 if(!$('memberPathwayEdit').value&&main)keep($('memberPathwayEdit'),canonicalPathwayName(main));
 const box=$('hdsDup');box.hidden=false;
 box.innerHTML=`<span>${svg('check')}Same person as ${H(m.name)} at ${H(clubByNo(m.clubNumber)?.name||m.clubName||'the other club')}: saved with the same ${m.memberId?'member ID':'name'}.</span>`;
 enhance($('memberForm'));fire($('memberNameEdit'));
}
$('memberNameEdit').addEventListener('input',()=>{if(!quiet){linked=null;duplicate();}});
$('memberClubEdit').addEventListener('change',()=>{if(!linked)duplicate();});
$('hdsDup').addEventListener('click',e=>{if(!e.target.closest('[data-link]'))return;const m=memberList().find(x=>x.key===$('hdsDup').dataset.key);if(m)link(m);});
/* the app's own handler saves and then empties the form; an emptied name means it saved */
$('memberForm').addEventListener('submit',()=>{if(cur?.form===$('memberForm')&&!$('memberNameEdit').value){close(true);done();say('Member added');}});

/* ---------- member: edit ---------- */
function openMember(key){
 const m=memberList().find(x=>x.key===key);if(!m)return;
 const club=clubByNo(m.clubNumber),u=user();
 if(u.role==='area-director'&&(club?.area||m.area||'')!==u.area)return;
 if(!hdSheet.close())return;
 const designation=memberDesignation(m),paths=memberPathways(m).filter(x=>x.status!=='completed');
 const form=document.createElement('form');form.id='hdMemberEdit';form.autocomplete='off';
 const field=(name,label,value,extra='',cls='')=>`<div class="hds-f ${cls}"><label for="hdm-${name}">${label}</label><input id="hdm-${name}" name="${name}" value="${H(value)}"${extra}></div>`;
 const hidden=(name,value)=>`<input type="hidden" name="${name}" value="${H(value)}">`;
 const tip=text=>`<button type="button" class="hds-i ds-ico" aria-label="${H(text)}">i</button>`;
 /* every membership of this person, this club's first; edits save to this club's record */
 const mine=personKey(m),all=memberList().filter(x=>personKey(x)===mine);
 const rows=[m,...all.filter(x=>x!==m).sort((x,y)=>(x.active===false)-(y.active===false)||String(y.renewThrough||'').localeCompare(String(x.renewThrough||'')))];
 const clubRow=x=>{const c=clubByNo(x.clubNumber),look=clubLook(c||{name:x.clubName}),st=renew(x),area=c?.area||x.area||'';
  return `<div class="hds-club${x===m?' this':''}"${look.colour?` style="--edge:${look.colour}"`:''}><span class="hds-ab">${H(area||'—')}</span><span class="hds-mc-t"><b>${H(look.name)}</b><small>${[x.clubJoinDate?'Joined '+H(nice(String(x.clubJoinDate).slice(0,10))):'',x.memberId?'ID '+H(x.memberId):'',x===m&&rows.length>1?'this record':''].filter(Boolean).join(' · ')}</small></span>${pill(st==='bad'?(x.active===false?'Lapsed':'Overdue'):monthYear(x.renewThrough)||'Paid',st,st==='good'?'Paid through '+(monthYear(x.renewThrough)||''):st==='soon'?'Renewal due now':'Not renewed')}</div>`;};
 const allPaths=memberPathways(m).slice().sort((x,y)=>(y.primary?1:0)-(x.primary?1:0)||(x.status==='completed')-(y.status==='completed'));
 const pathRow=x=>{const logo=typeof pathwayBadgeURI==='function'?pathwayBadgeURI(x.pathway):'',since=monthYear(x.startedAt),done=monthYear(x.completedAt);
  return `<div class="hds-path${x.status==='completed'?' done':''}">${logo?`<img src="${logo}" alt="" class="hds-plogo">`:`<span class="hds-plogo none">${svg('path')}</span>`}<span class="hds-mc-t"><b>${H(x.pathway)}</b><small>${[x.status==='completed'?'Completed'+(done?' '+H(done):''):'In progress'+(since?' since '+H(since):''),x.primary?'main path, used by the Agenda':''].filter(Boolean).join(' · ')}</small></span>${x.primary?`<span class="hds-main" title="Main path · used by the Agenda">${svg('star')}</span>`:''}</div>`;};
 const wa=phoneOf(m).replace(/[^\d]/g,'').replace(/^0/,'62');
 form.innerHTML=`<p class="hds-err" role="alert" hidden></p>
 <section><h3 data-ic="club">${rows.length>1?'Clubs':'Club'} <small>${svg('lock')} from the Toastmasters roster</small></h3>
  <div class="hds-clubs">${rows.map(clubRow).join('')}</div>
  <p class="hds-hint">Club, member ID, dates and paid-through change only with a new roster import.${m.lastSeen?' Last seen '+H(nice(String(m.lastSeen).slice(0,10)))+'.':''}</p>
  ${hidden('clubId',club?.id||'')}${hidden('status',m.active===false?'inactive':'active')}${hidden('memberId',m.memberId||'')}${hidden('renewThrough',m.renewThrough||'')}${hidden('clubJoinDate',String(m.clubJoinDate||'').slice(0,10))}
 </section>
 <section><h3 data-ic="people">Name</h3>
  ${field('name','Registered name',m.name,' required')}
  <div class="hds-g2">${field('chineseName','Chinese name / 中文名',memberChineseName(m),' placeholder="e.g. 王小明"')}
  <div class="hds-f"><label for="hdm-designation">Credential</label><select id="hdm-designation" name="designation" data-seg><option value="">TM</option><option value="DTM"${designation==='DTM'?' selected':''}>DTM</option></select></div></div>
  <div class="hds-f full"><label for="hdm-aliases">Nicknames</label>${tip('Names people use in WhatsApp rosters and agendas; they are matched to this member')}<input id="hdm-aliases" name="aliases" data-chips value="${H(memberNicknames(m).join(', '))}"></div>
 </section>
 <section><h3 data-ic="path">Pathways <span class="hds-h-acts"><button type="button" class="ds-btn ds-s ds-quiet ds-ico" data-profile="paths" aria-label="Add or change pathways" title="Add or change pathways">+</button></span></h3>
  <div class="hds-pathlist">${allPaths.length?allPaths.map(pathRow).join(''):'<p class="hds-empty">No Pathway recorded yet</p>'}</div>
 </section>
 <section><h3 data-ic="phone">Contact <small>only leaders see this</small></h3><div class="hds-g2">
  <div class="hds-f"><label for="hdm-phone">Phone</label>${wa.length>7?`<a class="hds-wa ds-ico" href="https://wa.me/${wa}" target="_blank" rel="noopener" aria-label="Open in WhatsApp" title="Open in WhatsApp">${svg('wa')}</a>`:''}<input id="hdm-phone" name="phone" type="tel" value="${H(m.phone||'')}"></div>
  ${field('email','Email',m.email||'',' type="email"')}${field('address','Address',m.address||'',' placeholder="Optional"','full')}
  <div class="hds-f full"><label for="hdm-notes">Notes</label><textarea id="hdm-notes" name="notes" rows="3">${H(m.notes||'')}</textarea></div>
 </div></section>`;
 form.addEventListener('submit',e=>{
  e.preventDefault();
  const err=form.querySelector('.hds-err'),problem=!form.elements.name.value.trim()?'Add the member\'s name.':!club?'This member\'s club is not in the club list, so the record cannot be saved here.':'';
  if(problem){err.textContent=problem;err.hidden=false;err.scrollIntoView({block:'center'});return;}
  close(true);saveInlineMemberEdit(m.key,form);done();
 });
 form.addEventListener('click',e=>{
  const b=e.target.closest('[data-profile]');if(!b||!close())return;
  window.memberInlineOpenProfileV529?window.memberInlineOpenProfileV529(encodeURIComponent(m.key),b.dataset.profile==='paths'):showMemberDetail(m.key);
 });
 open({form,eyebrow:m.memberId?'Member '+m.memberId:(club?.name||m.clubName||'Member'),title:m.name||'Member',
  lead:inits(m.name),pills:(()=>{const st=renew(m);return pill(st==='bad'?(m.active===false?'Lapsed':'Not renewed'):(st==='soon'?'Due now · ':'Paid through ')+(monthYear(m.renewThrough)||''),st);})()+pill(designation==='DTM'?'DTM':'TM','plain')+(rows.length>1?pill(rows.length+' clubs','plain'):''),
  sub:'',saveLabel:'Save',delLabel:'Delete member',
  del:()=>{deleteMemberRecord(m.key);if(!memberList().some(x=>x.key===m.key)){close(true);try{renderMemberDirectory();}catch(_){}done();say('Member deleted');}}});
}

/* ---------- prospect ---------- */
let prospect=null;
function openProspect(id,areaCode){
 const p=id?(db.prospects||[]).find(x=>x.id===id):null;if((id&&!p)||!hdSheet.close())return;
 const form=$('prospectForm');
 refreshSelectOptions();form.reset();
 form.querySelectorAll('option[data-kept]').forEach(o=>o.remove());
 $('prospectArea').value=areaCode||'';
 if(p){
  $('prospectName').value=p.name||'';keep($('prospectArea'),p.area||'');if(!p.area)$('prospectArea').value='';
  keep($('prospectStage'),p.stage||'Planning');keep($('prospectMode'),p.mode||'TBD');
  $('prospectCity').value=p.city||'';$('prospectIsland').value=p.island||'';$('prospectMembers').value=p.members??0;
  $('prospectDate').value=p.date||'';$('prospectLead').value=p.lead||'';$('prospectNotes').value=p.notes||'';
 }
 prospect=p;
 open({form,eyebrow:'Prospects · new clubs',title:p?p.name:'Add a potential new club',sub:p?.area?'Area '+p.area:'',saveLabel:p?'Save':'Add prospect',delLabel:'Delete prospect',focus:p?'':'#prospectName',
  del:p?()=>{deleteProspect(p.id);if(!(db.prospects||[]).some(x=>x.id===p.id)){close(true);done();say('Prospect deleted');}}:null});
}
/* editing changes the record in place; adding stays the app's own handler */
$('prospectForm').addEventListener('submit',e=>{
 if(!prospect)return;
 e.preventDefault();e.stopImmediatePropagation();
 Object.assign(prospect,{name:$('prospectName').value,area:$('prospectArea').value,stage:$('prospectStage').value,city:$('prospectCity').value,island:$('prospectIsland').value,mode:$('prospectMode').value,members:Number($('prospectMembers').value)||0,date:$('prospectDate').value,lead:$('prospectLead').value,notes:$('prospectNotes').value});
 prospect=null;close(true);saveData();done();say('Prospect saved');
},true);
$('prospectForm').addEventListener('submit',()=>{if(cur?.form===$('prospectForm')){close(true);done();say('Prospect added');}});

window.editClub=openClub;
window.hdNewClub=()=>openClub(null);
window.editOfficerRecord=id=>openOfficer(id);
window.v663NewOfficer=no=>openOfficer(null,no||null);
window.editMemberRecord=openMember;
window.hdNewMember=openNewMember;
window.hdEditProspect=openProspect;
})();
