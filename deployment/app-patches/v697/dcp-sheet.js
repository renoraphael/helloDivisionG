/* v697 (owner request 9 December 2026): the DCP detail reads like the iPhone app and the other v692+ sheets:
   a summary card (a ten-part goals ring, members, net growth, what the next recognition needs), then each
   category as a grouped list where every goal shows a met / in progress / not started icon and a coloured bar.
   The v602 dialog still builds its content; this redraws that content whenever it changes. */
(function(){
'use strict';
if(window.__hdgV697)return;window.__hdgV697=true;
const H=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const TONE={green:'#4fcc97',gold:'#f2b94b',red:'#ff8f84',cyan:'#5ac8fa',blue:'#8fbcff',violet:'#c4a2ff',grey:'#93a6bf'};
const P={
 trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3.5 3.5 0 0 0 3.6 4M16 6h3.5a3.5 3.5 0 0 1-3.6 4M12 13v4M8.5 20h7M10 17h4"/>',
 people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.9.3 5 2.6 5 5.8"/>',
 up:'<path d="M4 17l6-6 4 4 6-7M15 8h5v5"/>',down:'<path d="M4 7l6 6 4-4 6 7M15 16h5v-5"/>',
 book:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
 plus:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M18 8v6M15 11h6"/>',
 cap:'<path d="M2.5 9.5L12 5l9.5 4.5L12 14z"/><path d="M6.5 11.5V16c1.5 1.4 3.4 2 5.5 2s4-.6 5.5-2v-4.5M21.5 9.5V15"/>',
 doc:'<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/>',
 check:'<path d="M6 12.5l4 4 8-9"/>',ext:'<path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5"/>'};
const ic=(k,t,cls)=>`<i class="v697-ic ${cls||''}" style="--tone:${TONE[t]||t}" aria-hidden="true"><svg viewBox="0 0 24 24">${P[k]}</svg></i>`;
const GROUP={education:['book','cyan'],membership:['plus','green'],'officer training':['cap','violet'],administration:['doc','gold']};
function ring(goals){const n=Math.max(0,Math.min(10,+goals||0));const r=40,c=2*Math.PI*r,seg=c/10,gap=3;
 let s='';for(let i=0;i<10;i++)s+=`<circle r="${r}" cx="50" cy="50" fill="none" stroke-width="10" stroke="${i<n?'var(--v697-ring)':'rgba(255,255,255,.14)'}" stroke-dasharray="${seg-gap} ${c-seg+gap}" stroke-dashoffset="${-i*seg}" transform="rotate(-90 50 50)"/>`;
 return `<svg class="v697-ring" viewBox="0 0 100 100" aria-hidden="true">${s}</svg>`;}
/* Club recognition, 2026-27: Distinguished 5 goals, Select 7, President's 9, each with 20 members or net growth of 5;
   Smedley 10 goals and 25 members. */
function next(goals,members,growth){
 if(goals==null)return '';const g=+goals,m=+members,gr=+growth;const okM=m>=20||gr>=5;
 const L=[['Distinguished',5],['Select Distinguished',7],["President's Distinguished",9]];
 const reached=[...L].reverse().find(([,need])=>g>=need&&okM);
 const target=L.find(([,need])=>g<need);
 let head='';
 if(target)head=`<b>${target[1]-g}</b> goal${target[1]-g===1?'':'s'} to ${H(target[0].replace(' Distinguished',''))}`;
 else if(g>=10&&m<25)head=`<b>${25-m}</b> members to Smedley`;
 else if(g>=10)head='<b class="v697-ok">Smedley</b> in reach';
 if(reached&&!target)head=head||`<b class="v697-ok">${H(reached[0])}</b>`;
 else if(reached)head=`<b class="v697-ok">${H(reached[0].replace(' Distinguished',''))}</b> ✓ · `+head;
 const chips=okM?'':`<em class="v697-need"><i>+${Math.max(0,20-m)} members</i><u>or</u><i>+${Math.max(0,5-gr)} growth</i></em>`;
 return (head?`<strong class="v697-head">${head}</strong>`:'')+chips;
}
const LEVELS=[[5,'Distinguished'],[7,'Select'],[9,"President's"],[10,'Smedley']];
function track(goals,okM,m){
 const g=goals==null?0:Math.max(0,Math.min(10,goals));
 const stops=LEVELS.map(([need,name])=>{const at=need===10?m>=25:okM;const st=g>=need?(at?'on':'held'):'off';
  return `<div class="v697-stop ${st}${need===10?' up':need===7?' alt':''}" style="left:${need*10}%"><i></i><b>${H(name)}</b><small>${need} goals${st==='held'?' · needs members':''}</small></div>`;}).join('');
 return `<div class="v697-track" role="img" aria-label="${g} of 10 goals on the recognition path"><div class="v697-rail"><i style="width:${g*10}%"></i></div><div class="v697-me" style="left:${g*10}%"><span>${g}</span></div>${stops}</div>`;
}
const SHORT={'1':'Level 1','2':'Level 2','3':'More Level 2','4':'Level 3','5':'Level 4','6':'More Level 4','7':'New members','8':'More new','9':'Training','10':'Admin'};
const MEDAL_TONE={'1':'cyan','2':'cyan','3':'cyan','4':'cyan','5':'cyan','6':'cyan','7':'green','8':'green','9':'violet','10':'gold'};
function medals(rows){
 const by=k=>rows.find(r=>r.no.toUpperCase()===k);
 const goal=k=>{if(k==='9'||k==='10'){const a=by(k+'A'),b=by(k+'B');const parts=[a,b].filter(Boolean);
   const share=parts.length?parts.reduce((s,r)=>s+Math.min(1,(r.v||0)/(r.t||1)),0)/parts.length:0;return {done:parts.length&&parts.every(r=>r.v!=null&&r.v>=r.t),share,anchor:(a||b||{}).no};}
  const r=by(k);return r?{done:r.v!=null&&r.v>=r.t,share:Math.min(1,(r.v||0)/(r.t||1)),anchor:r.no}:{done:false,share:0,anchor:''};};
 const C=2*Math.PI*21;
 return `<div class="v697-medals">${Object.keys(SHORT).map(k=>{const g=goal(k),t=TONE[MEDAL_TONE[k]];
  return `<button type="button" class="v697-medal ${g.done?'done':g.share>0?'part':''}" style="--tone:${t}" data-v697-go="${H(g.anchor)}" aria-label="Goal ${k}, ${H(SHORT[k])}: ${g.done?'earned':Math.round(g.share*100)+'% of the way'}">
   <svg viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="21" class="bg"/><circle cx="25" cy="25" r="21" class="arc" stroke-dasharray="${(g.done?1:g.share)*C} ${C}" transform="rotate(-90 25 25)"/></svg>
   <span class="n">${g.done?'<svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg>':k}</span><small>${H(SHORT[k])}</small></button>`;}).join('')}</div>`;
}
function pips(v,t){const n=v==null?0:v,shown=Math.max(t,0);let s='';for(let i=0;i<shown;i++)s+=`<i class="${i<n?'on':''}"></i>`;return `<span class="v697-pips">${s}${n>t?`<em>+${n-t}</em>`:''}</span>`;}
function redraw(content){
 if(!content||content.querySelector(':scope>.v697'))return;
 const stats=[...content.querySelectorAll('.dcp-stats>div')].map(d=>[(d.querySelector('small')||{}).textContent||'',(d.querySelector('strong')||{}).textContent||'']);
 if(!stats.length)return;
 const get=k=>{const s=stats.find(x=>x[0].toLowerCase().startsWith(k));return s?s[1].trim():'—';};
 const goalsTxt=get('reported'),goals=/^\d+/.test(goalsTxt)?parseInt(goalsTxt,10):null,members=get('members'),growth=get('net');
 const muted=[...content.querySelectorAll(':scope>.dcp-detail-muted')];const report=muted[0]?muted[0].textContent:'',foot=muted.length>1?muted[muted.length-1].textContent:'';
 const link=content.querySelector(':scope>a'),compare=content.querySelector(':scope>details');
 const groups=[];let cur=null;
 [...content.children].forEach(el=>{
  if(el.tagName==='H3'){cur={name:el.textContent.trim(),rows:[]};groups.push(cur);return;}
  if(!el.classList.contains('dcp-goal')||!cur)return;
  const label=(el.querySelector('span')||{}).textContent||'',val=(el.querySelector('b')||{}).textContent||'',rem=(el.querySelector('small')||{}).textContent||'';
  const m=val.match(/^(—|\d+)\/(\d+)/),v=m&&m[1]!=='—'?+m[1]:null,t=m?+m[2]:0;
  const n=label.match(/^(\w+)\.\s*(.*)$/);cur.rows.push({no:n?n[1]:'',label:n?n[2]:label,v,t,rem});
 });
 const gNum=goals==null?'—':goals,gr=parseInt(growth,10),grTone=isNaN(gr)?'grey':gr>0?'green':gr<0?'red':'blue';
 const memN=parseInt(members,10),memTone=isNaN(memN)?'grey':memN>=20?'green':memN>=8?'blue':'gold';
 const ringTone=goals==null?TONE.grey:goals>=9?TONE.gold:goals>=5?TONE.green:TONE.cyan;
 const nx=next(goals,memN,gr);/* recognition path drawn by track() */
 const card=`<div class="v697-card" style="--v697-ring:${ringTone}">
  <div class="v697-ring-wrap">${ring(goals)}<div class="v697-ring-t"><b>${H(gNum)}</b><small>of 10 goals</small></div></div>
  <div class="v697-side">
   <div class="v697-tiles">
    <div class="v697-tile" style="--tone:${TONE[memTone]}">${ic('people',memTone)}<div><span>Members</span><strong>${H(members)}</strong></div></div>
    <div class="v697-tile" style="--tone:${TONE[grTone]}">${ic(gr<0?'down':'up',grTone)}<div><span>Net growth</span><strong>${H(isNaN(gr)?growth:(gr>0?'+'+gr:gr))}</strong></div></div>
   </div>
   ${track(goals,memN>=20||gr>=5,memN)}
   ${nx?`<p class="v697-next">${ic('trophy','gold')}<span>${nx}</span></p>`:''}
   ${report?`<p class="v697-report">${H(report.replace(/^Official report/,'Report').replace(/ reporting period/,'').replace(/(\d{1,2} \w{3}) \d{4}/,'$1'))}</p>`:''}
  </div></div>`;
 const sec=groups.map(g=>{const [k,t]=GROUP[g.name.toLowerCase()]||['doc','blue'];const met=g.rows.filter(r=>r.v!=null&&r.v>=r.t).length;
  return `<div class="v697-sec" style="--tone:${TONE[t]}">${ic(k,t)}<b>${H(g.name)}</b><small>${met} of ${g.rows.length} met</small></div><div class="v697-list">${g.rows.map(r=>{
   const done=r.v!=null&&r.v>=r.t,part=!done&&r.v>0,st=done?'met':part?'part':'none',pc=r.t?Math.min(100,Math.round((r.v||0)/r.t*100)):0;
   const badge=done?ic('check','green','v697-st'):`<i class="v697-st v697-num ${st}" aria-hidden="true">${H(r.no.toUpperCase())}</i>`;
   return `<div class="v697-row ${st}" data-v697-row="${H(r.no.toUpperCase())}">${badge}<div class="v697-main"><b>${H(r.label)}</b>${pips(r.v,r.t)}</div><div class="v697-val"><b>${r.v==null?'—':r.v}/${r.t}</b><small>${H(r.rem)}</small></div></div>`;}).join('')}</div>`;}).join('');
 const wrap=document.createElement('div');wrap.className='v697';
 wrap.innerHTML=card+`<div class="v697-sec v697-sec-top" style="--tone:${TONE.gold}">${ic('trophy','gold')}<b>The 10 goals</b><small>tap a goal for its detail</small></div>`+medals(groups.flatMap(g=>g.rows))+sec+(foot?`<p class="v697-foot">${H(foot)}</p>`:'')+(link?`<a class="v697-link" href="${H(link.getAttribute('href'))}" target="_blank" rel="noopener">${ic('ext','blue')}Open official Club Status</a>`:'');
 if(compare){compare.classList.add('v697-compare');wrap.appendChild(compare);}
 content.replaceChildren(wrap);
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-v697-go]');if(!b)return;const k=String(b.dataset.v697Go||'').toUpperCase();const d=document.getElementById('dcpDetailDialog');const row=d&&d.querySelector(`[data-v697-row="${k}"]`);if(!row)return;row.scrollIntoView({behavior:'smooth',block:'center'});row.classList.remove('flash');void row.offsetWidth;row.classList.add('flash');});
function hook(){const c=document.querySelector('#dcpDetailDialog .dcp-detail-content');if(!c||c.__v697)return !!c;c.__v697=true;
 new MutationObserver(()=>redraw(c)).observe(c,{childList:true});redraw(c);return true;}
/* the dialog is created on first open */
new MutationObserver(()=>hook()).observe(document.body||document.documentElement,{childList:true});
hook();
})();
