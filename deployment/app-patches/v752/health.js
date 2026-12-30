/* v752 Division health score (project/OVERVIEW_HEALTH.md). Self-contained: delete this script and the
   v752-health style and the Overview keeps working without the dial. Reads engine figures only; stores nothing. */
(function(){
'use strict';
const WEIGHT={membership:30,strength:20,goals:20,training:15,visits:15};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const cap=v=>Math.min(100,Math.max(0,v));

/* share of the 1 Jul - 30 Jun term that has passed */
function elapsed(now){
 const end=new Date(hdgDeadlines().yearEnd+'T23:59:59'),start=new Date(end.getFullYear()-1,6,1);
 return Math.min(1,Math.max(0,(now-start)/(end-start)));
}

function compute(area){
 const clubs=(db.clubs||[]).filter(c=>!area||c.area===area);
 if(!clubs.length)return {score:null,parts:[],area};
 const dl=hdgDeadlines(),today=iso(new Date()),parts=[];
 const add=(key,label,ratio,detail,missing)=>parts.push({key,label,weight:WEIGHT[key],score:missing?null:Math.round(cap(ratio*100)),detail,missing:!!missing});

 const base=clubs.reduce((s,c)=>s+(+c.baseMembers||0),0),renewed=clubs.reduce((s,c)=>s+mar27SecuredCount(c),0);
 add('membership','Membership',base?renewed/base:0,base?`${renewed} of ${base} July members renewed to March`:'No July base recorded',!base);

 const strong=clubs.filter(c=>{const m=currentClubMemberCount(c);return m>=20||m-(+c.baseMembers||0)>=5;}).length;
 add('strength','Club strength',strong/clubs.length,`${strong} of ${clubs.length} clubs have 20+ members or grew by 5`);

 const known=clubs.some(c=>hdgDcpFacts(c)||+c.dcpGoals>0),target=10*elapsed(new Date());
 const avg=clubs.reduce((s,c)=>s+hdgDcpGoals(c),0)/clubs.length;
 add('goals','Club goals',target?avg/target:0,known?`${avg.toFixed(1)} goals a club; ${target.toFixed(1)} expected by now`:'No club goals recorded',!known||!target);

 /* a TLI round counts once its window has closed */
 const rounds=[['tli1',`${dl.tliEnd.slice(0,4)-1}-08-31`],['tli2',dl.tliEnd]].filter(r=>today>r[1]).map(r=>r[0]);
 const officers=(db.officerRecords||[]).filter(o=>!officerIsPast(o)&&clubs.some(c=>String(c.number).replace(/^0+/,'')===String(o.clubNumber).replace(/^0+/,'')));
 const answered=officers.filter(o=>rounds.some(r=>tliOfficerRoundCredit(o,r)!==null)).length;
 const places=4*clubs.length*rounds.length;
 const filled=clubs.reduce((s,c)=>{const t=officerAttendanceV617(c.number);return s+rounds.reduce((x,r)=>x+Math.min(4,t[r]),0);},0);
 add('training','Officer training',places?filled/places:0,
  !rounds.length?'No TLI round has closed yet':answered?`${filled} of ${places} TLI places filled; attendance recorded for ${answered} of ${officers.length} officers`:'No TLI attendance recorded',
  !rounds.length||!answered);

 const due=[[1,dl.visitR1],[2,dl.visitR2]].filter(r=>today>r[1]).map(r=>r[0]);
 const visits=due.reduce((s,r)=>s+clubs.filter(c=>clubVisitCompleted(c,r)).length,0);
 add('visits','AD visits',due.length?visits/(clubs.length*due.length):0,due.length?`${visits} of ${clubs.length*due.length} visits due so far are done`:'No visit round is due yet',!due.length);

 const have=parts.filter(p=>!p.missing),total=have.reduce((s,p)=>s+p.weight,0);
 return {score:total?Math.round(have.reduce((s,p)=>s+p.weight*p.score,0)/total):null,parts,area};
}

function gauge(score){
 const cx=160,cy=168,at=(r,a)=>[cx-r*Math.cos(a),cy-r*Math.sin(a)];
 const lit=Math.round(score/100*60);
 let ticks='';
 for(let i=0;i<=60;i++){
  const a=Math.PI*i/60,[x1,y1]=at(i%5?132:128,a),[x2,y2]=at(146,a);
  ticks+=`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="${i<=lit&&score>0?'on':''}"/>`;
 }
 const arc=to=>{const [x0,y0]=at(108,0),[x1,y1]=at(108,to);return `M${x0.toFixed(1)} ${y0.toFixed(1)}A108 108 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;};
 return `<svg viewBox="0 0 320 180" aria-hidden="true">
  <defs><linearGradient id="hdgHealthFill" x1="0" x2="1" y1="0" y2="0"><stop offset="0" class="s0"/><stop offset="1" class="s1"/></linearGradient></defs>
  <g class="ticks">${ticks}</g><path class="track" d="${arc(Math.PI)}"/>${score>0?`<path class="fill" d="${arc(Math.PI*score/100)}"/>`:''}
  <text x="160" y="142" class="num">${score}</text></svg>`;
}

function render(area){
 const host=document.getElementById('hdgHealth');if(!host)return;
 const h=compute(area);
 if(h.score===null){host.textContent='';return;}
 const name=area?`Area ${area} health`:'Division health';
 const sorted=h.parts.slice().sort((a,b)=>(a.missing-b.missing)||a.score-b.score);
 const rows=sorted.map(p=>`<li class="${p.missing?'st-none':p.score>=75?'st-good':p.score>=50?'st-soon':'st-bad'}"><div><b>${p.label}</b><span>${p.missing?'Left out':p.score}</span></div><i><i style="width:${p.missing?0:p.score}%"></i></i><small>${esc(p.detail)} · weight ${p.weight}%</small></li>`).join('');
 const html=`<button type="button" class="hh-dial" aria-haspopup="dialog" aria-label="${name}: ${h.score} out of 100. Show the five parts">${gauge(h.score)}<span class="hh-cap">${name}</span></button>
 <dialog class="hh-sheet" aria-labelledby="hhTitle"><header><h3 id="hhTitle">${name}: ${h.score} / 100</h3><button type="button" class="hh-x ds-btn ds-m ds-quiet ds-ico" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></header>
 <p>Our own score, not a Toastmasters figure. Each part is measured against where it should be by now; a part with no data is left out.</p><ul>${rows}</ul></dialog>`;
 if(host._h===html)return;
 host.innerHTML=html;host._h=html;
 const sheet=host.querySelector('dialog');
 host.querySelector('.hh-dial').addEventListener('click',()=>sheet.showModal());
 host.querySelector('.hh-x').addEventListener('click',()=>sheet.close());
 sheet.addEventListener('click',e=>{if(e.target===sheet)sheet.close();});
}
window.hdgHealth={compute,render};
})();
