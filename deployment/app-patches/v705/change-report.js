/* v705: "What changed" report after a Members list or Officers list import.
   The existing import functions are wrapped, not rewritten: a deep copy of the records is taken just before, the same
   records are compared just after, and a sheet opens with the result. The last report per list is kept in this browser
   only (localStorage, never in the synced database) so it can be reopened. Member data is never written to the console. */
(function(){
'use strict';
if(window.__hdgV705)return;window.__hdgV705=true;
const $=id=>document.getElementById(id);
const KEY={members:'hdgV705LastReport_members',officers:'hdgV705LastReport_officers'};
const TITLE={members:'Members list',officers:'Officers list'};
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const noZero=s=>String(s||'').trim().replace(/^0+(?=\d)/,'');
const clone=a=>JSON.parse(JSON.stringify(a||[]));
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const CATS={
 members:[['new','New members','green','plus'],['left','Left the file','red','minus'],['moved','Moved club','violet','swap'],['renewed','Renewed','cyan','renew'],['lapsed','Lapsed','gold','clock'],['details','Details changed','blue','edit']],
 officers:[['new','New officers','green','plus'],['left','Left office','red','minus'],['changed','Role changed','violet','swap'],['vacant','Now vacant','gold','clock']]};
const ICON={plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',swap:'<path d="M7 7h11l-3-3M17 17H6l3 3"/>',renew:'<path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5"/>',clock:'<circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 1.8"/>',edit:'<path d="M5 19l1-4L16.5 4.5a2 2 0 0 1 3 3L9 18z"/>',doc:'<path d="M7 3h7l4 4v14H7zM14 3v4h4"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

function pd(s){
 s=String(s||'').trim();if(!s)return null;
 let m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s);if(m)return new Date(+m[1],+m[2]-1,+m[3]);
 m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s);
 if(m){let a=+m[1],b=+m[2];if(a>12){const t=a;a=b;b=t;}return new Date(+m[3],a-1,b);}
 const t=Date.parse(s);return isNaN(t)?null:new Date(t);
}
const my=d=>MON[d.getMonth()]+' '+String(d.getFullYear()).slice(2);
const clubOf=r=>({name:r.clubName||('Club '+noZero(r.clubNumber)),number:noZero(r.clubNumber)});

/* ---------- members ---------- */
function memberDiff(before,after){
 const act=r=>r.active!==false,items=[];
 const bA=before.filter(act),aA=after.filter(act);
 const idOf=r=>norm(r.memberId),nk=r=>norm(r.name)+'|'+norm(r.clubNumber||r.clubName);
 const aById=new Map(),aByName=new Map(),used=new Set(),pairs=[],unB=[];
 aA.forEach(r=>{const i=idOf(r);if(i&&!aById.has(i))aById.set(i,r);const k=nk(r);if(!aByName.has(k))aByName.set(k,r);});
 bA.forEach(b=>{
  let a=null;const i=idOf(b);
  if(i){a=aById.get(i)||null;if(a&&used.has(a))a=null;}
  if(!a){const c=aByName.get(nk(b));if(c&&!used.has(c)&&!(i&&idOf(c)&&idOf(c)!==i))a=c;}
  if(a){used.add(a);pairs.push([b,a]);}else unB.push(b);
 });
 const bAllId=new Set(before.map(idOf).filter(Boolean)),bAllName=new Set(before.map(nk));
 aA.filter(a=>!used.has(a)).forEach(a=>{
  const back=(idOf(a)&&bAllId.has(idOf(a)))||bAllName.has(nk(a));
  items.push({cat:'new',club:clubOf(a),text:esc0(a.name)+(back?' (returning)':'')});
 });
 const afterAll=new Map();after.forEach(r=>{const i=idOf(r);if(i)afterAll.set('i'+i,r);afterAll.set('n'+nk(r),r);});
 unB.forEach(b=>{
  const f=(idOf(b)&&afterAll.get('i'+idOf(b)))||afterAll.get('n'+nk(b));
  const lapsed=f&&f.active===false&&f.lastSeen!==b.lastSeen;
  items.push({cat:lapsed?'lapsed':'left',club:clubOf(b),text:esc0(b.name)+(lapsed?' (in the file, no longer active)':'')});
 });
 const today=new Date();
 pairs.forEach(([b,a])=>{
  const club=clubOf(a),nm=esc0(a.name||b.name);
  if(norm(b.clubNumber||b.clubName)!==norm(a.clubNumber||a.clubName))items.push({cat:'moved',club,text:`${nm}: from ${esc0(b.clubName||noZero(b.clubNumber))}`});
  const db_=pd(b.renewThrough),da=pd(a.renewThrough);let renewed=false;
  if(db_&&da&&da>db_){renewed=true;items.push({cat:'renewed',club,text:`${nm}: ${my(db_)} → ${my(da)}`});}
  else if(String(b.renewThrough||'').trim()!==String(a.renewThrough||'').trim()&&!(da&&da<today&&!(db_&&db_<today)))items.push({cat:'details',club,text:`${nm}: renews through ${esc0(b.renewThrough||'—')} → ${esc0(a.renewThrough||'—')}`});
  if(!renewed&&da&&da<today&&!(db_&&db_<today))items.push({cat:'lapsed',club,text:`${nm}: renewal date passed (${my(da)})`});
  const ch=(label,x,y,ci)=>{const p=String(x||'').trim(),q=String(y||'').trim();if((ci?p.toLowerCase()!==q.toLowerCase():p!==q)&&(p||q))items.push({cat:'details',club,text:`${nm}: ${label} ${p||'—'} → ${q||'—'}`});};
  if(norm(b.name)!==norm(a.name)||String(b.name||'').trim()!==String(a.name||'').trim()){if(String(b.name||'').trim()!==String(a.name||'').trim())items.push({cat:'details',club,text:`Name: ${esc0(b.name)} → ${esc0(a.name)}`});}
  ch('email',b.email,a.email,true);ch('phone',b.phone,a.phone,false);ch('club join date',b.clubJoinDate,a.clubJoinDate,false);
 });
 return items;
}
function esc0(s){return String(s==null?'':s).trim();}   /* raw text; escaped when rendered */

/* ---------- officers ---------- */
function officerDiff(before,after){
 const past=window.officerIsPast||(()=>false),items=[];
 const bC=before.filter(o=>!past(o)),aC=after.filter(o=>!past(o));
 const clubs=new Map();
 const add=(arr,side)=>arr.forEach(o=>{const n=noZero(o.clubNumber)||norm(o.clubName);if(!clubs.has(n))clubs.set(n,{club:clubOf(o),b:[],a:[]});clubs.get(n)[side].push(o);});
 add(bC,'b');add(aC,'a');
 clubs.forEach(c=>{
  const people=side=>{const m=new Map();c[side].forEach(o=>{const k=norm(o.memberId)||'n:'+norm(o.name);if(!m.has(k))m.set(k,{name:esc0(o.name),id:norm(o.memberId),roles:[]});m.get(k).roles.push(esc0(o.role));});return m;};
  const B=people('b'),A=people('a'),pair=new Map();
  B.forEach((p,k)=>{if(A.has(k))pair.set(k,k);});
  const nameA=new Map();A.forEach((p,k)=>{if(!pair.has(k)||![...pair.values()].includes(k))nameA.set(norm(p.name),k);});
  B.forEach((p,k)=>{if(pair.has(k))return;const k2=nameA.get(norm(p.name));if(k2&&![...pair.values()].includes(k2))pair.set(k,k2);});
  const matchedA=new Set(pair.values());
  A.forEach((p,k)=>{if(!matchedA.has(k))p.roles.forEach(r=>items.push({cat:'new',club:c.club,text:`${r}: ${p.name}`}));});
  B.forEach((p,k)=>{if(!pair.has(k))p.roles.forEach(r=>items.push({cat:'left',club:c.club,text:`${p.name} left ${r}`}));});
  pair.forEach((k2,k)=>{const p=B.get(k),q=A.get(k2);const x=p.roles.map(norm).sort().join('|'),y=q.roles.map(norm).sort().join('|');
   if(x!==y)items.push({cat:'changed',club:c.club,text:`${q.name}: ${p.roles.join(' + ')} → ${q.roles.join(' + ')}`});});
  const aRoles=new Set(c.a.map(o=>norm(o.role)));
  [...new Set(c.b.map(o=>esc0(o.role)))].forEach(r=>{if(!aRoles.has(norm(r)))items.push({cat:'vacant',club:c.club,text:`${r} is now vacant`});});
 });
 return items;
}

/* ---------- report object ---------- */
function build(type,items,meta){
 const cats=CATS[type],counts={};cats.forEach(c=>counts[c[0]]=0);
 const by=new Map();
 items.forEach(it=>{counts[it.cat]++;const k=it.club.number+'|'+it.club.name;if(!by.has(k))by.set(k,{name:it.club.name,number:it.club.number,items:[]});by.get(k).items.push({cat:it.cat,text:it.text});});
 const clubs=[...by.values()].sort((a,b)=>a.name.localeCompare(b.name));
 return {type,at:new Date().toISOString(),date:meta.date||'',file:meta.file||'',counts,clubs,total:items.length};
}
function save(rep){try{localStorage.setItem(KEY[rep.type],JSON.stringify(rep));}catch(e){}}
function load(type){try{const s=localStorage.getItem(KEY[type]);return s?JSON.parse(s):null;}catch(e){return null;}}
function prettyDate(s){const d=pd(s);return d?`${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`:'';}

/* ---------- plain text ---------- */
function toText(rep){
 const cats=CATS[rep.type],L=[];
 L.push(`${TITLE[rep.type]} – what changed${rep.date?' ('+prettyDate(rep.date)+')':''}`);
 L.push(cats.map(c=>`${c[1]}: ${rep.counts[c[0]]}`).join(' · '));
 if(!rep.total){L.push('','No changes.');return L.join('\n');}
 const SING={new:rep.type==='members'?'New member':'New officer',left:rep.type==='members'?'Left the file':'Left office',moved:'Moved club',renewed:'Renewed',lapsed:'Lapsed',details:'Details changed',changed:'Role changed',vacant:'Now vacant'};const nm=SING;
 rep.clubs.forEach(c=>{L.push('',`${c.name}${c.number?' ('+c.number+')':''}`);c.items.forEach(i=>L.push(`  - ${nm[i.cat]}: ${i.text}`));});
 return L.join('\n');
}
function copy(text,btn){
 const done=()=>{const o=btn.dataset.l||btn.textContent;btn.dataset.l=o;btn.textContent='Copied';setTimeout(()=>{btn.textContent=o;},1600);};
 const fb=()=>{const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();try{document.execCommand('copy');done();}catch(e){}t.remove();};
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(done,fb);else fb();
}

/* ---------- sheet ---------- */
let lastFocus=null;
function close(){const s=$('v705Sheet');if(s)s.remove();document.removeEventListener('keydown',onKey,true);if(lastFocus&&lastFocus.focus)try{lastFocus.focus();}catch(e){}}
function onKey(e){if(e.key==='Escape'){e.stopPropagation();close();}}
function show(rep){
 close();lastFocus=document.activeElement;
 const cats=CATS[rep.type],meta={};cats.forEach(c=>meta[c[0]]=c);
 const chips=cats.map(c=>`<button type="button" class="v705-chip t-${c[2]}${rep.counts[c[0]]?'':' is-zero'}" data-cat="${c[0]}" aria-pressed="false"><b>${rep.counts[c[0]]}</b><span>${c[1]}</span></button>`).join('');
 const body=rep.total?rep.clubs.map(c=>`<details class="v705-club" open><summary><span class="v705-cn">${esc(c.name)}</span>${c.number?`<small>${esc(c.number)}</small>`:''}<em>${c.items.length}</em><i class="v705-chev" aria-hidden="true"></i></summary><ul>${c.items.map(i=>{const m=meta[i.cat];return `<li class="t-${m[2]}" data-cat="${i.cat}"><i class="v705-ic">${svg(m[3])}</i><span><small>${m[1]}</small>${esc(i.text)}</span></li>`;}).join('')}</ul></details>`).join(''):`<p class="v705-none">No changes found. The file matches what the app already had.</p>`;
 const el=document.createElement('div');el.id='v705Sheet';el.className='v705-back';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','v705T');
 el.innerHTML=`<div class="v705-sheet"><header><div><h2 id="v705T">What changed</h2><p>${esc(TITLE[rep.type])}${rep.date?' · '+esc(prettyDate(rep.date)):''}${rep.file?' · '+esc(rep.file):''}</p></div><button type="button" class="v705-x" data-act="close" aria-label="Close">${svg('x')}</button></header><div class="v705-chips">${chips}</div><div class="v705-body">${body}</div><footer><button type="button" class="v705-btn" data-act="copy">Copy as text</button><button type="button" class="v705-btn v705-pri" data-act="close">Close</button></footer></div>`;
 el.addEventListener('click',e=>{
  if(e.target===el){close();return;}
  const a=e.target.closest('[data-act]');
  if(a){if(a.dataset.act==='close')close();else copy(toText(rep),a);return;}
  const ch=e.target.closest('.v705-chip');
  if(ch){const on=ch.getAttribute('aria-pressed')!=='true';el.querySelectorAll('.v705-chip').forEach(x=>x.setAttribute('aria-pressed','false'));ch.setAttribute('aria-pressed',on?'true':'false');
   el.querySelectorAll('.v705-club li').forEach(li=>{li.hidden=on&&li.dataset.cat!==ch.dataset.cat;});
   el.querySelectorAll('.v705-club').forEach(d=>{d.hidden=on&&![...d.querySelectorAll('li')].some(li=>!li.hidden);});}
 });
 document.body.appendChild(el);document.addEventListener('keydown',onKey,true);
 const f=el.querySelector('.v705-pri');if(f)f.focus();
}

/* ---------- wrap the importers ---------- */
function wrap(fn,type,recs,imports){
 const orig=window[fn];if(typeof orig!=='function'||orig._v705)return;
 const w=function(){
  let snap=null,id0=null;
  try{snap=clone(recs());id0=(imports()[0]||{}).id;}catch(e){snap=null;}
  const r=orig.apply(this,arguments);
  try{
   if(snap){
    const imp=imports()[0]||{};
    if(imp.id&&imp.id!==id0){
     const items=type==='members'?memberDiff(snap,recs()):officerDiff(snap,recs());
     const rep=build(type,items,{date:imp.date,file:imp.source});
     save(rep);
     setTimeout(()=>{try{show(rep);links();}catch(e){console.error('v705 sheet');}},0);
    }
   }
  }catch(e){console.error('v705 report');}
  return r;
 };
 w._v705=true;window[fn]=w;
}
function boot0(){
 wrap('applyMembershipImport','members',()=>db.memberRecords||[],()=>db.membershipImports||[]);
 wrap('applyOfficerImport','officers',()=>db.officerRecords||[],()=>db.officerImports||[]);
}

/* ---------- reopen links ---------- */
function mk(type,cls){
 const rep=load(type);if(!rep)return null;
 const b=document.createElement('button');b.type='button';b.className='v705-link '+(cls||'');b.dataset.t=type;
 b.textContent='Last change report'+(rep.date?' · '+prettyDate(rep.date):'');return b;
}
function links(){
 try{
  [['members','members'],['officers','exco']].forEach(([type,key])=>{
   const rep=load(type),p=$('v699p-'+key);if(!p)return;
   let l=p.querySelector(':scope>.v705-link');
   if(!rep){if(l)l.remove();return;}
   const t='Last change report'+(rep.date?' · '+prettyDate(rep.date):'');
   if(!l){l=mk(type);p.prepend(l);}else if(l.textContent!==t)l.textContent=t;
  });
  const h=$('dataUpdateHistory');
  if(h)h.querySelectorAll('.data-update-row').forEach(row=>{
   if(row.querySelector('.v705-link'))return;
   const tx=row.textContent.toLowerCase();
   const type=/member/.test(tx)?'members':/exco|officer/.test(tx)?'officers':null;
   if(!type||!load(type))return;
   const firstOfType=[...h.querySelectorAll('.data-update-row')].find(r=>{const t=r.textContent.toLowerCase();return type==='members'?/member/.test(t):/exco|officer/.test(t);});
   if(firstOfType!==row)return;
   const main=row.querySelector('.data-update-main')||row;main.appendChild(mk(type,'v705-hist'));
  });
 }catch(e){console.error('v705 links');}
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.v705-link');if(!b)return;e.preventDefault();e.stopPropagation();const r=load(b.dataset.t);if(r)show(r);},true);

function boot(){
 boot0();links();
 const hub=$('data-hub');
 if(hub&&!hub._v705){hub._v705=true;let t=0;new MutationObserver(()=>{clearTimeout(t);t=setTimeout(links,80);}).observe(hub,{childList:true,subtree:true});}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
window.addEventListener('hashchange',()=>setTimeout(boot,0));
})();
