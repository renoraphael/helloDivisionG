// Shared deck catalogue, slide construction, presentation and PowerPoint output.
// This closure lives alongside the existing builders and editable shape renderer.
(function(){
'use strict';
const page=el('presentation-tab'), overlay=el('presentation'), stageEl=el('slides');
const controls=overlay.querySelector('.deckControls'),jump=el('jump777'),banner=el('presentationErrorBanner');
const paths={
 play:'M7 4v16l13-8z', download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',close:'M5 5l14 14M19 5 5 19',
 list:'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12',
 full:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',exit:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
 chart:'M4 4v16h16M9 15v-4m5 4V6m5 9V9',
 people:'M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21a8 7 0 0 1 16 0M18 5q6 3 0 7m1 3q3 1 3 5',
 phone:'M6 3h12v18H6zM11 17h2'
};
const glyph=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const button=(k,label,word='',extra='')=>`<button type="button" class="ds-btn ds-m ${word?'ds-pri':'ds-quiet ds-ico'}" data-command="${k}" title="${E(label)}" aria-label="${E(label)}" ${extra}>${word?`<span class="ds-bub">${glyph(k)}</span>${word}`:glyph(k)}</button>`;
const nav=id=>button('prev','Previous slide')+`<span id="${id}" aria-live="polite"></span>`+button('next','Next slide');
controls.innerHTML=button('list','Choose slide','','aria-controls="jump777" aria-expanded="false"')+nav('presentationCounter')+button('full','Enter fullscreen')+button('close','Close presentation');
const account=()=>activeDashboardUser();
function decks(u=account()){
 if(u.role==='member')return [];
 if(u.role==='area-director')return [{key:'situation',name:`Area ${u.area} update`,desc:`Area ${u.area} clubs, members and priorities`,icon:'chart',build:areaDeck}];
 return [
  {key:'situation',name:'Situation report',desc:'Division G update for the council',icon:'chart',build:divisionDeck},
  {key:'training',name:'District Officer Training',desc:'Division G for District 87 officers',icon:'people',build:trainingDeck},
  {key:'promo',name:'App promo',desc:'One slide about Hello Division G!',icon:'phone',build:trainingDeck}
 ];
}
function assemble(key,area){
 const u=account(),entry=decks(u).find(d=>d.key===key);
 if(!entry)throw Error('This deck is unavailable for this profile.');
 const scoped=area&&u.role!=='area-director';
 const deck=scoped?areaDeck({...u,area,name:''}):entry.build(u),s=stamps();
 const start=key==='promo'?deck.findIndex(d=>d.kind==='promo'):0;
 if(!deck.length||start<0)throw Error('No slides available.');
 const html=/* ORIGINAL_SLIDE_WRAPPER */;
 const fragment=document.createElement('template');
 fragment.innerHTML=html;
 const items=Array.from(fragment.content.children,(slide,i)=>{
  slide.classList.add('active');
  const title=i===0?'Cover':deck[i].kind==='thanks'?'Thank you':slide.querySelector('.v728-kicker,.v728-title')?.textContent|| (deck[i].kind==='promo'?'App promo':`Slide ${i+1}`);
  return {html:slide.outerHTML,title,kind:deck[i].kind};
 });
 return {entry,start,items,html,stamp:s};
}
let key='situation',index=0,preview=null,playing=null,exporting=false,restoreFocus=null,identity='';
let errorTimer;
function fail(error){
 clearTimeout(errorTimer);
 banner.textContent=error.message||'Unable to load presentation.';
 banner.hidden=false;
 errorTimer=setTimeout(()=>banner.hidden=true,8000);
}
function guard(fn){try{return fn();}catch(error){fail(error);}}

// Reuse one set of constructed stylesheets for all isolated 16:9 canvases.

let sheets=null;
function slideSheets(){
 if(sheets)return sheets;
 const walk=rules=>{const out=[];for(const r of rules){
  if(r.selectorText!==undefined||r.appendRule&&r.name!==undefined)out.push(r.cssText); /* style and keyframes rules */
  else if(r.cssRules&&r.conditionText!==undefined){const inner=walk(r.cssRules);if(inner.length)out.push(r.cssText.slice(0,r.cssText.indexOf('{')+1)+inner.join('')+'}');}
  else if(r.cssRules&&r.media){const inner=walk(r.cssRules);if(inner.length)out.push(`@media ${r.media.mediaText}{${inner.join('')}}`);}
 }return out;};
 const text=[];
 for(const s of document.styleSheets){let rules;try{rules=s.cssRules;}catch(_){continue;}text.push(...walk(rules));}
 const app=new CSSStyleSheet();app.replaceSync(text.join('\n'));
 const own=new CSSStyleSheet();own.replaceSync(`:host{display:block;overflow:hidden}
  html,body{display:contents!important}
  #presentation#presentation#presentation{position:absolute!important;inset:0!important;display:block!important;opacity:1!important;visibility:visible!important;padding:0!important;margin:0!important;transform:none!important;width:auto!important;height:auto!important;min-height:0!important;pointer-events:none!important;transition:none!important}
  #slides#slides#slides{position:absolute!important;inset:0!important;height:auto!important;margin:0!important;padding:0!important}
  #slides#slides#slides .slide{display:block!important}
  .v728-page{display:none!important}
  *,*::before,*::after{transition:none!important}`);
 sheets=[app,own];return sheets;
}
function stage(html){
 const h=document.createElement('html'),bd=document.createElement('body');
 for(const [from,to] of [[document.documentElement,h],[document.body,bd]])for(const at of from.attributes)if(at.name==='class'||at.name.startsWith('data-'))to.setAttribute(at.name,at.value);
 bd.innerHTML=`<div id="presentation" class="presentation"><div id="slides">${html}</div></div>`;
 h.appendChild(bd);return h;
}
const frames=new ResizeObserver(list=>list.forEach(e=>{const w=e.target.shadowRoot&&e.target.shadowRoot.getElementById('presentation');if(w&&e.contentRect.width)w.style.setProperty('--v728k',String(e.contentRect.width/1280));}));
/* a still picture: entrance animations jump to their end, repeating ones (the phone's screens) stop on their first screen */
function still(el){
 for(const a of el.getAnimations({subtree:true})){
  try{if(a.effect.getComputedTiming().endTime===Infinity){a.pause();a.currentTime=1500;}else a.finish();}catch(_){}
 }
}
function paint(host,item){
 const shadow=host.shadowRoot||host.attachShadow({mode:'open'});
 shadow.adoptedStyleSheets=slideSheets();
 shadow.replaceChildren(stage(item.html));
 const canvas=shadow.getElementById('presentation');
 canvas.style.setProperty('--v728k',String(host.clientWidth/1280));
 still(canvas);
 frames.observe(host);
}
function clear(box){
 box.querySelectorAll('.deckShot').forEach(host=>frames.unobserve(host));
 box.replaceChildren();
}
const shot='<span class="deckShot" aria-hidden="true"></span>';
const count=n=>n===1?'1 slide':n+' slides';
const time=n=>'about '+Math.max(1,Math.round(n*80/60))+' min';
const phone=matchMedia('(max-width:820px)');
const omitted=new Set();
let detail=false,selection=0,signature='';
function thumbnails(target,items,selected,disabled=new Set()){
 clear(target);
 target.innerHTML=items.map((row,i)=>`<button type="button" data-slide="${i}" aria-pressed="${i===selected}" title="${E(row.title)}" aria-label="Slide ${i+1}, ${E(row.title)}" ${disabled.has(i)?'disabled':''}>${shot}<span>${i+1}</span></button>`).join('');
 target.querySelectorAll('.deckShot').forEach((host,i)=>paint(host,items[i]));
}
function select(i){
 const rows=preview.rows;
 selection=(i+rows.length)%rows.length;
 paint(el('preview777'),rows[selection]);
 el('position777').textContent=`Slide ${selection+1} of ${rows.length}`;
 el('count777').textContent=`${selection+1} / ${rows.length}`;
 page.querySelectorAll('[data-slide]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.slide===selection)));
 page.querySelectorAll('[data-include]').forEach(b=>{
  const k=+b.dataset.include;
  b.classList.toggle('current',selection===k);
  b.setAttribute('aria-checked',String(!omitted.has(k)));
  b.disabled=!omitted.has(k)&&omitted.size===rows.length-1;
  page.querySelector(`[data-slide="${k}"]`).classList.toggle('skipped',omitted.has(k));
 });
}
function catalogue(){
 const choices=decks(),shared=new Map();
 return choices.map(d=>{
  const parent=d.key==='promo'?'training':d.key;
  if(!shared.has(parent))shared.set(parent,assemble(parent));
  const data=shared.get(parent);
  const rows=d.key==='promo'?data.items.filter(row=>row.kind==='promo'):data.items;
  return {...d,rows,n:rows.length};
 });
}
const card=d=>`<button type="button" class="deckRow" data-kind="${d.key}" aria-pressed="${key===d.key}">
 <span class="deckMark ${d.icon}">${glyph(d.icon)}</span>
 <span><b>${E(d.name)}</b><small>${E(d.desc)}</small><span class="deckMeta"><i>${count(d.n)}</i>${d.n>1?`<i>${time(d.n)}</i>`:''}</span></span></button>`;
window.hdgDeckMenuHTML=()=>decks().map(d=>`<button type="button" role="menuitem" data-deck="${d.key}">${E(d.name)}</button>`).join('');
window.hdgDeckThumbs=menu=>guard(()=>{
 const list=catalogue();
 menu.querySelectorAll('[data-deck]').forEach(b=>{
  const entry=list.find(d=>d.key===b.dataset.deck);
  if(!entry||b.querySelector('.deckShot'))return;
  b.insertAdjacentHTML('afterbegin',shot);
  const cover=b.firstElementChild;
  cover.style.cssText='position:relative;display:block;width:84px;aspect-ratio:16/9;overflow:hidden';
  paint(cover,entry.rows[0]);
 });
});
function dataNotice(){
 const raw=latestMembershipSnapshotDate();
 const age=Math.floor((Date.parse(today())-Date.parse(String(raw||'').slice(0,10)))/86400000);
 if(raw&&Number.isFinite(age)&&age<4)return '';
 const msg=!raw||!Number.isFinite(age)?'No dated membership list.':`The membership list is ${age} days old.`;
 return `<p class="deckWarn"><b>${msg}</b> ${account().role==='area-director'?'Ask the Division Director for an update.':'Import a newer list in <a href="#data-hub">Data</a> before presenting.'}</p>`;
}
Object.assign(paths,{canva:'M4 4h16v16H4zM4 10h16M10 10v10',presenter:'M3 4h18v12H3zM12 16v4m-4 0h8M8 9h3m3 0h2'});
function render(force=false){
 const u=account(),who=[u.id,u.role,u.area].join('|');
 if(identity!==who){
  if(playing)close();
  identity=who;key='situation';detail=false;selection=0;omitted.clear();signature='';
 }
 document.body.classList.toggle('workspace777',!page.hidden&&u.role!=='member');
 if(page.hidden||u.role==='member'){omitted.clear();selection=0;detail=false;clear(page);preview=null;signature='';return;}
 const sig=[who,db.updated,document.documentElement.className,phone.matches,key,detail].join('|');
 if(!force&&sig===signature)return;
 const list=catalogue(),ad=list.length===1;
 preview=list.find(x=>x.key===key)||list[0];
 const d=preview;
 const summary=phone.matches&&!ad?'3 decks':ad?`${E(d.name)} · ${count(d.n)} · ${time(d.n)}`:`${list.length} decks · Situation report ${count(list[0].n)} · Training ${count(list[1].n)}`;
 const menu=ad?'':`<aside class="deckBox deckMenu"><h3>Decks</h3>${list.map(card).join('')}</aside>`;
 const tools=`<div class="deckActions">${button('play','Present from the first included slide','Present')}${button('download','Export PowerPoint')}${button('canva','Export for Canva as editable PowerPoint')}</div>`;
 const options=d.n<2?'':`<section class="deckBox"><h3>In this showing</h3><p>Skip slides for this showing only. Exports keep every slide.</p>
 ${d.rows.map((r,i)=>`<button type="button" role="switch" data-include="${i}"><span>${i+1}</span>${E(r.title)}<i></i></button>`).join('')}</section>`;
 clear(page);
 page.innerHTML=`<div class="deckSummary">${summary} · Data snapshot ${E(stamps().snapshot)}</div>
 <div class="deckWorkspace ${ad?'onlyDeck':''} ${detail?'drill':''}">${menu}
 <article class="deckBox deckMain">
  <header>${ad?'':button('prev','Back to decks','','data-back')}<div><h2>${E(d.name)}</h2><small>${E(ad?d.desc:[u.name,u.label].filter(Boolean).join(' · '))}</small></div><small id="position777"></small></header>
  <div id="preview777" class="deckShot" aria-hidden="true"></div>
  <div class="deckStepper">${nav('count777')}<small>Live dashboard data</small></div>
  <div id="thumbs777" class="deckGrid"></div>
 </article>
 <aside class="deckSide">
  <section class="deckBox">${tools}<h3>Data</h3><p>Membership snapshot <b>${E(stamps().snapshot)}</b></p>${dataNotice()}
   <h3>Who sees it</h3><p>${ad?`You, as Area Director of ${E(u.area)}. Division leaders can also open your Area update.`:'Division Director and maintainers. Area Directors see only their own Area update.'}</p>
  </section>${options}
  <section class="deckBox"><h3>Presenter view</h3><p>Open a slide-only window for the projector. See both slides and the clock here.</p>
  <button class="ds-btn ds-m ds-quiet" type="button" data-command="presenter">${glyph('presenter')} Open presenter view</button></section>
 </aside></div>`;
 if(phone.matches)el('thumbs777').before(page.querySelector('.deckActions'));
 if(!phone.matches||ad||detail){
  thumbnails(el('thumbs777'),d.rows,selection);
  select(Math.min(selection,d.n-1));
 }
 signature=sig;
}
function refresh(force=false){guard(()=>render(force));}
window.hdgDeckRefresh=()=>refresh();
new MutationObserver(()=>refresh()).observe(page,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(()=>refresh()).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
phone.addEventListener('change',()=>refresh(true));
page.addEventListener('click',event=>guard(()=>{
 const b=event.target.closest('button');if(!b||exporting)return;
 const cmd=b.dataset.command;
 if(b.hasAttribute('data-back')||b.dataset.kind){
  if(b.dataset.kind&&key!==b.dataset.kind){selection=0;omitted.clear();key=b.dataset.kind;}
  detail=!!b.dataset.kind;render(true);
  if(phone.matches)window.scrollTo(0,0);
 }else if(b.dataset.include!=null){
  const i=Number(b.dataset.include);
  if(!omitted.delete(i)&&omitted.size<preview.n-1)omitted.add(i);
  select(selection);
 }else if(b.dataset.slide!=null)select(+b.dataset.slide);
 else if(cmd==='next'||cmd==='prev')select(selection+(cmd==='next'?1:-1));
 else if(cmd==='play'||cmd==='presenter')start(key,true,cmd==='presenter');
 else if(cmd==='download'||cmd==='canva')exportFile(key,cmd==='canva');
}));

let session=[],presenter=null,clockTimer=null;
const full=()=>document.fullscreenElement===overlay||document.webkitFullscreenElement===overlay;
function fit(){
 if(!playing)return;
 const scale=Math.min(stageEl.clientWidth/1280,stageEl.clientHeight/720);
 overlay.style.setProperty('--v728k',String(scale||1));
}
new ResizeObserver(fit).observe(stageEl);
window.visualViewport?.addEventListener('resize',fit);
function syncFull(){
 const b=controls.querySelector('[data-command=full]');
 b.title=full()?'Exit fullscreen':'Enter fullscreen';
 b.setAttribute('aria-label',b.title);
 b.innerHTML=glyph(full()?'exit':'full');
 fit();
}
document.addEventListener('fullscreenchange',syncFull);
document.addEventListener('webkitfullscreenchange',syncFull);
async function fullscreen(){
 try{
  if(full())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else{
   const request=overlay.requestFullscreen||overlay.webkitRequestFullscreen;
   if(!request)throw Error('Fullscreen is unavailable in this browser.');
   await request.call(overlay);
  }
 }catch(error){fail(error);}
}
function closePresenter(){
 clearInterval(clockTimer);
 if(presenter&&!presenter.closed)presenter.close();
 presenter=null;
 frames.unobserve(el('upNext777'));
 el('presenter777').hidden=true;
 overlay.classList.remove('presenting');fit();
}
function fitProjector(){
 if(!presenter||presenter.closed)return;
 const target=presenter.document.getElementById('presentation');
 if(target)target.style.setProperty('--v728k',String(Math.min(target.clientWidth/1280,target.clientHeight/720)));
}
function syncPresenter(){
 if(!presenter||presenter.closed)return;
 const doc=presenter.document,slot=doc.getElementById('slides');
 if(!slot)return closePresenter();
 slot.innerHTML=playing.items[session[index]].html;
 fitProjector();
 const next=playing.items[session[index+1]],host=el('upNext777');
 el('nextName777').textContent=next?'Next · '+next.title:'End of presentation';
 host.hidden=!next;
 if(next)paint(host,next);
}
function openPresenter(){
 const popup=window.open('','_blank','popup,width=1280,height=720');
 if(!popup)throw Error('Projector window blocked. Presenting here instead. Allow pop-ups for presenter view.');
 presenter=popup;
 const doc=popup.document;
 doc.title='Slide show';
 doc.documentElement.className=document.documentElement.className;
 // The projector receives the slide and its styles, never the dashboard or controls.
 for(const sheet of Array.from(document.styleSheets)){
  try{
   const fonts=Array.from(sheet.cssRules).filter(r=>r.type===CSSRule.FONT_FACE_RULE&&r.cssText.includes('data:'));
   if(fonts.length){
    const embedded=doc.createElement('style');
    embedded.textContent=fonts.map(r=>r.cssText).join('\n');
    doc.head.append(embedded);
   }
  }catch{/* Cross-origin sheets are not readable. */}
 }
 const css=doc.createElement('style');
 css.textContent=Array.from(slideSheets()[0].cssRules,r=>r.cssText).join('\n');
 doc.head.append(css);
 doc.body.innerHTML='<div id="presentation" class="presentation active projecting"><div id="slides"></div></div>';
 popup.addEventListener('resize',fitProjector);
 doc.addEventListener('keydown',keys);
 const tick=()=>{
  if(!presenter||presenter.closed){closePresenter();return;}
  el('clock777').textContent=new Date().toLocaleTimeString();
 };
 clockTimer=setInterval(tick,1000);tick();
 overlay.classList.add('presenting');
 el('presenter777').hidden=false;
 window.focus();
}
function drawer(show){
 jump.hidden=!show;
 controls.querySelector('[data-command=list]').setAttribute('aria-expanded',String(show));
 if(show){
  thumbnails(jump,session.map(i=>playing.items[i]),index);
  jump.querySelector('[aria-pressed=true]')?.focus();
 }else clear(jump);
}
function go(value){
 if(!playing)return;
 index=(value+session.length)%session.length;
 const at=session[index];
 Array.from(stageEl.children).forEach((slide,i)=>slide.classList.toggle('active',i===at));
 el('presentationCounter').textContent=`${index+1} / ${session.length}`;
 overlay.style.setProperty('--played',((index+1)/session.length*100)+'%');
 el('deckHeading').textContent=playing.entry.name+' · '+playing.items[at].title;
 jump.querySelectorAll('[data-slide]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.slide===index)));
 syncPresenter();
}
function start(kind='situation',fromPage=false,project=false){
 if(exporting)return;
 try{
  const data=assemble(kind);
  if(playing)close();
  restoreFocus=document.activeElement;
  playing=data;
  session=data.items.map((_,i)=>i).filter(i=>!fromPage||kind==='promo'||!omitted.has(i));
  if(!session.length)session=[0];
  stageEl.innerHTML=data.html;
  overlay.classList.add('active');
  overlay.setAttribute('aria-hidden','false');
  banner.hidden=true;
  controls.querySelector('[data-command=next]').focus({preventScroll:true});
  if(project){try{openPresenter();}catch(error){closePresenter();fail(error);}}
  fit();go(Math.max(0,session.indexOf(data.start)));
 }catch(error){close();fail(error);}
}
function close(){
 if(!playing)return;
 if(full())fullscreen();
 closePresenter();drawer(false);
 playing=null;session=[];index=0;
 stageEl.replaceChildren();
 overlay.classList.remove('active');
 overlay.setAttribute('aria-hidden','true');
 if(omitted.size){omitted.clear();if(preview&&el('preview777')?.shadowRoot)select(selection);}
 restoreFocus?.focus({preventScroll:true});restoreFocus=null;
}
function playerClick(e){
 const b=e.target.closest('button');if(!b||!playing)return;
 if(b.dataset.slide!=null){go(+b.dataset.slide);drawer(false);controls.querySelector('[data-command=list]').focus();return;}
 switch(b.dataset.command){
  case 'next':go(index+1);break;
  case 'prev':go(index-1);break;
  case 'list':drawer(jump.hidden);break;
  case 'full':fullscreen();break;
  case 'close':close();break;
 }
}
function keys(e){
 if(!playing||e.altKey||e.metaKey||e.ctrlKey)return;
 const k=e.key.toLowerCase();

 if(k==='arrowright'||k===' '||k==='pagedown')go(index+1);
 else if(k==='arrowleft'||k==='pageup')go(index-1);
 else if(k==='escape')close();
 else if(k==='g')drawer(jump.hidden);
 else if(k==='f')fullscreen();
 else if(k==='home')go(0);
 else if(k==='end')go(session.length-1);
 else if(k==='tab'&&e.currentTarget===document){
  const buttons=Array.from(overlay.querySelectorAll('button')).filter(b=>b.offsetWidth);
  if(!buttons.length)return;
  const pos=buttons.indexOf(document.activeElement);
  buttons[(pos+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();
 }else return;
 e.preventDefault();e.stopImmediatePropagation();
}
overlay.addEventListener('click',playerClick);
document.addEventListener('keydown',keys,true);
let finger;
stageEl.addEventListener('touchstart',e=>{finger=e.touches.length===1?e.touches[0]:null;},{passive:true});
stageEl.addEventListener('touchend',e=>{
 if(!finger||!playing)return;
 const end=e.changedTouches[0],dx=end.clientX-finger.clientX,dy=end.clientY-finger.clientY;
 if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)go(index+(dx<0?1:-1));
 finger=null;
},{passive:true});
window.addEventListener('pagehide',closePresenter);
window.addEventListener('hdg-dcp-report',()=>guard(()=>{
 refresh(true);
 if(!playing)return;
 const updated=assemble(playing.entry.key);
 playing=updated;stageEl.innerHTML=playing.html;
 session=session.filter(i=>i<playing.items.length);
 if(!session.length)session=[0];
 go(Math.min(index,session.length-1));
 if(!jump.hidden)drawer(true);
}));
window.openPresentation=()=>start('situation');
window.hdgRunDeck=window.hdgStartDeck=k=>start(k);
window.hdgOpenPromo=()=>start('promo');
window.closePresentation=close;
window.nextSlide=()=>go(index+1);
window.prevSlide=()=>go(index-1);
window.showSlide=()=>go(index);

async function exportFile(kind='situation',canva=false){
 if(exporting||playing)return;
 const user=account(),area=user.role==='area-director'?user.area:window.__hdgArea;
 const training=kind==='training',promo=kind==='promo';
 exporting=true;
 page.setAttribute('aria-busy','true');
 const buttons=page.querySelectorAll('.deckActions button,[data-command=presenter]');
 buttons.forEach(b=>b.disabled=true);
 try{
  if(typeof PptxGenJS==='undefined')throw Error('PowerPoint export is unavailable. Reload the app and try again.');
  const data=assemble(kind,area);
  const pptx=new PptxGenJS();
  pptx.layout='LAYOUT_WIDE';
  pptx.theme={headFontFace:'Montserrat',bodyFontFace:'Montserrat',lang:'en-US'};
  pptx.author=user.name||'Hello Division G';
  pptx.title=area?`Area ${area} Situation Report`:training?'Division G · District Officer Training':promo?'App promo':'Division G Situation Report';
  pptx.company='Toastmasters International';
  stageEl.innerHTML=promo?data.items[data.start].html:data.html;
  overlay.classList.add('active','v728-exporting');
  const bg=rgb(getComputedStyle(overlay).getPropertyValue('--v728-bg-rgb').trim())||{color:'002A63'};
  for(const node of stageEl.children){
   node.classList.add('active');
   await rasterMaps(node);
   const out=pptx.addSlide();
   out.background={color:bg.color};
   draw(pptx,out,node.querySelector('.v728-canvas'));
   const notes=Array.from(node.querySelectorAll('.v744-pnote'),p=>p.textContent.trim()).filter(Boolean).join('\n');
   if(notes&&out.addNotes)out.addNotes(notes);
   node.classList.remove('active');
  }
  if(identity!==[account().id,account().role,account().area].join('|'))throw Error('Profile changed. Start the export again.');
  const label=area?'Area-'+area:training?'District-Officer-Training':promo?'App-promo':'Council-Update';
  const date=data.stamp.snapshot.replace(/\s+/g,'-');
  await pptx.writeFile({fileName:`Hello-Division-G-${label}-${date}${canva?'-Canva':''}.pptx`});
 }catch(error){fail(error);}
 finally{
  stageEl.replaceChildren();overlay.classList.remove('active','v728-exporting');
  page.removeAttribute('aria-busy');buttons.forEach(b=>b.disabled=false);exporting=false;
 }
}
window.exportCanvaPptx=kind=>exportFile(kind||'situation');
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>refresh());else refresh();
})();
