// v769. Internal open() callers and hdSheet.open() share this path.
function prepare769(o){
 const f=o.form,has=s=>f.querySelector(s);
 const types={clubForm:'club',officerForm:'officer',memberForm:'member',hdMemberEdit:'member',
  prospectForm:'prospect',reportForm:'visit',stDivForm:'division',hdgPhotoDlg:'photo',podium760:'results'};
 let k=types[f.id];
 if(f.id==='tkForm')k=has('#manualTaskTitle')?'task':has('#tkWho')?'assign':has('#tkWhen')?'remind':
  has('#tkReason')?'dismiss':has('#tkName')?'project':has('#tkTitle')?'meeting':has('#tkOwner')?'action':'update';
 if(f.id==='v663Editor')k=has('[data-panel="attendance"]')?'tli':'contest';
 if(!k)return o;
 dlg.dataset.sheet=k;
 const add=!o.del&&(f.id==='v663Editor'?!f.__pickValue:/^(Add |New )/.test(o.title));
 const labels={
  club:['Directory · Club','club'],officer:['Directory · Officer','officer'],member:['Directory · Member','member'],
  prospect:['Directory · Potential new club','prospect'],division:['Settings · Database','division'],
  photo:['Settings · Team','photo'],visit:['Area Directors · Visit report','report'],
  task:['Tasks · Task','task'],assign:['Tasks · Assign','assignment','Assign'],remind:['Tasks · Reminder','reminder','Set reminder'],
  dismiss:['Tasks · Dismiss','task','Dismiss'],project:['Projects · Project','project'],meeting:['Projects · Meeting','meeting'],
  action:['Projects · Action item','action item'],update:['Projects · Update','update'],
  tli:['TLI training · Session','session'],contest:['Contests · Contest','contest'],results:[o.eyebrow,'results']
 };
 const [eyebrow,noun,action]=labels[k];
 let title=o.title,sub=o.sub;
 if(add&&title.startsWith('New '))title='Add '+(/^[aeiou]/i.test(noun)?'an ':'a ')+noun;
 if(!add&&['project','meeting','action'].includes(k))title=has('#tkName,#tkTitle,#tkText')?.value||title;
 if(!add&&k==='visit')title=sub?.split(' · ')[0]||title;
 if(!add&&['club','officer','member'].includes(k))sub=[o.eyebrow,sub].filter(Boolean).join(' · ');
 if(k==='club'&&!add){
  const c=db.clubs.find(c=>c.id===has('#clubId')?.value);
  const p=c&&publicClubProfile(c);
  const normal=sub;
  const online=[o.eyebrow,'Online',p?.meetingLink||p?.onlineLinkText].filter(Boolean).join(' · ');
  const mode=has('#clubMode');
  mode.onchange=()=>{dlg.querySelector('.hds-sub').textContent=/^online/i.test(mode.value)?online:normal;};
  if(/^online/i.test(mode.value))sub=online;
 }
 if(k==='contest'&&has('[data-name="mode"] [aria-checked=true]')?.dataset.v==='Online')
  sub=['Online',has('#v715Link')?.value].filter(Boolean).join(' · ');
 const out={...o,eyebrow,title,sub,saveLabel:action||((add?'Add ':'Save ')+noun)};
 if(k==='action'||k==='remind'){
  if(o.del)out.del=()=>{if(confirm((o.delLabel||'Delete')+'?'))o.del();};
 }
 if(add&&!o.clear){
  // Restore the initial draft, including preselected context, without resetting the record.
  const values=[...f.querySelectorAll('input,select,textarea')].map(el=>[el,el.value,el.checked]);
  out.clear=()=>{
   if(f.id==='v663Editor'){
    const reopen=f.__onPick;close(true);reopen('');return;
   }
   for(const [el,value,checked] of values){
    el.value=value;if(el.type==='checkbox')el.checked=checked;
   }
   f.dispatchEvent(new Event('input',{bubbles:true}));
  };
 }
 return out;
}

