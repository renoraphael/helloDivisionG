/* v713: on Contest Update and TLI the v663 editor opened as a sibling grid item of the cards, squeezed into one column. It now
   opens in a right-side drawer (full screen on a phone). The same editor node is moved, not copied, so every field, tab and
   button keeps its v663 code; closing it is still v663's own close(), which takes the node back. Other pages are unchanged.
   v714: it slides in and out. Every close goes through the editor's close(), which is wrapped so the node is only taken back
   after the drawer has left the screen. state: idle > opening > open > closing > idle. */
(function(){
'use strict';
if(window.__hdgV713)return;window.__hdgV713=true;
const IDS=['v663Editor','v663ClubDlg'];
let wrap=null,current=null,opener=null,lastClick=null,page='',state='idle',timer=0,done=null,pending=null;
const FALLBACK=350;
/* run fn once, when the panel has finished moving (or after FALLBACK ms if no transitionend arrives) */
function after(fn){
 clearTimeout(timer);const run=()=>{if(done!==run)return;clearTimeout(timer);done=null;fn();};done=run;
 /* count from the end of the current task: Save redraws the whole page after close(), which must not eat the animation */
 timer=setTimeout(()=>{timer=setTimeout(run,FALLBACK);},0);
}
document.addEventListener('click',e=>{if(!wrap||!wrap.contains(e.target))lastClick=e.target.closest&&e.target.closest('button,a,[onclick]')||lastClick;},true);
const closeBtn=()=>current&&current.querySelector('.v663-x');
function make(){
 if(wrap)return wrap;
 wrap=document.createElement('div');wrap.id='v713Drawer';wrap.hidden=true;
 wrap.innerHTML='<div class="v713-back"></div><div class="v713-panel" role="dialog" aria-modal="true"></div>';
 wrap.querySelector('.v713-back').addEventListener('click',()=>{if(state!=='open')return;const b=closeBtn();if(b)b.click();});
 const panel=wrap.querySelector('.v713-panel');
 panel.addEventListener('transitionend',e=>{
  if(e.target!==panel||!done)return;
  const slides=getComputedStyle(panel).transitionProperty.indexOf('transform')>=0;
  if(e.propertyName===(slides?'transform':'opacity'))done();
 });
 /* while it moves, a second Cancel / Save / Esc does nothing; while it leaves, nothing in it can be pressed */
 const busy=e=>{
  const closing=state==='closing',early=state==='opening'&&(e.type==='click'&&e.target.closest('[data-act]')||e.type==='keydown'&&e.key==='Escape');
  if(closing||early){e.preventDefault();e.stopImmediatePropagation();}
 };
 ['click','submit','keydown'].forEach(t=>wrap.addEventListener(t,busy,true));
 document.body.appendChild(wrap);return wrap;
}
function mark(){
 if(!current||!current.__anchorSel)return;
 const t=document.querySelector(current.__anchorSel),card=t&&t.closest('.v663-card');
 if(card&&!card.classList.contains('v663-editing-row')){card.classList.add('v663-editing-row');current.__anchor=card;}
}
function wrapClose(d){
 if(d.__v714)return;d.__v714=true;
 const close=d.close;d.__v714close=close;
 d.close=function(){
  if(current!==d||!wrap||wrap.hidden)return close.apply(d,arguments);
  if(state==='closing')return;
  d.__isOpen=false;                    /* closed as far as v663 is concerned; the node stays until it has left the screen */
  const panel=wrap.querySelector('.v713-panel');
  if(d.parentElement!==panel)panel.appendChild(d);   /* a redraw just before Delete parks the editor back under its card */
  state='closing';wrap.classList.add('is-closing');wrap.classList.remove('is-open');
  after(finish);
 };
}
function show(d){
 const w=make(),panel=w.querySelector('.v713-panel');
 const fresh=w.hidden;
 if(fresh){opener=lastClick;const sec=d.closest('section');page=sec?sec.id:'';}
 wrapClose(d);current=d;panel.setAttribute('aria-labelledby',d.id+'Title');panel.appendChild(d);
 mark();
 if(!fresh)return;
 state='opening';w.classList.remove('is-open','is-closing');w.hidden=false;document.documentElement.classList.add('v713-open');
 void panel.offsetWidth;               /* the off-screen start position is laid out before the slide begins */
 w.classList.add('is-open');
 after(()=>{state='open';const b=closeBtn();if(b&&!panel.contains(document.activeElement))b.focus({preventScroll:true});});
}
function finish(){
 const d=current;current=null;state='idle';done=null;clearTimeout(timer);
 if(d&&d.__v714close)d.__v714close.call(d);   /* v663 hides the editor and takes the node back */
 if(!wrap||wrap.hidden)return;
 wrap.hidden=true;wrap.classList.remove('is-open','is-closing');document.documentElement.classList.remove('v713-open');
 document.querySelectorAll('#contests .v663-editing-row,#tli .v663-editing-row').forEach(c=>c.classList.remove('v663-editing-row'));
 let back=find(opener);
 try{back&&back.focus({preventScroll:true});}catch(_){}
 const next=find(pending);pending=null;if(next)setTimeout(()=>next.click(),0);
}
function find(el){
 if(!el||document.contains(el))return el;
 const oc=el.getAttribute('onclick');return oc?[...document.querySelectorAll('[onclick]')].find(x=>x.getAttribute('onclick')===oc)||null:null;
}
/* an editor asked for while this one is still leaving is opened once it has gone */
window.addEventListener('click',e=>{
 if(state!=='closing'||!e.target.closest||wrap.contains(e.target))return;
 const b=e.target.closest('#contests button,#tli button');
 if(b){e.preventDefault();e.stopImmediatePropagation();pending=b;}
},true);
function sync(){
 if(state==='closing')return;
 for(const id of IDS){
  const d=document.getElementById(id);
  if(d&&d.__isOpen&&!d.hidden&&d.closest('#contests,#tli')){show(d);return;}
 }
 if(current){if(!current.__isOpen||!wrap.contains(current))finish();else mark();}
}
new MutationObserver(sync).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('keydown',e=>{
 if(!current||!wrap||wrap.hidden)return;
 if(e.key==='Escape'&&!current.contains(e.target)){e.preventDefault();const b=closeBtn();if(b)b.click();return;}
 if(e.key!=='Tab')return;
 const f=[...wrap.querySelectorAll('button,input,select,textarea,a[href],[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled&&x.type!=='hidden'&&x.getClientRects().length);
 if(!f.length)return;
 const first=f[0],last=f[f.length-1],at=document.activeElement;
 if(!wrap.contains(at)){e.preventDefault();first.focus();}
 else if(e.shiftKey&&at===first){e.preventDefault();last.focus();}
 else if(!e.shiftKey&&at===last){e.preventDefault();first.focus();}
},true);
/* leaving the page closes the drawer through the editor's own Cancel, which still asks about unsaved changes */
window.addEventListener('hashchange',()=>{const b=closeBtn();if(b&&state!=='closing'&&location.hash.slice(1)!==page){state='open';b.click();}});
})();
