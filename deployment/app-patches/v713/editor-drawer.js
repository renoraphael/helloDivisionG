/* v713: on Contest Update and TLI the v663 editor opened as a sibling grid item of the cards, squeezed into one column. It now
   opens in a right-side drawer (full screen on a phone). The same editor node is moved, not copied, so every field, tab and
   button keeps its v663 code; closing it is still v663's own close(), which takes the node back. Other pages are unchanged. */
(function(){
'use strict';
if(window.__hdgV713)return;window.__hdgV713=true;
const IDS=['v663Editor','v663ClubDlg'];
let wrap=null,current=null,opener=null,lastClick=null,page='';
document.addEventListener('click',e=>{if(!wrap||!wrap.contains(e.target))lastClick=e.target.closest&&e.target.closest('button,a,[onclick]')||lastClick;},true);
const closeBtn=()=>current&&current.querySelector('.v663-x');
function make(){
 if(wrap)return wrap;
 wrap=document.createElement('div');wrap.id='v713Drawer';wrap.hidden=true;
 wrap.innerHTML='<div class="v713-back"></div><div class="v713-panel" role="dialog" aria-modal="true"></div>';
 wrap.querySelector('.v713-back').addEventListener('click',()=>{const b=closeBtn();if(b)b.click();});
 document.body.appendChild(wrap);return wrap;
}
function mark(){
 if(!current||!current.__anchorSel)return;
 const t=document.querySelector(current.__anchorSel),card=t&&t.closest('.v663-card');
 if(card&&!card.classList.contains('v663-editing-row')){card.classList.add('v663-editing-row');current.__anchor=card;}
}
function show(d){
 const w=make(),panel=w.querySelector('.v713-panel');
 if(w.hidden){opener=lastClick;const s=d.closest('section');page=s?s.id:'';}
 current=d;panel.setAttribute('aria-labelledby',d.id+'Title');panel.appendChild(d);
 w.hidden=false;document.documentElement.classList.add('v713-open');
 mark();setTimeout(()=>{const b=closeBtn();if(b&&!w.contains(document.activeElement))b.focus();},0);
}
function hide(){
 if(!wrap||wrap.hidden)return;
 wrap.hidden=true;current=null;document.documentElement.classList.remove('v713-open');
 document.querySelectorAll('#contests .v663-editing-row,#tli .v663-editing-row').forEach(c=>c.classList.remove('v663-editing-row'));
 let back=opener;
 if(back&&!document.contains(back)){const oc=back.getAttribute('onclick');back=oc?[...document.querySelectorAll('[onclick]')].find(x=>x.getAttribute('onclick')===oc):null;}
 try{back&&back.focus({preventScroll:true});}catch(_){}
}
function sync(){
 for(const id of IDS){
  const d=document.getElementById(id);
  if(d&&d.__isOpen&&!d.hidden&&d.closest('#contests,#tli')){show(d);return;}
 }
 if(current){if(!current.__isOpen||!wrap.contains(current))hide();else mark();}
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
window.addEventListener('hashchange',()=>{const b=closeBtn();if(b&&location.hash.slice(1)!==page)b.click();});
})();