function mark769(sel){
 const el=sel.parentElement;
 el.classList.add('marked769');
 const paint=()=>{
  const value=sel.selectedOptions[0]?.textContent||'';
  const tone=/^(active|done|completed|chartered|paid|renewed)$/i.test(value)?'good':
    /at risk|closing|cancel|overdue|suspend|lost|issue|inactive|lapsed/i.test(value)?'bad':
    /watch|postpone|plan|draft|behind|pending|not started/i.test(value)?'warn':'accent';
  el.style.setProperty('--mark','var(--ds-'+tone+')');
 };
 if(!sel.dataset.dot769){
  sel.dataset.dot769='1';
  sel.addEventListener('change',paint);
 }
 paint();
}
function choices769(form){
 for(const s of form.querySelectorAll('select')){
  if(s.hidden||s.matches('[data-switch],.v663-pick,.status769,[multiple]'))continue;
  const area=s.matches('#clubArea,#prospectArea');
  const n=s.options.length;
  if(area||(n>=2&&n<=4&&!s.matches('[data-steps]'))){
   if(!s.hasAttribute('data-seg'))s.dataset.seg='';
   if(area)s.dataset.seg='values';
  }else{
   s.removeAttribute('data-seg');
   if(s.classList.contains('hds-native')){s.classList.remove('hds-native');s.removeAttribute('tabindex');}
   if(n>=5||s.matches('#officerRoleEdit,#clubStatus,#prospectStage'))mark769(s);
  }
 }
}
function layout769(o){
 const k=dlg.dataset.sheet,f=o.form;
 if(!k)return;
 for(const b of dlg.querySelectorAll('[data-hds]'))b.title=b.getAttribute('aria-label')||b.textContent.trim();
 if(k==='club'){
  const tabs=document.createElement('nav');
  tabs.className='tabs769';tabs.setAttribute('aria-label','Club details');
  tabs.innerHTML='<button type="button">Club</button><button type="button">Progress</button>';
  dlg.querySelector('.hds-head').after(tabs);
  const sections=[...f.querySelectorAll(':scope>section')];
  function select(i){
   const selected=Number(i);
   [...tabs.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===selected)));
   sections.forEach(s=>s.hidden=!!s.querySelector('#clubName,#clubNotes')===!!selected);
   dlg.querySelector('.hds-body').scrollTop=0;
  }
  tabs.firstChild.onclick=()=>select(0);tabs.lastChild.onclick=()=>select(1);
  if(!f.dataset.tabs769){
   f.dataset.tabs769='1';
   f.addEventListener('invalid',e=>{
    if(e.target.closest('section')?.hidden)dlg.querySelector('.tabs769 button[aria-pressed=false]')?.click();
   },true);
  }
  select(0);
 }
 // Programme controllers read their own buttons. Mirror them in menus without changing their snapshots.
 if(f.id==='v663Editor'){
  for(const row of f.querySelectorAll('.v663-seg')){
   const buttons=[...row.querySelectorAll('button')];
   if(buttons.length<5)continue;
   const menu=document.createElement('select');
   menu.className='status769 v663-nosnap';menu.setAttribute('aria-label',row.getAttribute('aria-label')||row.dataset.name);
   for(const b of buttons)menu.add(new Option(b.textContent,b.dataset.v,false,b.getAttribute('aria-checked')==='true'));
   row.hidden=true;row.after(menu);mark769(menu);
   menu.onchange=()=>buttons[menu.selectedIndex]?.click();
  }
 }
 if(k==='prospect'){
  const mode=f.querySelector('#prospectMode');
  const place=()=>f.querySelectorAll('#prospectCity,#prospectIsland').forEach(el=>el.closest('.hds-f').hidden=mode.value==='Online');
  mode.onchange=place;place();
 }
 if(k==='results'){
  const h=f.querySelector('h3');if(h&&!h.querySelector('svg'))h.insertAdjacentHTML('afterbegin',svg('star'));
 }
}
