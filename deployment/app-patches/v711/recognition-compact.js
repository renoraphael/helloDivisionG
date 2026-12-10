/* v711: compact "Recognition Progress" on Overview. The v676 cards are decorated, not recalculated: shorter wording, short
   dates, a one-line lock reason (the full sentence stays as tooltip and opens on click), and the legend in the title line. */
(function(){
'use strict';
if(window.__hdgV711)return;window.__hdgV711=true;
const $=id=>document.getElementById(id);
const set=(el,text)=>{if(el&&el.textContent!==text)el.textContent=text;};
const shortDate=s=>s.replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) 20(\d\d)\b/g,'$1 $2');
const LABEL={'Distinguished clubs':'Distinguished','Club visits · Round 1':'Visits R1','Club visits · Round 2':'Visits R2'};

function lockLine(p){
 const full=p.textContent.replace(/^\s*🔒\s*/,'').trim();
 const m=full.match(/^(.+?) out of reach this year\.\s*(.+?)\.?$/);
 let short=full;
 if(m){const reason=m[2].replace(/\s*\([^)]*Success Plan[^)]*\)/,'').replace(/^(?:Select|President's|Distinguished) needs/,'needs').replace(/;\s*/,', ');short=`${m[1]}: out of reach, ${reason}.`;}
 p.dataset.full=full;p.dataset.short=short;p.title=full;
 p.textContent='🔒 '+short;
 if(short!==full){p.setAttribute('role','button');p.tabIndex=0;p.setAttribute('aria-expanded','false');}
}
function card(c){
 if(c.dataset.v711)return;c.dataset.v711='1';
 const id=c.querySelector('.v676-id');
 if(id){
  const name=id.querySelector('strong'),sub=id.querySelector('span:not(.v676-csp)'),csp=id.querySelector('.v676-csp');
  if(name)set(name,name.textContent.replace(/^Area /,''));
  if(sub)set(sub,sub.textContent.replace(/^Base (\d+) clubs?$/,'$1 clubs').replace(/^(\d+) base clubs?$/,'$1 clubs'));
  if(csp){const n=parseInt(csp.textContent,10);if(n){csp.title=`${n} missed the Club Success Plan deadline`;set(csp,`${n} missed CSP`);}}
 }
 const head=c.querySelector('.v676-target-head');
 if(head){
  const b=head.querySelector('b'),s=head.querySelector('span');
  if(b)set(b,b.textContent.replace(/^Next target: /,'Next: '));
  if(s)set(s,s.textContent.replace(/(\d+) of \d+ requirements to go/,'$1 left').replace('All requirements met','All met').replace(/^(.*?) · (\d+% ready)$/,'$2 · $1'));
 }
 c.querySelectorAll('.v676-step').forEach(st=>{const name=st.querySelector('b'),state=st.querySelector('small');if(name&&state)st.setAttribute('aria-label',`${name.textContent}: ${state.textContent}`);});
 c.querySelectorAll('.v676-req').forEach(r=>{
  const label=r.querySelector('.v676-req-label'),count=r.querySelector('.v676-req-count'),ok=r.querySelector('.v676-ok'),gap=r.querySelector('.v676-gap');
  if(label&&LABEL[label.textContent])set(label,LABEL[label.textContent]);
  if(count){const have=count.querySelector('b'),need=count.textContent.split('/')[1];if(have&&need)count.innerHTML=`<b>${have.textContent}</b>/${need.trim().replace(/\D/g,'')}`;}
  if(ok){ok.setAttribute('aria-label','Done');set(ok,'✓');}
  if(gap)set(gap,shortDate(gap.textContent));
  const h=r.querySelector('.v676-req-count b');if(h&&h.textContent.trim()==='0')r.classList.add('is-zero');
 });
 const out=c.querySelector('.v676-out');if(out)lockLine(out);
}
function header(card0){
 const title=card0.previousElementSibling;if(!title||!title.classList.contains('section-title'))return;
 title.classList.add('v711-title');
 const sub=title.querySelector(':scope>.small');set(sub,'How close each area is to the next award');
 if(!$('v711Legend')){const l=document.createElement('div');l.id='v711Legend';l.innerHTML='<span><b class="t-green">✓</b> achieved</span><span><b class="t-gold">●</b> next</span><span><b>○</b> later</span><span><b>🔒</b> out of reach</span>';title.appendChild(l);}
}
function build(){
 try{
  const root=$('recognitionUnifiedPlanner');if(!root||!root.querySelector('.v676-card'))return;
  root.classList.add('v711');header(root.closest('.recognition-unified-card'));
  root.querySelectorAll('.v676-card').forEach(card);
 }catch(e){console.error('v711');}
}
function toggle(p){const open=p.getAttribute('aria-expanded')!=='true';p.setAttribute('aria-expanded',String(open));p.textContent='🔒 '+(open?p.dataset.full:p.dataset.short);}
document.addEventListener('click',e=>{const p=e.target.closest&&e.target.closest('#recognitionUnifiedPlanner .v676-out[role="button"]');if(p)toggle(p);});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('#recognitionUnifiedPlanner .v676-out[role="button"]')){e.preventDefault();toggle(e.target);}});
function boot(){
 build();
 const el=$('recognitionUnifiedPlanner');if(el&&!el._v711){el._v711=true;new MutationObserver(build).observe(el,{childList:true});}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(boot,0));else boot();
window.addEventListener('hashchange',()=>setTimeout(boot,60));
})();
