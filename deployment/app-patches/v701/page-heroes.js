/* v701 (owner request 9 December 2026): the summary bars on Area, TLI Update and Contest Update get an icon chip, a
   real title, a shorter sentence and live chips, with the block centred beside the existing tiles / button. The bars'
   own markup stays: the title and sentence are set on the existing h2 / p, and the chips are read from existing data.
   A chip is left out when its data is not there. */
(function(){
'use strict';
if(window.__hdgV701)return;window.__hdgV701=true;
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const ICON={
 pin:'<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
 cap:'<path d="M2.5 9.5L12 5l9.5 4.5L12 14z"/><path d="M6.5 11.5v4c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4M21.5 9.5V15"/>',
 trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3.5 3.5 0 0 0 3.6 4M16 6h3.5a3.5 3.5 0 0 1-3.6 4M12 13v4M8.5 20h7M10 17h4"/>',
 user:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.9 3.1-7 7-7s7 3.1 7 7"/>',
 gavel:'<path d="M13 4l7 7M10 7l7 7M11.5 5.5l-4 4 7 7 4-4M8 12L3 17l2 2 5-5"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const parse=v=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(String(v||''));return m?new Date(+m[1],+m[2]-1,+m[3]):null;};
const today=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate());};
const dm=d=>d.getDate()+' '+MON[d.getMonth()];
const inDays=d=>Math.round((d-today())/86400000);
const dayLabel=n=>n<=0?'Today':n===1?'Tomorrow':'In '+n+' days';

const HEROES=[
 {tab:'area-overview',hero:'.area-overview-hero',left:':scope>div:first-child',icon:'pin',tone:'cyan',title:'Division G at a glance',text:'Visits, Club Success Plans, renewals and Area results.',chips:()=>{
   const out=[],areas=(db.areas||[]).length,clubs=db.clubs||[];
   if(areas)out.push(areas+(areas===1?' Area':' Areas'));
   if(clubs.length&&typeof clubVisitCompleted==='function')out.push('R1 visits '+clubs.filter(c=>clubVisitCompleted(c,1)).length+'/'+clubs.length+' done');
   if(clubs.length&&typeof clubCspRecognitionStatus==='function')out.push('CSP '+clubs.filter(c=>clubCspRecognitionStatus(c).state==='credited').length+'/'+clubs.length);
   return out;}},
 {tab:'tli',hero:'.tli-center-hero',left:':scope>div:first-child',icon:'cap',tone:'violet',title:'Officer training',text:'Every officer training session, in one place.',chips:()=>{
   const out=[];
   const up=(db.tlis||[]).filter(t=>!['Completed','Cancelled'].includes(t.status)).map(t=>[parse(t.date),t]).filter(([d])=>d&&inDays(d)>=0).sort((a,b)=>a[0]-b[0])[0];
   out.push(up?'Next: '+dm(up[0])+(up[1].city?' · '+up[1].city:''):'No session planned');
   const card=[...document.querySelectorAll('#tliKpis .tli-summary-card')].find(c=>/TLI 2 trained/i.test(c.textContent));
   const m=card&&/(\d+)\s*\/\s*(\d+)/.exec((card.querySelector('.tli-summary-value,strong,b')||card).textContent);
   if(m)out.push('TLI 2: '+m[1]+' of '+m[2]+' officers trained');
   return out;}},
 {tab:'contests',hero:'.contest-hero',left:':scope>.contest-hero-copy',icon:'trophy',tone:'gold',title:'Contest season 2026–27',text:'Follow who advances: Club, Area, Division, District.',chips:()=>{
   const out=[];
   const up=(db.contests||[]).filter(c=>c.status!=='Completed'&&c.status!=='Cancelled').map(c=>[parse(c.date),c]).filter(([d])=>d&&inDays(d)>=0).sort((a,b)=>a[0]-b[0])[0];
   if(up){out.push('Next: '+(up[1].title||'Contest')+' · '+dm(up[0]));out.push(dayLabel(inDays(up[0])));}
   return out;}}];

function decorate(h){
 const sec=$(h.tab);if(!sec)return;
 const hero=sec.querySelector(h.hero);if(!hero)return;
 const left=hero.querySelector(h.left);if(!left)return;
 if(!left.querySelector(':scope>.v701-ic')){
  left.classList.add('v701-left');hero.classList.add('v701-hero');
  left.insertAdjacentHTML('afterbegin',`<i class="v701-ic t-${h.tone}">${svg(h.icon)}</i>`);
  const row=document.createElement('div');row.className='v701-chips';left.appendChild(row);
 }
 const t=left.querySelector('h2');if(t&&t.textContent!==h.title)t.textContent=h.title;
 const p=left.querySelector('p');if(p&&p.textContent!==h.text)p.textContent=h.text;
 let chips=[];try{chips=h.chips().filter(Boolean);}catch(_){}
 const row=left.querySelector(':scope>.v701-chips');
 const html=chips.map(c=>`<span class="v701-chip">${esc(c)}</span>`).join('');
 if(row&&row.dataset.sig!==html){row.dataset.sig=html;row.innerHTML=html;row.hidden=!html;}
}
function refresh(){try{HEROES.forEach(decorate);decorateContestCards();}catch(e){console.error('v701',e);}}

/* contest cards: an icon beside Chair / Chief Judge, and "Not assigned" muted */
function decorateContestCards(){
 document.querySelectorAll('#contestSchedule .v663-team>div').forEach((d,i)=>{
  if(!d.querySelector(':scope>.v701-ti'))d.insertAdjacentHTML('afterbegin',`<i class="v701-ti">${svg(d.textContent.indexOf('Judge')>-1?'gavel':'user')}</i>`);
  const b=d.querySelector('b');d.classList.toggle('v701-na',!!b&&b.textContent.trim()==='Not assigned');
 });
}


/* Settings: District and Division are read-only, so they show as plain values; the inputs stay in the page for Save */
function settingsValues(){
 ['settingsDbDistrict','settingsDbDivision'].forEach(id=>{
  const i=$(id);if(!i||!i.closest('#v700'))return;
  i.classList.add('v701-ro');i.tabIndex=-1;i.setAttribute('aria-hidden','true');
  let v=i.parentElement.querySelector(':scope>.v701-val');
  if(!v){v=document.createElement('span');v.className='v701-val';i.parentElement.appendChild(v);}
  const t=i.value||'\u2013';if(v.textContent!==t)v.textContent=t;
 });
}
setInterval(settingsValues,600);

function wrap(name){
 const f=window[name];if(typeof f!=='function'||f.__v701)return;
 const w=function(){const r=f.apply(this,arguments);refresh();return r;};
 w.__v701=true;window[name]=w;
}
['render','renderTlis','renderContestSchedule','renderContests','renderAreaOverview'].forEach(wrap);
function boot(){refresh();const s=$('contestSchedule');if(s&&!s._v701){s._v701=true;new MutationObserver(()=>{try{decorateContestCards();}catch(_){}}).observe(s,{childList:true});}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
window.addEventListener('hashchange',()=>setTimeout(refresh,0));
})();
