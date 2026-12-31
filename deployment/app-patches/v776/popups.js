/* v776: Guided import, Erase all data and the TI email viewer in the v769 sheet frame.
   Every engine function and element ID is kept; this file only paints. */
(()=>{
const ICON={
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 check:'<path d="m5 12 4 4 10-10"/>',
 clear:'<path d="M9 20h11M5.5 16.5 3.6 14.6a1.5 1.5 0 0 1 0-2.1l8.9-8.9a1.5 1.5 0 0 1 2.1 0l5.8 5.8a1.5 1.5 0 0 1 0 2.1L12 20H9zM8 9l7 7"/>',
 trash:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
 pin:'<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 upload:'<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
 down:'<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
 report:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
 blank:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/>',
 sheet:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9h16M4 14h16M10 4v16"/>',
 people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5.5a3 3 0 0 1 0 6M18 14.5c2 .7 3 2.3 3 5.5"/>',
 role:'<rect x="4" y="5" width="16" height="15" rx="2"/><circle cx="12" cy="11" r="2.5"/><path d="M8 17c.8-1.7 2.2-2.5 4-2.5s3.2.8 4 2.5M10 3h4"/>',
 chart:'<path d="M5 20V10M12 20V4M19 20v-7"/>',
 paste:'<rect x="6" y="5" width="12" height="16" rx="2"/><path d="M9 5V3h6v2M9 11h6M9 15h4"/>',
 image:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-9 8"/>',
 archive:'<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11h14V8M10 12h4"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 swap:'<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
 warn:'<path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17v.5"/>',
 copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
 club:'<path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 10h4a1 1 0 0 1 1 1v10M3 21h18M8 8h3M8 12h3M8 16h3"/>',
 cal:'<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
 star:'<path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7L8.2 13.3l-4-3.7L9.6 9z"/>',
 grow:'<path d="M4 18 10 12l4 4 6-8M15 8h5v5"/>',
 id:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.6-1.4 1.6-2 3-2s2.4.6 3 2M14 10h4M14 14h3"/>'
};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]||''}</svg>`;
const H=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const el=id=>document.getElementById(id);
const icons=root=>root?.querySelectorAll('[data-ic]').forEach(x=>{if(!x.querySelector(':scope>svg'))x.insertAdjacentHTML('afterbegin',svg(x.dataset.ic));});
// db is a top-level let in the app, so it is not on window.
const D=()=>{try{return db||{};}catch(_){return {};}};
const num=v=>{const m=/\d+/.exec(String(v??''));return m?+m[0]:0;};

/* ---------- Guided import ---------- */
const STEPS=[
 ['Scope','Which Division is this?','The District and Division this copy of the app holds.'],
 ['Official data','Official Toastmasters files','The Membership List and Club Officer List update clubs, members and officers.'],
 ['Data pack','Everything TI doesn\u2019t know','Leaders, aliases, schedules, TLI and contest dates, from one workbook.'],
 ['Leadership','Area Directors','One Area Director for each Area.'],
 ['Coverage','What the dashboard will know','Gaps don\u2019t block setup. They show where to import next.'],
 ['Ready','All set','']
];
const step=()=>typeof onboardingStep==='number'?onboardingStep:1;
function gaps(){
 const d=D(),out={};
 out[1]=!d.settings?.district||!d.settings?.divisionCode;
 out[2]=!(d.memberRecords||[]).length||!(d.officerRecords||[]).length;
 out[4]=!(d.areas||[]).length||(d.areas||[]).some(a=>!String(a.director||'').trim());
 try{out[5]=onboardingCoverageData().some(x=>!x.good);}catch(_){out[5]=false;}
 return out;
}
function goTo(n){
 let guard=12;
 while(step()<n&&guard--)onboardingNext();
 while(step()>n&&guard--)onboardingBack();
}
const sessionRead=id=>el(id)?.classList.contains('good');
function paint(){
 const o=el('onboardingOverlay');if(!o)return;
 const s=step(),g=gaps(),div=String(el('onboardDivision')?.value||D().settings?.divisionCode||'').trim().toUpperCase();
 const [name,title,sub]=STEPS[s-1]||STEPS[0];
 el('ob776Eye').textContent=`Guided import · Step ${s} of ${STEPS.length}`;
 el('onboardingTitle').textContent=s===6?(div?`All set for Division ${div}`:'All set'):title;
 el('ob776Sub').textContent=sub;el('ob776Sub').hidden=!sub;
 el('ob776StepName').textContent=name;
 el('ob776Rail').innerHTML=STEPS.map(([label],i)=>{const n=i+1,st=n===s?'cur':n<s?(g[n]?'warn':'done'):'';
  return `<button type="button" class="st776 ${st}" data-step="${n}" ${n===s?'aria-current="step"':''} title="${H(label)}${st==='warn'?' · has gaps':''}"><i></i><span>${H(label)}</span></button>`;}).join('');
 const ready=el('ob776Ready');if(ready)ready.textContent=div?`All set for Division ${div}`:'All set';
 // footer
 const back=el('onboardBack'),next=el('onboardNext'),skip=el('ob776Skip'),jump=el('ob776Jump'),act=el('ob776Do'),reset=el('ob776Reset');
 reset.hidden=s!==1;back.hidden=s===1;
 let need='';
 if(s===2){
  const d=D();
  if(!(d.memberRecords||[]).length&&!sessionRead('onboardMembershipStatus'))need='members';
  else if(!(d.officerRecords||[]).length&&!sessionRead('onboardOfficerStatus'))need='officers';
 }
 act.hidden=!need;skip.hidden=!need;next.hidden=!!need;
 if(need){act.dataset.need=need;act.innerHTML=`${svg('upload')}<span>${need==='members'?'Import members':'Import officers'}</span>`;}
 const missing=[1,2,4].find(n=>g[n]);
 jump.hidden=!(s===5&&missing);jump.dataset.to=missing||'';
 next.innerHTML=s===STEPS.length?`${svg('check')}<span>Open the dashboard</span>`:'<span>Continue</span>';
 // Leadership rows: area colour on the badge, a plain prompt when nobody is appointed
 o.querySelectorAll('.onboarding-director-row').forEach(row=>{
  const code=String(row.querySelector('.onboard-area-code')?.value||'').trim().toUpperCase(),k=/^[A-Z](\d)$/.exec(code);
  row.style.setProperty('--area',k&&+k[1]<=4?`var(--ds-area-${k[1]})`:'var(--ds-text-2)');
  const who=row.querySelector('.onboard-area-director');if(who)who.placeholder='Appoint an Area Director';
  const where=row.querySelector('.onboard-area-region');if(where)where.placeholder='City or island';
 });
}
const COVER={'Areas & clubs':'club','Membership roster':'people','Club officers':'role','Club profiles':'pin','Leadership teams':'id','TLI schedule':'cal','Contests':'star','Community calendar':'cal','Growth pipeline':'grow','Member profiles':'people'};
function paintCoverage(){
 const host=el('onboardCoverageGrid');if(!host)return;let items=[];
 try{items=onboardingCoverageData();}catch(_){return;}
 host.innerHTML=items.map(x=>{const tone=x.good?(num(x.value)?'g':'n'):'w';
  return `<div class="cv776 ${tone}"><span class="t">${svg(COVER[x.label]||'chart')}${H(x.label)}</span><b>${H(x.value)}</b><small>${H(x.detail)}</small></div>`;}).join('');
 const gapsList=items.filter(x=>!x.good).map(x=>x.label),w=el('onboardCoverageWarnings');
 if(w)w.textContent=gapsList.length?`${gapsList.length} ${gapsList.length===1?'gap':'gaps'}: ${gapsList.join(', ')}. The app still runs; these parts may look incomplete until they are imported.`:'Coverage looks good: every main part of the dashboard has records behind it.';
}
async function route(files){
 const list=[...files].sort((a,b)=>/member/i.test(b.name)-/member/i.test(a.name));
 for(const f of list){
  try{
   if(/\.csv$/i.test(f.name)||/csv/.test(f.type)){
    const kind=tiExportType(parseCSV(await readFileText(f)));
    if(kind==='members'||kind==='officers')await handleOnboardingTiExport(f,kind);
    else{const s=el('onboardImportStatus');if(s){s.className='onboarding-status warn';s.textContent=`${f.name} is not a Membership List or a Club Officer List.`;}}
   }else if(/\.(xlsx|xls|json)$/i.test(f.name)){await stageOnboardingDataPack(f);goTo(3);}
   else if(/^image\//.test(f.type)){const inp=el('onboardScreenshotFile'),t=new DataTransfer();t.items.add(f);inp.files=t.files;inp.dispatchEvent(new Event('change'));}
  }catch(err){const s=el('onboardImportStatus');if(s){s.className='onboarding-status warn';s.textContent=`${f.name}: ${err?.message||err}`;}}
 }
 paint();
}

if(typeof renderOnboardingStep==='function'){
 const base=renderOnboardingStep;
 renderOnboardingStep=function(){const r=base.apply(this,arguments);paint();return r;};
}
if(typeof renderOnboardingCoverage==='function'){
 const base=renderOnboardingCoverage;
 renderOnboardingCoverage=function(){const r=base.apply(this,arguments);paintCoverage();return r;};
}
if(typeof handleOnboardingTiExport==='function'){
 const base=handleOnboardingTiExport;
 handleOnboardingTiExport=async function(){const r=await base.apply(this,arguments);paint();return r;};
}

function bindOnboarding(){
 const o=el('onboardingOverlay');if(!o||o.dataset.v776)return;o.dataset.v776='1';icons(o);
 o.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.step){goTo(+b.dataset.step);return;}
  if(b.id==='ob776Drop'){el('ob776DropFile').click();return;}
  if(b.id==='ob776Skip'){onboardingNext();return;}
  if(b.id==='ob776Jump'){goTo(+b.dataset.to||2);return;}
  if(b.id==='ob776Do'){el(b.dataset.need==='members'?'onboardMembershipCsv':'onboardOfficerCsv').click();return;}
  if(b.id==='ob776Reset'){el('onboardDistrict').value=D().settings?.district||'';el('onboardDivision').value=D().settings?.divisionCode||'';paint();return;}
  if(b.dataset.ob==='add'){addOnboardingAreaRow();paint();o.querySelector('.onboarding-director-row:last-child .onboard-area-code')?.focus();}
 });
 o.addEventListener('input',e=>{if(e.target.matches('.onboard-area-code,#onboardDivision'))paint();});
 const drop=el('ob776Drop');
 ['dragenter','dragover'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add('over');}));
 ['dragleave','drop'].forEach(t=>drop.addEventListener(t,()=>drop.classList.remove('over')));
 drop.addEventListener('drop',e=>{e.preventDefault();if(e.dataTransfer?.files?.length)route(e.dataTransfer.files);});
 el('ob776DropFile').addEventListener('change',e=>{const f=e.target.files;if(f?.length)route(f).finally(()=>{e.target.value='';});});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&o.classList.contains('show')&&!document.querySelector('#resetConfirmOverlay.show'))dismissOnboarding();});
 paint();
}

/* ---------- Erase all data ---------- */
if(typeof openResetConfirmation==='function'){
 const base=openResetConfirmation;
 openResetConfirmation=function(){
  const d=D(),c=[['Areas',(d.areas||[]).length],['Clubs',(d.clubs||[]).length],['Members',(d.memberRecords||[]).length],['Officers',(d.officerRecords||[]).length],
   ['Visit reports',(d.reports||[]).length],['TLI sessions',(d.tlis||[]).length],['Contests',(d.contests||[]).length],['Prospects',(d.prospects||[]).length]];
  const host=el('er776Counts');if(host)host.innerHTML=c.map(([k,v])=>`<span class="chip776"><b>${v}</b> ${H(k.toLowerCase())}</span>`).join('');
  return base.apply(this,arguments);
 };
}
function bindErase(){
 const o=el('resetConfirmOverlay');if(!o||o.dataset.v776)return;o.dataset.v776='1';icons(o);
 o.addEventListener('click',e=>{if(e.target===o)closeResetConfirmation();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&o.classList.contains('show'))closeResetConfirmation();});
}

/* ---------- The original TI email ---------- */
let emailId='';
if(typeof viewReportSource==='function'){
 const base=viewReportSource;
 viewReportSource=function(id){
  const r=base.apply(this,arguments),rep=(D().reports||[]).find(x=>x.id===id);
  if(rep&&el('reportSourceModal')?.classList.contains('open')){
   emailId=id;
   el('reportSourceTitle').textContent=rep.clubName||'Visit report';
   const day=/^\d{4}-\d\d-\d\d$/.test(rep.date||'')?new Date(rep.date+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):rep.date;
   el('rs776Sub').textContent=[day,rep.sourceFilename,'plain text, nothing in it runs'].filter(Boolean).join(' · ');
   el('rs776Down').hidden=!rep.rawEml;el('rs776Copy').hidden=!rep.rawEml;
  }
  return r;
 };
}
function bindEmail(){
 const o=el('reportSourceModal');if(!o||o.dataset.v776)return;o.dataset.v776='1';icons(o);
 el('rs776Down').addEventListener('click',()=>{if(emailId)downloadOriginalVisitEmail(emailId);});
 el('rs776Copy').addEventListener('click',async e=>{
  const b=e.currentTarget;
  try{await navigator.clipboard.writeText(el('reportSourceText').textContent||'');b.innerHTML=svg('check');b.title='Copied';}
  catch(_){b.title='Copy did not work here';}
  setTimeout(()=>{b.innerHTML=svg('copy');b.title='Copy the text';},1600);
 });
}

const init=()=>{bindOnboarding();bindErase();bindEmail();};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.hdg776={paint,goTo,route};
})();
