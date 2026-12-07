/* v676: Recognition Progress cards, redrawn around the requirements (owner request, 7 December 2026: the v675 cards
   were hard to read). The calculations are v675's (recognitionTarget, recognitionTierMet, recognitionRosterLimit,
   recognitionNextTier, recognitionCurrentReadiness); only the drawing changes:
   - three tier steps: achieved (check), next target (highlighted), later, or out of reach (lock), with the reason once;
   - the next target as a checklist of its real requirements: have / need, a small bar, Done or "N more by <month>";
   - the overall readiness kept as a small summary. */
(function(){
'use strict';
if(typeof window.recognitionBarHTML!=='function'||window.recognitionBarHTML.__v676)return;
const TIERS=[{key:'d',name:'Distinguished',short:'Distinguished'},{key:'s',name:'Select Distinguished',short:'Select'},{key:'p',name:"President's Distinguished",short:"President's"}];
const E=v=>typeof esc==='function'?esc(v):String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const trophy=code=>{try{return recognitionTrophySVG(code);}catch(_){return '';}};

function requirements(row,key){
 const t=recognitionTarget(row,key),d=row.data;
 const list=[
  {label:'Paid clubs',have:d.paid,need:t.paidTarget,due:'Apr 2027'},
  {label:'Distinguished clubs',have:d.dist,need:t.distTarget,due:'Jun 2027',cap:d.possibleDist}
 ];
 if(!row.isDivision){
  list.push({label:'Club visits · Round 1',have:d.round1Count,need:t.visitTarget,due:''});
  list.push({label:'Club visits · Round 2',have:d.round2Count,need:t.visitTarget,due:'May 2027'});
 }
 return list;
}
function reqRow(r){
 const done=r.have>=r.need, pct=r.need?Math.min(100,Math.round(r.have/r.need*100)):100, gap=Math.max(0,r.need-r.have);
 const status=done?'<span class="v676-ok">✓ Done</span>'
  :`<span class="v676-gap">${gap} more${r.due?` by ${E(r.due)}`:''}</span>`;
 return `<div class="v676-req${done?' is-done':''}">
  <span class="v676-req-label">${E(r.label)}</span>
  <span class="v676-req-count"><b>${r.have}</b> / ${r.need}</span>
  <span class="v676-req-bar"><i style="width:${pct}%"></i></span>
  ${status}
 </div>`;
}
function steps(row,nextKey){
 return TIERS.map(t=>{
  const met=recognitionTierMet(row.data,t.key,row.isDivision);
  const limit=!met&&recognitionRosterLimit(row,t.key);
  const state=met?'met':limit?'out':t.key===nextKey?'next':'later';
  const label=met?'Achieved':state==='out'?'Out of reach':state==='next'?'Next target':'Later';
  const mark=met?'✓':state==='out'?'🔒':state==='next'?'●':'○';
  return `<span class="v676-step is-${state}" title="${E(t.name+(limit?': '+limit:''))}"><span class="v676-step-mark" aria-hidden="true">${mark}</span>${trophy(t.key.toUpperCase())}<span><b>${E(t.short)}</b><small>${label}</small></span></span>`;
 }).join('<span class="v676-step-sep" aria-hidden="true"></span>');
}
/* One sentence for the tiers that cannot be reached, with the binding reason. */
function outOfReach(row){
 const out=TIERS.filter(t=>!recognitionTierMet(row.data,t.key,row.isDivision)&&recognitionRosterLimit(row,t.key));
 if(!out.length)return '';
 const d=row.data,why=recognitionRosterLimit(row,out[0].key),unit=row.isDivision?'the Division':'the Area';
 let reason=why;
 const m=why.match(/at most (\d+)\/(\d+) Distinguished/);
 const p=why.match(/at most (\d+)\/(\d+) paid/);
 const v=why.match(/at most (\d+)\/(\d+) club visits/);
 if(m)reason=`${out[0].short} needs ${m[2]} Distinguished clubs; only ${m[1]} can still qualify${d.cspMissed?` (${d.cspMissed} missed the Club Success Plan deadline)`:''}`;
 else if(p)reason=`${out[0].short} needs ${p[2]} paid clubs; ${unit} has ${p[1]} club${p[1]==='1'?'':'s'}`;
 else if(v)reason=`${out[0].short} needs ${v[2]} visits per round; ${unit} has ${v[1]} club${v[1]==='1'?'':'s'}`;
 return `<p class="v676-out">🔒 ${E(out.map(t=>t.short).join(' and '))} out of reach this year. ${E(reason)}.</p>`;
}
function card(row,mode){
 const nextKey=recognitionNextTier(row);
 const tier=TIERS.find(t=>t.key===nextKey)||TIERS[0];
 const met=recognitionTierMet(row.data,nextKey,row.isDivision);
 const limit=recognitionRosterLimit(row,nextKey);
 const readiness=recognitionCurrentReadiness(row,nextKey);
 const head=limit?`${tier.name}: out of reach`:met?`${tier.name} reached`:`Next target: ${tier.name}`;
 const reqs=requirements(row,nextKey);
 const left=reqs.filter(r=>r.have<r.need).length;
 return `<div class="v676-card ${row.isDivision?'is-division':''} ${mode==='presentation'?'is-presentation':''}">
  <div class="v676-id"><strong>${E(row.entity)}</strong><span>${E(row.sub)}</span>${row.data.cspMissed?`<span class="v676-csp">${row.data.cspMissed} missed the CSP deadline</span>`:''}</div>
  <div class="v676-steps">${steps(row,nextKey)}</div>
  <div class="v676-target">
   <div class="v676-target-head"><b>${E(head)}</b><span>${met?'All requirements met':`${left} of ${reqs.length} requirements to go`} · ${readiness}% ready</span></div>
   <div class="v676-reqs">${reqs.map(reqRow).join('')}</div>
   ${outOfReach(row)}
  </div>
 </div>`;
}
const v676=function(row,mode='overview'){try{return card(row,mode);}catch(e){console.warn('v676 recognition card',e);return base.apply(this,arguments);}};
const base=window.recognitionBarHTML;
v676.__v676=true;window.recognitionBarHTML=v676;try{recognitionBarHTML=v676;}catch(_){}

/* The legend and note above and below the cards describe the new layout. */
const plan=window.renderRecognitionUnifiedPlannerHTML;
if(typeof plan==='function'&&!plan.__v676){
 const p2=function(mode){
  let html=plan.apply(this,arguments);
  html=html.replace(/<div class="recognition-single-legend[^"]*">[\s\S]*?<\/div>\s*<\/div>/,`<div class="v676-legend"><span><b>✓</b> Achieved</span><span><b>●</b> Next target</span><span><b>○</b> Later</span><span><b>🔒</b> Out of reach this year</span></div>`);
  html=html.replace(/<div class="recognition-unified-note">[\s\S]*?<\/div>/,'<div class="recognition-unified-note">Each card lists the requirements of the next target, using the live roster, the 1 Jul 2026 base and current Distinguished-program inputs. A new club can change which tiers are reachable.</div>');
  html=html.replace(/<div class="recognition-reference">[\s\S]*?<\/div>/,'<div class="recognition-reference">Planning view, not an official Toastmasters score. Paid clubs count at April 2027, Area Round 2 visits are due by May, and Distinguished clubs finalize by June 2027.</div>');
  return html;
 };
 p2.__v676=true;window.renderRecognitionUnifiedPlannerHTML=p2;try{renderRecognitionUnifiedPlannerHTML=p2;}catch(_){}
}
})();
