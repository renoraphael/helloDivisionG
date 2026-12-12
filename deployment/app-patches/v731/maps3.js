/* ---- zoom and pan: the SVG viewBox moves, so lines stay crisp; pins and pills keep their size and only change place ---- */
function d87Fit(fit,key){
  const st=d87State;
  if(st.zKey!==key){st.z=null;st.zKey=key;}
  st.fit=fit;st.vb=st.z||fit;
}
const D87_MAXZOOM=8;
function d87Clamp(w,x,y){
  const fit=d87State.fit;
  w=Math.min(fit.w,Math.max(fit.w/D87_MAXZOOM,w));
  const h=w*fit.h/fit.w;
  x=Math.max(0,Math.min(D87_FULL.w-w,x));y=Math.max(0,Math.min(D87_FULL.h-h,y));
  return {x,y,w,h};
}
/* A pop-up never leaves the stage: pick the side with room, then nudge it in, keeping an 8px inset. */
function d87FitPops(stage){
  const sr=stage.getBoundingClientRect(),m=8;
  stage.querySelectorAll('.dmap-pop.open').forEach(p=>{
    p.style.translate='';p.style.maxHeight=Math.max(80,sr.height-2*m)+'px';p.style.overflowY='auto';
    const x=sr.left+parseFloat(p.style.left)/100*sr.width,w=p.offsetWidth;
    if(!p.classList.contains('up')){
      const roomR=sr.right-m-(x+16),roomL=x-16-(sr.left+m);
      p.classList.toggle('flip',roomR>=w?false:roomL>=w?true:roomL>roomR);
    }
    const r=p.getBoundingClientRect();let dx=0,dy=0;
    if(r.left<sr.left+m)dx=sr.left+m-r.left;else if(r.right>sr.right-m)dx=sr.right-m-r.right;
    if(r.top<sr.top+m)dy=sr.top+m-r.top;else if(r.bottom>sr.bottom-m)dy=sr.bottom-m-r.bottom;
    if(dx||dy)p.style.translate=`${dx}px ${dy}px`;
  });
}
function d87Apply(stage){
  const st=d87State,v=st.vb,fit=st.fit;
  const svg=stage.querySelector('.d87-svg');
  if(svg)svg.setAttribute('viewBox',`${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.w.toFixed(2)} ${v.h.toFixed(2)}`);
  stage.querySelectorAll('[data-fx]').forEach(el=>{
    const x=(+el.dataset.fx-v.x)/v.w*100,y=(+el.dataset.fy-v.y)/v.h*100;
    el.style.left=x.toFixed(2)+'%';el.style.top=y.toFixed(2)+'%';
    el.classList.toggle('d87-off',x<-1||x>101||y<-1||y>101);
    if(el.classList.contains('dmap-pop')){el.classList.toggle('flip',x>58);el.classList.toggle('up',y>60);}
  });
  const zoomed=Math.abs(v.w-fit.w)>.5||Math.abs(v.x-fit.x)>.5||Math.abs(v.y-fit.y)>.5;
  stage.classList.toggle('d87-zoomed',zoomed);
  const set=(sel,off)=>{const b=stage.querySelector(sel);if(b)b.disabled=off;};
  d87FitPops(stage);
  set('[data-z=in]',v.w<=fit.w/D87_MAXZOOM+.5);set('[data-z=out]',v.w>=fit.w-.5);set('[data-z=fit]',!zoomed);
}
function d87Set(stage,r){
  const st=d87State,fit=st.fit;
  st.vb=d87Clamp(r.w,r.x,r.y);
  const same=Math.abs(st.vb.w-fit.w)<.5&&Math.abs(st.vb.x-fit.x)<.5&&Math.abs(st.vb.y-fit.y)<.5;
  st.z=same?null:st.vb;if(same)st.vb=fit;
  d87Apply(stage);
}
/* cx, cy: where the zoom is centred, as fractions of the stage */
function d87ZoomAt(stage,factor,cx=.5,cy=.5){
  const v=d87State.vb,w=Math.min(d87State.fit.w,Math.max(d87State.fit.w/D87_MAXZOOM,v.w/factor));
  const h=w*v.h/v.w;
  d87Set(stage,{w,x:v.x+cx*v.w-cx*w,y:v.y+cy*v.h-cy*h});
}
function d87Pan(stage,dx,dy){const v=d87State.vb;d87Set(stage,{w:v.w,x:v.x+dx,y:v.y+dy});}
function d87Reset(stage){const f=d87State.fit;d87Set(stage,{...f});}
function d87Wire(stage){
  if(!stage)return;
  const st=d87State;
  stage.tabIndex=0;stage.setAttribute('role','group');
  stage.setAttribute('aria-label','Map. Plus and minus zoom, arrow keys move, 0 fits the map.');
  stage.insertAdjacentHTML('beforeend','<div class="d87-zoom no-print"><button type="button" data-z="in" aria-label="Zoom in">+</button><button type="button" data-z="out" aria-label="Zoom out">−</button><button type="button" data-z="fit" aria-label="Fit the whole map">⤢</button></div>');
  d87Apply(stage);
  const watch=new MutationObserver(()=>{d87FitPops(stage);watch.takeRecords();});
  watch.observe(stage,{subtree:true,attributes:true,attributeFilter:['class']});
  window.addEventListener('resize',()=>{if(stage.isConnected)d87FitPops(stage);});
  const frac=(cx,cy)=>{const r=stage.getBoundingClientRect();return [(cx-r.left)/r.width,(cy-r.top)/r.height];};
  stage.querySelector('.d87-zoom').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    ({in:()=>d87ZoomAt(stage,1.6),out:()=>d87ZoomAt(stage,1/1.6),fit:()=>d87Reset(stage)})[b.dataset.z]?.();
  });
  let moved=false,lastTouch=0;
  stage.addEventListener('click',e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false;}},true);
  /* mouse and pen */
  let drag=null;
  stage.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'||e.button!==0||e.target.closest('.dmap-pop,.d87-zoom'))return;
    moved=false;stage.focus({preventScroll:true});
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,on:false};
  });
  stage.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(!drag.on){
      if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<5)return;
      drag.on=true;moved=true;stage.setPointerCapture(e.pointerId);stage.classList.add('d87-dragging');
    }
    const r=stage.getBoundingClientRect(),v=st.vb;
    d87Pan(stage,-(e.clientX-drag.x)*v.w/r.width,-(e.clientY-drag.y)*v.h/r.height);
    drag.x=e.clientX;drag.y=e.clientY;
  });
  const end=e=>{if(drag&&e.pointerId===drag.id){drag=null;stage.classList.remove('d87-dragging');}};
  stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);
  stage.addEventListener('dblclick',e=>{
    if(Date.now()-lastTouch<700||e.target.closest('.dmap-pin,.dmap-pop,.d87-zoom'))return;
    d87ZoomAt(stage,2,...frac(e.clientX,e.clientY));
  });
  /* the wheel zooms only once the map has been clicked or focused, so scrolling past the card still scrolls the page */
  stage.addEventListener('wheel',e=>{
    if(!stage.contains(document.activeElement))return;
    e.preventDefault();
    const k=Math.exp(-e.deltaY*(e.ctrlKey?.012:.0016));
    d87ZoomAt(stage,Math.min(1.5,Math.max(1/1.5,k)),...frac(e.clientX,e.clientY));
  },{passive:false});
  stage.addEventListener('keydown',e=>{
    if(e.target!==stage||e.ctrlKey||e.metaKey)return;
    const v=st.vb,step=.12;
    const act={'+':()=>d87ZoomAt(stage,1.5),'=':()=>d87ZoomAt(stage,1.5),'-':()=>d87ZoomAt(stage,1/1.5),'_':()=>d87ZoomAt(stage,1/1.5),'0':()=>d87Reset(stage),
      ArrowLeft:()=>d87Pan(stage,-v.w*step,0),ArrowRight:()=>d87Pan(stage,v.w*step,0),ArrowUp:()=>d87Pan(stage,0,-v.h*step),ArrowDown:()=>d87Pan(stage,0,v.h*step)}[e.key];
    if(act){e.preventDefault();act();}
  });
  /* touch: two fingers zoom; one finger pans only when the map is already moved or zoomed, otherwise the page scrolls */
  let t=null,tapAt=0;
  const mid=ts=>[(ts[0].clientX+ts[1].clientX)/2,(ts[0].clientY+ts[1].clientY)/2],dist=ts=>Math.hypot(ts[0].clientX-ts[1].clientX,ts[0].clientY-ts[1].clientY);
  stage.addEventListener('touchstart',e=>{
    if(e.target.closest('.dmap-pop,.d87-zoom'))return;
    lastTouch=Date.now();moved=false;stage.focus({preventScroll:true});
    if(e.touches.length===2){t={pinch:true,d:dist(e.touches),m:mid(e.touches)};if(e.cancelable)e.preventDefault();}
    else if(e.touches.length===1){t={x:e.touches[0].clientX,y:e.touches[0].clientY,sx:e.touches[0].clientX,sy:e.touches[0].clientY,at:Date.now()};}
  },{passive:false});
  stage.addEventListener('touchmove',e=>{
    if(!t)return;
    lastTouch=Date.now();
    if(e.touches.length===2&&t.pinch){
      const d=dist(e.touches),m=mid(e.touches),r=stage.getBoundingClientRect(),v=st.vb;
      d87ZoomAt(stage,d/t.d,...frac(t.m[0],t.m[1]));
      d87Pan(stage,-(m[0]-t.m[0])*st.vb.w/r.width,-(m[1]-t.m[1])*st.vb.h/r.height);
      t.d=d;t.m=m;moved=true;
      if(e.cancelable)e.preventDefault();
    }else if(e.touches.length===1&&!t.pinch&&stage.classList.contains('d87-zoomed')){
      const x=e.touches[0].clientX,y=e.touches[0].clientY,r=stage.getBoundingClientRect(),v=st.vb;
      if(Math.hypot(x-t.sx,y-t.sy)>5)moved=true;
      d87Pan(stage,-(x-t.x)*v.w/r.width,-(y-t.y)*v.h/r.height);
      t.x=x;t.y=y;
      if(e.cancelable)e.preventDefault();
    }else if(e.touches.length===1&&Math.hypot(e.touches[0].clientX-t.sx,e.touches[0].clientY-t.sy)>5){moved=true;}
  },{passive:false});
  stage.addEventListener('touchend',e=>{
    if(!t)return;
    lastTouch=Date.now();
    if(!t.pinch&&!moved&&!e.target.closest('.dmap-pin,.dmap-pop,.d87-zoom')&&e.touches.length===0){
      const now=Date.now();
      if(now-tapAt<300){tapAt=0;d87ZoomAt(stage,2,...frac(t.sx,t.sy));if(e.cancelable)e.preventDefault();}
      else tapAt=now;
    }
    if(e.touches.length===0)t=null;
  },{passive:false});
}
