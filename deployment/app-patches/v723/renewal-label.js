/* v723 (owner feedback): in "Renewed until Mar 2027" the month is the headline. The month stays the label's own text, so
   every theme styles it like the other tile labels; "Renewed until" becomes a small light caption inside it. The label
   still reads the same, so everything that matches on it works. Headings, table headers and options are left alone. */
(function(){
'use strict';
if(window.__hdgV723)return;window.__hdgV723=true;
const RE=/^\s*renewed until (mar|sep) 2027\s*$/i,SKIP=/^(TH|H1|H2|H3|H4|OPTION|TITLE|SCRIPT|STYLE|TEXTAREA|text|tspan)$/;
// inline and important: the themes force a type size on every element, which no style sheet rule outranks
const CAPTION={display:'inline','white-space':'nowrap','font-size':'max(.8em, min(1em, 7.5px))','font-weight':'400','font-style':'normal',
 'text-transform':'none','letter-spacing':'0',color:'inherit','line-height':'inherit',opacity:'.78',margin:'0',padding:'0',background:'none'};
function split(node){
 const el=node.parentElement,m=el&&node.nodeValue.match(RE);
 if(!m||SKIP.test(el.tagName)||el.childNodes.length!==1||el.closest('th,h1,h2,h3,h4,svg,.v723-cap'))return;
 const cap=document.createElement('i');cap.className='v723-cap';cap.textContent='Renewed until';
 Object.entries(CAPTION).forEach(([k,v])=>cap.style.setProperty(k,v,'important'));
 // a space the line can break at, then the month held together on one line
 node.nodeValue=' '+m[1].charAt(0).toUpperCase()+m[1].slice(1).toLowerCase()+' 2027';
 el.insertBefore(cap,node);
}
function walk(root){
 if(root.nodeType===3){split(root);return;}
 if(root.nodeType!==1||!/renewed until/i.test(root.textContent))return;
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),found=[];
 while(w.nextNode())if(RE.test(w.currentNode.nodeValue))found.push(w.currentNode);
 found.forEach(split);
}
new MutationObserver(list=>{for(const r of list){if(r.type==='characterData')split(r.target);else r.addedNodes.forEach(walk);}})
 .observe(document.documentElement,{childList:true,subtree:true,characterData:true});
walk(document.body);
})();
