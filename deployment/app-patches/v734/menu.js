/* v734: the toolbar presentation button asks which deck to open (leaders); Area Directors still open their one deck directly. */
(function(){
 const btn=document.getElementById('presBtn');if(!btn)return;
 let menu=null;
 const isAD=()=>{try{return activeDashboardUser().role==='area-director';}catch(e){return false;}};
 const items=()=>menu?[...menu.querySelectorAll('[role=menuitem]')]:[];
 function place(){
  const r=btn.getBoundingClientRect(),w=Math.min(270,innerWidth-16),left=Math.min(Math.max(8,r.right-w),innerWidth-w-8);
  [['position','fixed'],['width',w+'px'],['left',left+'px'],['top',(r.bottom+8)+'px'],['right','auto']].forEach(([k,v])=>menu.style.setProperty(k,v,'important'));
 }
 function build(){
  menu=document.createElement('div');menu.id='presMenu';menu.className='toolbar-menu present-menu';menu.setAttribute('role','menu');menu.setAttribute('aria-label','Presentation');menu.hidden=true;
  menu.innerHTML='<button type="button" role="menuitem" data-deck="situation"><strong>Situation report</strong><span>Where Division G stands: renewals, clubs and what needs attention</span></button><button type="button" role="menuitem" data-deck="training"><strong>District Officer Training</strong><span>Introduce Division G: map, clubs, team and key dates</span></button>';
  document.body.appendChild(menu);
  menu.addEventListener('click',e=>{const b=e.target.closest('[data-deck]');if(!b)return;close(false);hdgStartDeck(b.dataset.deck);});
  menu.addEventListener('keydown',e=>{
   const list=items(),i=list.indexOf(document.activeElement);let n=-1;
   if(e.key==='ArrowDown')n=(i+1)%list.length;else if(e.key==='ArrowUp')n=(i-1+list.length)%list.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=list.length-1;
   if(n>=0){e.preventDefault();list[n].focus();}
  });
  menu.addEventListener('focusout',e=>{if(e.relatedTarget&&!menu.contains(e.relatedTarget)&&e.relatedTarget!==btn)close(false);});
 }
 function open(){
  if(!menu)build();
  menu.hidden=false;place();btn.setAttribute('aria-expanded','true');
  const f=items()[0];if(f)f.focus({preventScroll:true});
 }
 function close(refocus){
  if(!menu||menu.hidden)return;
  menu.hidden=true;btn.setAttribute('aria-expanded','false');
  if(refocus)btn.focus({preventScroll:true});
 }
 window.hdgPresentButton=function(){
  if(isAD()){openPresentation();return;}
  menu&&!menu.hidden?close(true):open();
 };
 btn.addEventListener('keydown',e=>{if(e.key==='ArrowDown'&&!isAD()){e.preventDefault();if(!menu||menu.hidden)open();}});
 document.addEventListener('click',e=>{if(menu&&!menu.hidden&&!menu.contains(e.target)&&!btn.contains(e.target))close(false);},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu&&!menu.hidden){e.preventDefault();e.stopPropagation();close(true);}},true);
 window.addEventListener('resize',()=>{if(menu&&!menu.hidden)place();});
 /* the menu is fixed to the screen, so it closes rather than float away from the button when the page scrolls */
 window.addEventListener('scroll',()=>{if(menu&&!menu.hidden)close(false);},true);
})();
