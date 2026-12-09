/* v702 (owner request 9 December 2026): the TLI Update page is compact and shows what matters: which clubs earn TLI credit
   (at least 4 officers trained at TLI 1 AND at least 4 at TLI 2). Officers are counted the way the page already counts them
   (current officer records, one per person, round credit from tliOfficerRoundCredit, which includes attendance ticked on sessions).
   Nodes are moved and restyled; the session cards keep their Edit / Attendance buttons. */
(function(){
'use strict';
if(window.__hdgV702)return;window.__hdgV702=true;
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const NEED=4;
const noZero=v=>String(v||'').replace(/^0+/,'');

function groups(){
 const u=typeof activeDashboardUser==='function'?activeDashboardUser():{};
 let clubs=(db.clubs||[]).slice();
 if(u&&u.role==='area-director'&&u.area)clubs=clubs.filter(c=>String(c.area||'').toUpperCase()===String(u.area).toUpperCase());
 const offs=(db.officerRecords||[]).filter(o=>!o.past&&String(o.name||'').trim());
 const byClub=new Map();
 for(const o of offs){const k=noZero(o.clubNumber);if(!byClub.has(k))byClub.set(k,[]);byClub.get(k).push(o);}
 const rows=clubs.map(c=>{
  const people=new Map();
  for(const o of byClub.get(noZero(c.number))||[]){
   const k=tliAttendancePersonKey(o);const p=people.get(k)||{a:false,b:false};
   p.a=p.a||tliOfficerRoundCredit(o,'tli1')===true;p.b=p.b||tliOfficerRoundCredit(o,'tli2')===true;people.set(k,p);
  }
  const t1=[...people.values()].filter(p=>p.a).length,t2=[...people.values()].filter(p=>p.b).length;
  const n1=Math.max(0,NEED-t1),n2=Math.max(0,NEED-t2);
  return {name:c.name||('Club '+noZero(c.number)),area:c.area||'',t1,t2,n1,n2,short:n1+n2};
 });
 const byName=(a,b)=>String(a.name).localeCompare(String(b.name));
 const earned=rows.filter(r=>r.short===0).sort(byName);
 const almost=rows.filter(r=>r.short>0&&r.t1>=3&&r.t2>=3).sort((a,b)=>a.short-b.short||byName(a,b));
 const far=rows.filter(r=>r.short>0&&!(r.t1>=3&&r.t2>=3)).sort((a,b)=>a.short-b.short||byName(a,b));
 return {earned,almost,far,total:rows.length};
}
const needs=r=>(r.n1===1&&r.n2===1)?'1 more at each TLI':[r.n1?`${r.n1} more at TLI 1`:'',r.n2?`${r.n2} more at TLI 2`:''].filter(Boolean).join(' and ');
const score=r=>`TLI 1 ${r.t1} · TLI 2 ${r.t2}`;
const row=(r,txt)=>`<li><span class="v702-n">${esc(r.name)}</span><span class="v702-s">${esc(txt)}</span></li>`;

function build(){
 const sec=$('tli');if(!sec)return;
 const hero=sec.querySelector('.tli-center-hero');if(!hero)return;
 const g=groups();
 /* hero: chips and tiles */
 const left=hero.querySelector('.v701-left')||hero.firstElementChild;
 if(left){
  let chips=left.querySelector(':scope>.v702-chips');
  if(!chips){chips=document.createElement('div');chips.className='v702-chips';left.appendChild(chips);}
  const html=`<span class="v702-chip">Earned ${g.earned.length}/${g.total}</span><span class="v702-chip">Almost ${g.almost.length}</span>`;
  if(chips.dataset.sig!==html){chips.dataset.sig=html;chips.innerHTML=html;}
 }
 let tiles=hero.querySelector(':scope>.v702-tiles');
 if(!tiles){tiles=document.createElement('div');tiles.className='v702-tiles';const btn=hero.querySelector(':scope>button');hero.insertBefore(tiles,btn||null);}
 const th=`<div class="t-green"><strong>${g.earned.length}</strong><span>Earned</span></div><div class="t-gold"><strong>${g.almost.length}</strong><span>Almost there</span></div><div class="t-grey"><strong>${g.far.length}</strong><span>Too far</span></div>`;
 if(tiles.dataset.sig!==th){tiles.dataset.sig=th;tiles.innerHTML=th;}
 /* the club groups */
 let box=$('v702-clubs');
 if(!box){box=document.createElement('section');box.id='v702-clubs';const k=$('tliKpis');k.parentNode.insertBefore(box,k.nextSibling);}
 const list=(rs,f)=>rs.length?`<ul class="v702-list">${rs.map(f).join('')}</ul>`:'';
 const html=`<p class="v702-rule">A club earns TLI credit with at least ${NEED} officers trained at TLI 1 and at least ${NEED} at TLI 2.</p>
 <div class="v702-grp t-green"><h3>Earned <b>${g.earned.length}</b></h3>${g.earned.length?list(g.earned,r=>row(r,score(r))):'<p class="v702-empty">No club has earned it yet.</p>'}</div>
 <div class="v702-grp t-gold"><h3>Almost there <b>${g.almost.length}</b></h3>${g.almost.length?list(g.almost,r=>row(r,'Needs '+needs(r))):'<p class="v702-empty">No club has 3 or more officers at both TLIs yet.</p>'}</div>
 <details class="v702-grp t-grey v702-far"><summary><h3>${g.far.length===1?'1 club is':g.far.length+' clubs are'} too far to earn it</h3></summary>${list(g.far,r=>row(r,score(r)))}</details>`;
 if(box.dataset.sig!==html){const open=box.querySelector('.v702-far')?.open;box.dataset.sig=html;box.innerHTML=html;if(open)box.querySelector('.v702-far').open=true;}
 /* sessions: one compact list; past sessions folded away */
 const f=$('tliFocus'),h=$('tliHistory');if(!f||!h)return;
 let sh=$('v702-sh');
 if(!sh){sh=document.createElement('h3');sh.id='v702-sh';sh.className='v702-sh';sh.textContent='Sessions';f.parentNode.insertBefore(sh,f);}
 let past=$('v702-past');
 if(!past){past=document.createElement('details');past.id='v702-past';past.innerHTML='<summary><h3>Past sessions</h3></summary>';h.parentNode.insertBefore(past,h);past.appendChild(h);}
 const cnt=h.querySelectorAll('.v663-card').length;
 const sm=past.querySelector('summary h3');const t='Past sessions ('+cnt+')';if(sm&&sm.textContent!==t)sm.textContent=t;
 past.hidden=!cnt;
}
function refresh(){try{build();}catch(e){console.error('v702',e);}}
function wrap(name){const fn=window[name];if(typeof fn!=='function'||fn.__v702)return;const w=function(){const r=fn.apply(this,arguments);refresh();return r;};w.__v702=true;window[name]=w;}
['render','renderTlis'].forEach(wrap);
function boot(){refresh();['tliFocus','tliHistory'].forEach(id=>{const e=$(id);if(e&&!e._v702){e._v702=true;new MutationObserver(()=>refresh()).observe(e,{childList:true});}});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
window.addEventListener('hashchange',()=>setTimeout(refresh,0));
})();
