/* v708: the lower part of Overview, rebuilt in the iPhone app's pattern. One "Club standing" card (donut, legend rows that open
   the figure sheets, the recovery gap in one line), a compact "Needs attention" list (one short fact per club), four area tiles,
   and a tidier membership movement. The existing render functions and data functions are untouched: this reads the same data and
   hides the old columns, so clicks to club pages and the figure sheets keep using the existing code. */
(function(){
'use strict';
if(window.__hdgV708)return;window.__hdgV708=true;
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const F=n=>{try{return (0,eval)(n);}catch(e){return null;}};      /* top-level functions of the app */
let showAll=false;
const CH='<i class="v708-chev" aria-hidden="true"></i>';

function data(){
 const clubs=db.clubs||[],min=Math.max(1,(+((db.settings||{}).goodStandingMin))||8);
 const members=c=>currentClubMemberCount(c);
 const risk=c=>isSuspensionRisk(c),rec=c=>suspensionAssessment(c).recoveryNeeded;
 const good=clubs.filter(c=>clubAnalytics(c).goodStanding&&!risk(c));
 const recov=clubs.filter(rec),atRisk=clubs.filter(risk);
 const gap=recov.reduce((s,c)=>s+Math.max(0,min-members(c)),0);
 const tight=clubs.filter(c=>{const m=members(c);return m>=min&&m<=min+1;}).length;
 return {clubs,min,members,good,recov,atRisk,gap,tight};
}

function donut(d){
 const parts=[['Good standing',d.good.length,'#4fe09a'],['Recovery',d.recov.length,'#ffbc52'],['Suspension risk',d.atRisk.length,'#ff6d7a']];
 const total=Math.max(1,parts.reduce((s,p)=>s+p[1],0)),R=46,r=31,C=60;
 let a=-90,svg='';
 const arc=(a0,a1)=>{const pt=(rad,ang)=>[C+rad*Math.cos(ang*Math.PI/180),C+rad*Math.sin(ang*Math.PI/180)];const big=a1-a0>180?1:0;const [x0,y0]=pt(R,a0),[x1,y1]=pt(R,a1),[x2,y2]=pt(r,a1),[x3,y3]=pt(r,a0);return `M${x0} ${y0}A${R} ${R} 0 ${big} 1 ${x1} ${y1}L${x2} ${y2}A${r} ${r} 0 ${big} 0 ${x3} ${y3}Z`;};
 const live=parts.filter(p=>p[1]>0);
 live.forEach(p=>{const sweep=p[1]/total*360;if(live.length===1)svg+=`<circle cx="${C}" cy="${C}" r="${(R+r)/2}" fill="none" stroke="${p[2]}" stroke-width="${R-r}"/>`;else{svg+=`<path d="${arc(a+1.2,a+sweep-1.2)}" fill="${p[2]}"/>`;}a+=sweep;});
 return `<svg class="v708-donut" viewBox="0 0 120 120" role="img" aria-label="${d.good.length} good standing, ${d.recov.length} recovery, ${d.atRisk.length} suspension risk">${svg}<text x="60" y="62" text-anchor="middle" class="v708-dn">${d.clubs.length}</text><text x="60" y="78" text-anchor="middle" class="v708-dl">clubs</text></svg>`;
}

function standing(d){
 const row=(tone,label,n,sub,open)=>`<li><button type="button" class="v708-lg" data-open="${open}"><i class="v708-dot t-${tone}"></i><span><b>${label}</b>${sub?`<small>${sub}</small>`:''}</span><strong>${n}</strong>${CH}</button></li>`;
 return `<section class="card v708-card v708-standing"><header><h2>Club standing</h2><p>${d.good.length} of ${d.clubs.length} clubs are in good standing</p></header>
 <div class="v708-sbody">${donut(d)}<ul class="v708-legend">
 ${row('green','Good standing',d.good.length,d.tight?`${d.tight} with no room to spare`:'','Good standing')}
 ${row('gold','Recovery',d.recov.length,'','Suspension risk')}
 ${row('red','Suspension risk',d.atRisk.length,'','Suspension risk')}</ul></div>
 ${d.gap?`<p class="v708-gap">Recovery gap: <b>${d.gap}</b> member${d.gap===1?'':'s'} needed</p>`:''}</section>`;
}

function attention(d){
 const items=d.clubs.map(c=>({c,p:attentionProfile(c)})).filter(x=>x.p.priority>=30).sort((a,b)=>b.p.priority-a.p.priority);
 const fact=({c,p})=>{
  const m=d.members(c);
  if(p.kind==='risk')return String(p.reasons[0]||'Suspension risk').replace(/\s+in (the )?latest DCP snapshot/i,'').replace(/^(\d+) paid members?$/i,(x,n)=>n+' paid member'+(n==1?'':'s'));
  if(p.kind==='recovery')return `${m} of ${d.min} members · needs ${Math.max(0,d.min-m)}`;
  return `${p.renewal.rate}% of base renewed`;
 };
 const tone=p=>p.kind==='risk'?'red':p.kind==='recovery'?'gold':'accent';
 const rows=items.map((x,i)=>`<li${i>=5&&!showAll?' hidden':''} data-extra="${i>=5?1:0}"><button type="button" class="v708-at" data-club="${esc(x.c.number)}"><i class="v708-dot t-${tone(x.p)}"></i><span><b>${esc(x.c.name)}</b><small>${esc(x.c.area||'')} · ${esc(fact(x))}</small></span>${CH}</button></li>`).join('');
 return `<section class="card v708-card v708-attn"><header><h2>Needs attention</h2><p>${items.length?`${items.length} club${items.length===1?'':'s'}, most urgent first`:'Nothing urgent right now'}</p></header>
 ${items.length?`<ul class="v708-list">${rows}</ul>`:'<p class="v708-ok">No urgent club issues.</p>'}
 ${items.length>5?`<button type="button" class="v708-more" data-more>${showAll?'Show fewer':'Show all '+items.length}</button>`:''}</section>`;
}

function readiness(d){
 const tiles=(db.areas||[]).map(a=>{
  const s=areaStats(a.code),n=s.clubs.length,pct=Math.min(100,s.renewal);
  const tone=pct>=75?'green':pct>=50?'gold':'red';
  const dots=s.clubs.map(c=>`<i class="v708-pip t-${isSuspensionRisk(c)?'red':suspensionAssessment(c).recoveryNeeded?'gold':clubAnalytics(c).goodStanding?'green':'gold'}" title="${esc(c.name)}"></i>`).join('');
  return `<div class="v708-tile"><div class="v708-th"><b>${esc(a.code)}</b><small>${s.goodStanding}/${n} good standing</small></div><div class="v708-pips" aria-hidden="true">${dots}</div>
   <div class="v708-tm"><span>Mar 27 secured</span><b class="t-${tone}">${pct}%</b></div><div class="v708-bar"><span class="t-${tone}" style="width:${pct}%"></span></div><small class="v708-sub">${s.secured} of ${s.base} members</small></div>`;
 }).join('');
 return `<section class="card v708-card v708-ready"><header><h2>Area readiness</h2><p>Good-standing clubs and members secured to March 2027</p></header><div class="v708-tiles">${tiles||'<p class="v708-ok">No areas yet.</p>'}</div></section>`;
}

function movement(d){
 const st=(db.areas||[]).map(a=>({code:a.code,...areaStats(a.code)}));
 const max=Math.max(10,...st.flatMap(s=>[s.members,s.base]));
 const live=(typeof liveMembershipLabel==='function'?liveMembershipLabel():'Current');
 const rows=st.map(s=>{const dl=s.members-s.base;return `<div class="v708-mv"><b>${esc(s.code)}</b><div class="v708-bars"><div class="v708-b base"><span style="width:${s.base/max*100}%"></span><em>${s.base}</em></div><div class="v708-b cur"><span style="width:${s.members/max*100}%"></span><em>${s.members}</em></div></div><small class="${dl<0?'t-red':dl>0?'t-green':''}">${dl>0?'+':dl<0?'−':''}${Math.abs(dl)}</small></div>`;}).join('');
 return `<section class="card v708-card v708-move"><header><h2>Membership movement</h2><p>1 July base compared with ${esc(live.toLowerCase())}</p></header>
 <div class="v708-key"><span><i class="base"></i>1 Jul base</span><span><i class="cur"></i>${esc(live)}</span></div>${rows||'<p class="v708-ok">No areas yet.</p>'}</section>`;
}

function build(){
 try{
  const flow=document.querySelector('#overview .overview-flow-columns');if(!flow)return;
  let box=$('v708');if(!box){box=document.createElement('div');box.id='v708';flow.parentNode.insertBefore(box,flow);}
  if(!(db.clubs||[]).length){box.innerHTML='';return;}
  const d=data();
  const html=standing(d)+attention(d)+readiness(d)+movement(d);
  if(box._h!==html){box.innerHTML=html;box._h=html;}
 }catch(e){console.error('v708');}
}
document.addEventListener('click',e=>{
 const lg=e.target.closest&&e.target.closest('#v708 .v708-lg');
 if(lg){const f=window.hdgV682&&window.hdgV682.explain;if(f)f(lg.dataset.open);return;}
 const at=e.target.closest&&e.target.closest('#v708 .v708-at');
 if(at){const no=at.dataset.club;if(typeof window.openClubDirectory==='function'&&window.openClubDirectory(no)!==false)return;const c=(db.clubs||[]).find(x=>String(x.number)===String(no));if(c&&typeof window.openClub==='function')window.openClub(c.id);return;}
 if(e.target.closest&&e.target.closest('#v708 [data-more]')){showAll=!showAll;const b=$('v708');if(b)b._h=null;build();}
});
let tm=0;const soon=()=>{clearTimeout(tm);tm=setTimeout(build,80);};
function boot(){
 build();
 ['healthDonut','attentionList','areaProgress','areaChart','kpiGrid'].forEach(id=>{const el=$(id);if(el&&!el._v708){el._v708=true;new MutationObserver(soon).observe(el,{childList:true,subtree:true});}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(boot,0));else boot();
window.addEventListener('hashchange',()=>setTimeout(boot,60));
})();
