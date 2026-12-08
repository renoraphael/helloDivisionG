/* v694 (owner request 9 December 2026): club profile tiles get icons and colour coding (performance, standing,
   CSP, officers, membership eligibility). Current members, Mar 27 secured and Sep 27 secured open the members
   behind them (window.hdgV682.clubMembers). The profile markup is left as it is; tiles are decorated when shown. */
(function(){
'use strict';
if(window.__hdgV694)return;window.__hdgV694=true;
const P={
 people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.9.3 5 2.6 5 5.8"/>',
 cycle:'<path d="M20 11a8 8 0 0 0-14.6-4.5M4 4v3h3M4 13a8 8 0 0 0 14.6 4.5M20 20v-3h-3"/>',
 calendar:'<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M8.5 14.5l2.2 2.2 4.8-4.7"/>',
 trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3.5 3.5 0 0 0 3.6 4M16 6h3.5a3.5 3.5 0 0 1-3.6 4M12 13v4M8.5 20h7M10 17h4"/>',
 shield:'<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
 warn:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
 doc:'<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/>',
 flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
 crown:'<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
 book:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
 plus:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M18 8v6M15 11h6"/>',
 mega:'<path d="M3 10v4h4l8 5V5L7 10zM18 9a4 4 0 0 1 0 6"/>',
 pen:'<path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3"/>',
 coin:'<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.2c-.6-.8-1.5-1.2-2.6-1.2-1.6 0-2.6.8-2.6 2s1 1.7 2.7 2c1.7.3 2.8.8 2.8 2.1s-1.1 2.1-2.8 2.1c-1.2 0-2.2-.5-2.8-1.3M12 6.5v11"/>',
 gavel:'<path d="M13 4l7 7M10 7l7 7M11.5 5.5l-4 4 7 7 4-4M8 12L3 17l2 2 5-5"/>',
 star:'<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8-4.3-4.1 5.9-.9z"/>',
 globe:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.4 3.5 5.2 3.5 8.5s-1.2 6.1-3.5 8.5c-2.3-2.4-3.5-5.2-3.5-8.5S9.7 5.9 12 3.5z"/>',
 lock:'<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'};
const icon=k=>`<i class="v694-ic" aria-hidden="true"><svg viewBox="0 0 24 24">${P[k]||P.star}</svg></i>`;
const lab=el=>String((el.querySelector('span')||{}).textContent||'').trim().toLowerCase();
const val=el=>String((el.querySelector('strong')||{}).textContent||'').trim();
function tone(el,t,k){el.classList.add('v694t','t-'+t);if(!el.querySelector(':scope>.v694-ic'))el.insertAdjacentHTML('afterbegin',icon(k));}
const ROLES=[[/president|ketua/i,'gold','crown'],[/education/i,'cyan','book'],[/membership/i,'green','plus'],[/public relations|\bpr\b/i,'violet','mega'],[/secretary/i,'blue','pen'],[/treasurer/i,'green','coin'],[/sergeant|saa/i,'red','gavel']];
function pct(text){const m=String(text).match(/(\d+)\s*\/\s*(\d+)/);return m&&+m[2]?(+m[1])/(+m[2]):null;}
function decorate(root){
 const dcp=root.querySelector('[data-dcp-detail]');const no=dcp?dcp.dataset.dcpDetail:'';
 root.querySelectorAll('.clubx-metric').forEach(el=>{
  if(el.dataset.v694)return;el.dataset.v694='1';const L=lab(el);
  if(L.startsWith('current members'))tone(el,'cyan','people');
  else if(L.startsWith('mar 27')){const r=pct(val(el));tone(el,r==null?'blue':r>=1?'green':r>=.75?'gold':'red','cycle');}
  else if(L.startsWith('sep 27'))tone(el,'cyan','calendar');
  else if(L.startsWith('dcp'))tone(el,'gold','trophy');
  else return;
  const focus=L.startsWith('current')?'current':L.startsWith('mar 27')?'mar':L.startsWith('sep 27')?'sep':'';
  if(focus&&no&&window.hdgV682&&window.hdgV682.clubMembers){
   el.classList.add('v694-go');el.dataset.v694Members=focus;el.dataset.v694Club=no;el.setAttribute('role','button');el.tabIndex=0;
   el.setAttribute('aria-label',`${L}: show the members behind this number`);el.insertAdjacentHTML('beforeend','<em class="v694-more" aria-hidden="true">See members ›</em>');
  }
 });
 root.querySelectorAll('.clubx-statuses>div').forEach(el=>{
  if(el.dataset.v694)return;el.dataset.v694='1';const L=lab(el),V=val(el).toLowerCase();
  if(L==='standing')tone(el,/risk|suspen/.test(V)?'red':/recover/.test(V)?'gold':'green',/risk|suspen/.test(V)?'warn':'shield');
  else if(L==='csp')tone(el,/confirm|credit|submitted|done/.test(V)?'green':/not|no |missing/.test(V)?'red':'gold','doc');
  else if(L==='chartered')tone(el,'blue','flag');
 });
 root.querySelectorAll('.clubx-leader').forEach(el=>{
  if(el.dataset.v694)return;el.dataset.v694='1';const L=lab(el);
  if(L==='membership eligibility'){const open=/open|not specified|^$/i.test(val(el));tone(el,open?'green':'gold',open?'globe':'lock');if(open)el.querySelector('strong').textContent='Open to all';return;}
  if(L==='leadership'){tone(el,'blue','people');return;}
  const r=ROLES.find(([re])=>re.test(L));tone(el,r?r[1]:'blue',r?r[2]:'star');
 });
}
function scan(){document.querySelectorAll('.clubx-metrics').forEach(m=>{const root=m.closest('.clubx-columns')||m.parentElement;if(root)decorate(root);});}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-v694-members]');if(!t)return;e.preventDefault();e.stopPropagation();window.hdgV682.clubMembers(t.dataset.v694Club,t.dataset.v694Members);},true);
document.addEventListener('keydown',e=>{const t=e.target;if((e.key==='Enter'||e.key===' ')&&t&&t.dataset&&t.dataset.v694Members){e.preventDefault();window.hdgV682.clubMembers(t.dataset.v694Club,t.dataset.v694Members);}});
let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;try{scan();}catch(err){console.warn('v694 tiles',err);}});}).observe(document.documentElement,{childList:true,subtree:true});
scan();
})();
