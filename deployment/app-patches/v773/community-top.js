/* v773: Community gets one top bar: Calendar · Map · Find a club · Recognition · Leaders, then the Area filter
   and WIB / WITA. Screens only; the Area choice is kept in memory and narrows what is shown. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const H=v=>esc(v==null?'':v);
const TABS=[['events','Calendar'],['map','Map'],['district87','Find a club'],['recognition','Recognition'],['council','Leaders']];
const PANELS=new Set(['events','district87','recognition','council']);
window.hdgCmArea=window.hdgCmArea||'';

let top=null;
const seg=(cls,label,items)=>`<div class="ds-seg ${cls}" role="group" aria-label="${label}">${items.map(([v,l])=>`<button type="button" data-v="${H(v)}" aria-pressed="false">${H(l)}</button>`).join('')}</div>`;
function build(){
 const bar=$('hdgTop');if(!bar)return false;
 if(top)return true;
 top=document.createElement('div');top.id='cxTop';top.className='no-print';
 top.innerHTML=seg('cx-tabs','Community sections',TABS)+`<div class="cx-filters">${seg('cx-areas','Area',[['','All areas'],...(db.areas||[]).map(a=>[a.code,a.code])])}${seg('cx-zone','Show times in',[['WIB','WIB'],['WITA','WITA']])}</div>`;
 bar.insertBefore(top,bar.querySelector('.hs-controls'));
 top.addEventListener('click',onClick);
 return true;
}
/* With the top bar on, Month / Week / List sits on the type row and the old zone switch is hidden.
   Without it, both go back where they were. */
let home=null;
function place(on){
 const views=$('cmViews'),row=$('cmTypeRow');
 if(views&&row){
  home=home||{parent:views.parentElement,next:views.nextElementSibling};
  row.classList.toggle('cx-row',on);
  if(on&&views.parentElement!==row)row.insertBefore(views,row.firstChild);
  else if(!on&&views.parentElement===row)home.parent.insertBefore(views,home.next?.parentElement===home.parent?home.next:null);
 }
 $('calendarTimezoneWIB')?.parentElement?.classList.toggle('cx-gone',on);
}
const current=()=>activeCommunityPanel==='events'&&communityEventsView==='map'?'map':activeCommunityPanel;
/* a role that does not have a section keeps not having it */
function allowed(panel){
 const b=document.querySelector(`#community .community-tabs [data-community-panel="${panel==='map'?'events':panel}"]`);
 return !b||(!b.hidden&&b.style.display!=='none');
}
function draw(){
 const tab=current();
 top.querySelectorAll('.cx-tabs button').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.v===tab));b.hidden=!allowed(b.dataset.v);});
 top.querySelectorAll('.cx-areas button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===window.hdgCmArea)));
 const zone=communityDisplayTimezone();
 top.querySelectorAll('.cx-zone button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===zone)));
 /* Recognition and Leaders are not narrowed by Area or time zone, so those switches are not offered there */
 top.querySelector('.cx-filters').hidden=!['events','map','district87'].includes(tab);
}
function sync(){
 /* members and the Area Director home never had these section tabs */
 const on=!$('community').hidden&&!document.body.matches('.mt767,.role-member,.ad-simple')&&PANELS.has(activeCommunityPanel);
 document.body.classList.toggle('cx-on',on);
 if(on&&build()){place(true);draw();}
 else if(!on&&top)place(false);
}
function redraw(){
 window.renderCommunityCalendar?.();window.renderCommunityEvents?.();
 if(typeof renderDistrict87Explorer==='function')renderDistrict87Explorer();
 sync();
}
function onClick(e){
 const b=e.target.closest('button[data-v]');if(!b)return;
 const v=b.dataset.v,group=b.parentElement.classList;
 if(group.contains('cx-areas')){window.hdgCmArea=v;redraw();}
 else if(group.contains('cx-zone')){setCommunityTimezone(v);sync();}
 else{
  showCommunityPanel(v==='map'?'events':v);
  if(v==='map')setCommunityEventsView('map');
  else if(v==='events'&&communityEventsView==='map')setCommunityEventsView('calendar');
  sync();
 }
}
/* the map keeps its own drawing; pins and names outside the chosen Area are hidden */
const drawMap=window.renderDivisionMap;
window.renderDivisionMap=function(){
 const out=drawMap.apply(this,arguments);
 try{
  const host=$('communityDivisionMap'),area=window.hdgCmArea;
  const clubs=calendarScopedClubsForRole(),inArea=clubs.filter(c=>!area||c.area===area);
  const keys=new Set(inArea.map(c=>dmapPlace(c).key)),numbers=new Set(inArea.map(c=>String(c.number)));
  host.querySelectorAll('.dmap-pin').forEach(p=>p.classList.toggle('cx-gone',!!area&&!keys.has(p.dataset.dkey)));
  host.querySelectorAll('.dmap-club,.cm-online button').forEach(b=>{
   const no=(b.dataset.v||(b.getAttribute('onclick')||'').match(/'(\d+)'/)?.[1]||'');
   b.classList.toggle('cx-gone',!!area&&!!no&&!numbers.has(String(no)));
  });
 }catch(e){console.warn('v773 map',e);}
 return out;
};
const show=window.showCommunityPanel;
window.showCommunityPanel=function(){const out=show.apply(this,arguments);sync();return out;};
let queued=false;
const later=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;sync();});};
new MutationObserver(later).observe($('community'),{attributes:true,attributeFilter:['hidden']});
new MutationObserver(later).observe(document.body,{attributes:true,attributeFilter:['class']});
later();
})();
