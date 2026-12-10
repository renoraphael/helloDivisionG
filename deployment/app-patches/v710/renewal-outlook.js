/* v710: compact "Renewal Outlook" on Overview. Same figures and the same data functions as renderRenewalPerformance, which is
   left as it is (its card is hidden): headline figures in the title line, one grid row per area, and short club rows with
   "Show all" that open the club profile. */
(function(){
'use strict';
if(window.__hdgV710)return;window.__hdgV710=true;
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let showAll=false;
const pc=(a,b)=>Math.round(a/Math.max(1,b)*100);
/* Mar 27 is the live deadline; Sep 27 is early prepayment, so a low figure there is neutral, never red */
const toneMar=v=>v>=75?'green':v>=50?'gold':'red';
const toneSep=v=>v>=50?'green':v>=25?'gold':'accent';

function figures(){
 const clubs=db.clubs||[],sum=(list,f)=>list.reduce((s,c)=>s+f(c),0),base=c=>+c.baseMembers||0;
 const areas=(db.areas||[]).map(a=>{const l=clubs.filter(c=>c.area===a.code);return {code:a.code,base:sum(l,base),mar:sum(l,mar27SecuredCount),sep:sum(l,sep27SecuredCount),ready:l.filter(c=>aprilRenewalReadiness(c).ready).length,n:l.length};});
 const list=clubs.map(c=>({c,r:renewalPerformance(c)})).sort((a,b)=>b.r.sepSecured-a.r.sepSecured||b.r.sepRate-a.r.sepRate);
 return {areas,list,total:divisionRecognition().base,paid:clubs.filter(currentPaidClub).length,ready:clubs.filter(c=>aprilRenewalReadiness(c).ready).length,base:sum(clubs,base),sep:sum(clubs,sep27SecuredCount)};
}
const chips=f=>[['Paid in Oct',`${f.paid}/${f.total} clubs`,''],['Paid to Sep 27',`${f.sep} of ${f.base}`,`(${pc(f.sep,f.base)}%)`],['Clubs with 8+ paid to Sep 27',`${f.ready}/${f.total}`,'']]
 .map(([k,v,x])=>`<span class="v710-chip"><small>${k}:</small><b>${v}</b>${x?`<em>${x}</em>`:''}</span>`).join('');

function cell(label,n,base,tone){const v=pc(n,base);return `<div class="v710-cell" aria-label="${label}: ${n} of ${base}, ${v}%"><span><b>${n}/${base}</b> · ${v}%</span><i class="v710-bar"><i class="t-${tone(v)}" style="width:${Math.min(100,v)}%"></i></i></div>`;}
function areaBlock(f){
 const rows=f.areas.map(a=>`<div class="v710-row"><b>${esc(a.code)}</b>${cell('Paid to Mar 27',a.mar,a.base,toneMar)}${cell('Paid to Sep 27',a.sep,a.base,toneSep)}<span class="v710-ready${a.ready?' t-green':''}">${a.ready}/${a.n}</span></div>`).join('');
 return `<section class="card v710-card v710-areas"><h3>By area</h3>
 ${f.areas.length?`<div class="v710-row v710-head"><span>Area</span><span>Paid to Mar 27</span><span>Paid to Sep 27</span><span class="v710-ready">Clubs at 8+</span></div><div class="v710-rows">${rows}</div>`:'<p class="v710-note">No areas yet.</p>'}
 <p class="v710-note">Early figures: most Sep 27 renewals come nearer April, so low numbers now are normal. Compared with 1 July members.</p></section>`;
}
function clubBlock(f){
 const rows=f.list.map(({c,r},i)=>{
  const tone=r.april.ready?'green':r.april.close?'gold':'accent';
  const pill=r.april.reported?'April paid':r.april.ready?'8+ paid':r.april.close?'Close to 8':`${r.sepSecured} of 8`;
  return `<li${i>=5&&!showAll?' hidden':''}><button type="button" class="v710-club" data-club="${esc(c.number)}"><i class="v710-dot t-${tone}"></i><span><b>${esc(c.name)}</b><small>${esc(c.area||'')} · ${r.sepSecured} of ${r.base} members paid</small></span><em class="v710-pill t-${tone}">${esc(pill)}</em></button></li>`;
 }).join('');
 return `<section class="card v710-card v710-clubs"><h3>Clubs paying ahead</h3><p class="v710-sub">Already renewed for Sep 27</p>
 ${f.list.length?`<ul>${rows}</ul>`:'<p class="v710-note">No Sep 2027 pre-renewal data yet.</p>'}
 ${f.list.length>5?`<button type="button" class="v710-more" data-v710-more aria-expanded="${showAll}">${showAll?'Show fewer':'Show all '+f.list.length}</button>`:''}</section>`;
}

function build(){
 try{
  const table=$('renewalPerformanceTable'),old=table&&table.closest('.renewal-overview-card');if(!old)return;
  let box=$('v710');if(!box){box=document.createElement('div');box.id='v710';old.parentNode.insertBefore(box,old.nextSibling);}
  const title=old.previousElementSibling&&old.previousElementSibling.classList.contains('section-title')?old.previousElementSibling:null;
  let bar=$('v710Chips');
  if(title){
   if(!bar){bar=document.createElement('div');bar.id='v710Chips';title.appendChild(bar);title.classList.add('v710-title');}
   const h=title.querySelector('h2>span:not(.title-icon)'),sub=title.querySelector(':scope>.small');
   if(h&&h.textContent!=='Renewal outlook')h.textContent='Renewal outlook';
   if(sub&&sub.textContent!=='How many members have already paid ahead')sub.textContent='How many members have already paid ahead';
  }
  const f=figures(),has=(db.clubs||[]).length>0;
  const html=has?areaBlock(f)+clubBlock(f):'',head=has?chips(f):'';
  if(box._h!==html){box.innerHTML=html;box._h=html;}
  box.classList.toggle('v710-open',showAll);
  if(bar&&bar._h!==head){bar.innerHTML=head;bar._h=head;}
  old.classList.toggle('v710-replaced',has);
 }catch(e){console.error('v710');}
}
document.addEventListener('click',e=>{
 if(!e.target.closest)return;
 const row=e.target.closest('#v710 .v710-club');
 if(row){const no=row.dataset.club;if(typeof window.openClubDirectory==='function'&&window.openClubDirectory(no)!==false)return;const c=(db.clubs||[]).find(x=>String(x.number)===String(no));if(c&&typeof window.openClub==='function')window.openClub(c.id);return;}
 if(e.target.closest('#v710 [data-v710-more]')){showAll=!showAll;const b=$('v710');if(b)b._h=null;build();const m=document.querySelector('#v710 [data-v710-more]');if(m)m.focus();}
});
let tm=0;const soon=()=>{clearTimeout(tm);tm=setTimeout(build,80);};
function boot(){
 build();
 ['renewalPerformanceTable','renewalTermSummary'].forEach(id=>{const el=$(id);if(el&&!el._v710){el._v710=true;new MutationObserver(soon).observe(el,{childList:true,subtree:true});}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(boot,0));else boot();
window.addEventListener('hashchange',()=>setTimeout(boot,60));
})();
