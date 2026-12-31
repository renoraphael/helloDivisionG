/* v778: in-app replacements for the browser's alert(), confirm() and prompt().

   hdgNotice(text)                      a toast for a plain notice
   hdgAlert(text, o)                    a dialog with one OK, for an error or something to act on
   await hdgAsk(text, o)                true or false, for code that can wait
   await hdgAskText(text, value, o)     the typed text, or null
   hdgSure(text, again, o)              for code that cannot wait: false now, the dialog opens, and on yes
                                        `again` runs the same action once more, when hdgSure returns true
   hdgText(text, value, again, o)       the same for a typed answer: null now, the text on the second run

   o: {line, ok, danger}. A text with line breaks gives its first line as the title. */
(function(){
 'use strict';
 const queue=[];let current=null,dlg=null,grants=null,toastTimer=0;
 const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};

 function make(){
  if(dlg)return dlg;
  dlg=node('dialog','hdgask');dlg.id='hdgAsk';dlg.setAttribute('aria-labelledby','hdgAskTitle');dlg.setAttribute('aria-describedby','hdgAskLine');
  const form=node('form','hdgask-box');form.noValidate=true;
  const title=node('h2');title.id='hdgAskTitle';
  const line=node('p','hdgask-line');line.id='hdgAskLine';
  const field=node('input','hdgask-field');field.type='text';field.autocomplete='off';field.setAttribute('aria-labelledby','hdgAskTitle');
  const foot=node('div','hdgask-foot');
  const no=node('button','ds-btn ds-m ds-quiet','Cancel');no.type='button';no.dataset.ask='no';
  const yes=node('button','ds-btn ds-m ds-pri');yes.type='submit';yes.dataset.ask='yes';
  foot.append(no,yes);form.append(title,line,field,foot);dlg.append(form);
  form.addEventListener('submit',e=>{e.preventDefault();finish(true);});
  no.addEventListener('click',()=>finish(false));
  dlg.addEventListener('cancel',e=>{e.preventDefault();finish(false);});
  dlg.addEventListener('close',()=>{if(!dlg.open)finish(false);});
  /* the app's own document handlers (close a menu, close a sheet) must not react to the answer */
  for(const type of ['click','keydown','keyup','pointerdown','input','change','submit'])dlg.addEventListener(type,e=>e.stopPropagation());
  dlg.addEventListener('pointerdown',e=>{if(e.target===dlg&&current&&current.kind!=='text')finish(false);});
  return dlg;
 }
 function show(){
  if(current||!queue.length)return;
  if(!document.body){setTimeout(show,50);return;}
  make();
  if(!dlg.isConnected)document.body.append(dlg);
  current=queue.shift();
  const q=current,o=q.options||{};
  const [first,...rest]=String(q.text).split('\n');
  const line=[rest.join('\n').trim(),o.line||''].filter(Boolean).join('\n\n');
  dlg.querySelector('h2').textContent=first;
  const p=dlg.querySelector('.hdgask-line');p.textContent=line;p.hidden=!line;
  const field=dlg.querySelector('.hdgask-field');field.hidden=q.kind!=='text';field.value=q.kind==='text'?String(q.value??''):'';
  const no=dlg.querySelector('[data-ask=no]'),yes=dlg.querySelector('[data-ask=yes]');
  no.hidden=q.kind==='alert';
  yes.textContent=o.ok||'OK';
  yes.classList.toggle('ds-danger',!!o.danger);yes.classList.toggle('ds-pri',!o.danger);
  dlg.dataset.kind=q.kind;
  dlg.showModal();
  if(q.kind==='text'){field.focus();field.select();}
  else (q.kind==='alert'?yes:no).focus();
 }
 function finish(yes){
  const q=current;if(!q)return;
  current=null;
  const text=dlg.querySelector('.hdgask-field').value;
  if(dlg.open)dlg.close();
  q.done(q.kind==='text'?(yes?text:null):yes);
  show();
 }
 function ask(kind,text,value,options){
  return new Promise(done=>{queue.push({kind,text,value,options,done});show();});
 }
 const pending=text=>(current&&current.text===text)||queue.some(q=>q.text===text);

 window.hdgAsk=(text,o)=>ask('confirm',text,null,o);
 window.hdgAskText=(text,value,o)=>ask('text',text,value,o);
 window.hdgAlert=(text,o)=>{if(!pending(String(text)))ask('alert',String(text),null,o);};

 function replay(answers,again){
  const before=grants;grants=answers;
  try{again();}finally{grants=before;}
 }
 window.hdgSure=(text,again,o)=>{
  if(grants&&grants.has(text))return true;
  if(pending(text))return false;
  const answers=new Map(grants||[]);
  ask('confirm',text,null,o).then(yes=>{if(yes){answers.set(text,true);replay(answers,again);}});
  return false;
 };
 window.hdgText=(text,value,again,o)=>{
  if(grants&&grants.has(text))return grants.get(text);
  if(pending(text))return null;
  const answers=new Map(grants||[]);
  ask('text',text,value,o).then(typed=>{if(typed!==null){answers.set(text,typed);replay(answers,again);}});
  return null;
 };

 window.hdgNotice=text=>{
  if(!document.body){setTimeout(()=>window.hdgNotice(text),50);return;}
  let t=document.getElementById('hdgToast');
  if(!t){t=node('div','hdgtoast');t.id='hdgToast';t.setAttribute('role','status');t.popover='manual';}
  if(!t.isConnected)document.body.append(t);
  t.textContent=String(text);
  /* shown again each time, so that it sits above a sheet that opened since */
  try{if(t.matches(':popover-open'))t.hidePopover();t.showPopover();}catch(_){t.classList.add('nopop');}
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{try{t.hidePopover();}catch(_){}t.classList.remove('nopop');},Math.min(8000,2600+45*String(text).length));
 };
})();
