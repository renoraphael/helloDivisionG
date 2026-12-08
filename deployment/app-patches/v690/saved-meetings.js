/* v690 (owner request 9 December 2026): Saved meetings strip from the iPhone app, above the Agenda's Club /
   Meeting dropdowns. Club chips (All clubs + each club with saved meetings, in the club's calendar colours)
   and one date card per saved meeting, newest first. A card opens that meeting through
   selectCommunityAgendaMeeting, so Slides, TTM Tool and Posters follow as they do with the dropdown. */
(function(){
'use strict';
if(window.__v690SavedMeetings)return;window.__v690SavedMeetings=true;
let filter='all',lastSig='';
const E=v=>typeof esc==='function'?esc(v):String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const N=v=>String(v||'').replace(/\D/g,'').replace(/^0+/,'');
const DOW=['SUN','MON','TUE','WED','THU','FRI','SAT'],MON=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
function store(){try{return typeof agendaStore==='function'?agendaStore():[];}catch(_){return [];}}
function clubOf(num){try{return (db.clubs||[]).find(c=>N(c.number)===N(num))||null;}catch(_){return null;}}
function brand(num,fallbackName){
 const c=clubOf(num);let p={};try{p=c&&typeof publicClubProfile==='function'?publicClubProfile(c)||{}:{};}catch(_){}
 const b=p.calendarBrand||{};
 const name=b.shortName||p.calendarShortName||p.posterCode||String((c&&c.name)||fallbackName||'Club').replace(/\btoastmasters\b/ig,'').replace(/\bclub\b/ig,'').replace(/\s+/g,' ').trim()||'Club';
 const hex=v=>/^[0-9a-f]{6}$/i.test(String(v||''))?'#'+v:'';
 return {name,fill:hex(b.fill)||'rgba(255,255,255,.14)',text:hex(b.text)||'#ffffff'};
}
function parts(date){const m=String(date||'').match(/^(\d{4})-(\d{2})-(\d{2})/);if(!m)return null;const d=new Date(+m[1],+m[2]-1,+m[3]);return {y:+m[1],dow:DOW[d.getDay()],day:+m[3],mon:MON[+m[2]-1],t:d.getTime()};}
function currentId(){try{const r=typeof communityAgendaCurrentRecord==='function'?communityAgendaCurrentRecord():null;return r&&r.id||'';}catch(_){return '';}}
function records(){
 return store().filter(r=>r&&r.id&&parts(r.meetingDate)).sort((a,b)=>String(b.meetingDate).localeCompare(String(a.meetingDate))||String(a.clubName||'').localeCompare(String(b.clubName||'')));
}
function html(){
 const all=records();
 if(!all.length)return '';
 const clubs=[];const seen=new Set();
 all.forEach(r=>{const k=N(r.clubNumber)||r.clubName;if(!seen.has(k)){seen.add(k);clubs.push({key:k,num:r.clubNumber,b:brand(r.clubNumber,r.clubName)});}});
 clubs.sort((a,b)=>a.b.name.localeCompare(b.b.name));
 if(filter!=='all'&&!seen.has(filter))filter='all';
 const list=filter==='all'?all:all.filter(r=>(N(r.clubNumber)||r.clubName)===filter);
 const today=new Date();today.setHours(0,0,0,0);
 const upcoming=list.filter(r=>parts(r.meetingDate).t>=today.getTime());
 const next=upcoming.length?upcoming[upcoming.length-1].id:'';
 const cur=currentId(),thisYear=today.getFullYear();
 const chip=(key,label,b,on)=>`<button type="button" class="v690-chip${on?' is-on':''}" data-v690-club="${E(key)}"${b?` style="--v690-fill:${E(b.fill)};--v690-ink:${E(b.text)}"`:''} aria-pressed="${on}">${E(label)}</button>`;
 const card=r=>{const p=parts(r.meetingDate),b=brand(r.clubNumber,r.clubName),t=p.t===today.getTime()?'Today':r.id===next?'Next':'';
  return `<button type="button" class="v690-card${r.id===cur?' is-on':''}${p.t<today.getTime()?' is-past':''}" data-v690-id="${E(r.id)}" aria-pressed="${r.id===cur}" title="${E((r.clubName||b.name)+' · '+r.meetingDate)}">
   ${t?`<span class="v690-tag">${t}</span>`:''}<span class="v690-date"><small>${p.dow}</small><b>${p.day}</b><small>${p.mon}${p.y!==thisYear?' '+String(p.y).slice(2):''}</small></span>
   <span class="v690-club" style="--v690-fill:${E(b.fill)};--v690-ink:${E(b.text)}">${E(b.name)}</span></button>`;};
 return `<div class="v690-head"><span class="v690-eyebrow">Saved meetings</span><small>${list.length} meeting${list.length===1?'':'s'}</small></div>
  <div class="v690-chips" role="group" aria-label="Club">${chip('all','All clubs',null,filter==='all')}${clubs.map(c=>chip(c.key,c.b.name,c.b,filter===c.key)).join('')}</div>
  <div class="v690-cards" role="list">${list.map(card).join('')}</div>`;
}
function render(force){
 const bar=document.querySelector('.agenda-workspace-selectorbar');if(!bar)return;
 let box=document.getElementById('v690Saved');
 if(!box){box=document.createElement('div');box.id='v690Saved';box.className='v690-saved';bar.parentNode.insertBefore(box,bar);}
 const all=records(),sig=filter+'|'+currentId()+'|'+all.map(r=>r.id+r.meetingDate+r.clubNumber).join(',');
 if(!force&&sig===lastSig&&box.childElementCount)return;
 lastSig=sig;
 const keep=box.querySelector('.v690-cards')?.scrollLeft||0;
 box.innerHTML=html();box.hidden=!box.innerHTML;
 const cards=box.querySelector('.v690-cards');if(!cards)return;
 const on=cards.querySelector('.v690-card.is-on');
 if(on&&force!=='keep'){cards.scrollLeft=Math.max(0,on.offsetLeft-cards.offsetLeft-12);}else cards.scrollLeft=keep;
}
document.addEventListener('click',e=>{
 const chip=e.target.closest&&e.target.closest('[data-v690-club]');
 if(chip){filter=chip.dataset.v690Club;render(true);const c=document.querySelector('#v690Saved .v690-cards');if(c&&!c.querySelector('.is-on'))c.scrollLeft=0;return;}
 const card=e.target.closest&&e.target.closest('[data-v690-id]');
 if(card&&typeof window.selectCommunityAgendaMeeting==='function'){window.selectCommunityAgendaMeeting(card.dataset.v690Id);render('keep');}
});
/* Redraw after anything that changes the meeting list or the selection. */
['selectCommunityAgendaMeeting','renderCommunityAgendaPrototype'].forEach(n=>{
 const f=window[n];if(typeof f!=='function'||f.__v690)return;
 const w=function(){const r=f.apply(this,arguments);try{render();}catch(err){console.warn('v690',err);}return r;};w.__v690=true;window[n]=w;
});
setInterval(()=>{const bar=document.querySelector('.agenda-workspace-selectorbar');if(bar&&bar.getClientRects().length)render();},2500);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>render(true),{once:true});else render(true);
window.hdgV690={render,records};
})();
