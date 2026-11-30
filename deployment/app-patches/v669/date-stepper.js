/* v669: the Community post's "Reference date" becomes a control that matches the post format.
   Calendar Post and "This Month" choose a month; "This Week" chooses a Monday-to-Sunday week; Upcoming Events
   chooses a start day. Arrows step one period, quick buttons jump to common choices, and the label opens a large
   month or day grid under the field. The original <input id="igScheduleDate"> stays (hidden) and is the value. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=v=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||'');return m?new Date(+m[1],+m[2]-1,+m[3],12):new Date();};
const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
const monday=d=>addDays(d,-((d.getDay()+6)%7));
const firstOf=(d,k=0)=>new Date(d.getFullYear(),d.getMonth()+k,1,12);
const today=()=>{const t=new Date();return new Date(t.getFullYear(),t.getMonth(),t.getDate(),12);};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTH=['January','February','March','April','May','June','July','August','September','October','November','December'];
const same=(a,b)=>iso(a)===iso(b);

function kind(){
 if($('igModeCalendar')?.classList.contains('active'))return 'month';
 if($('igModeUpcoming')?.classList.contains('active'))return 'day';
 return $('igPeriodMonth')?.classList.contains('active')?'month':'week';
}
let open=false,view=null; /* view: first day of the month (or year) shown in the grid */

function setDate(d){
 const input=$('igScheduleDate');if(!input)return;
 const v=iso(d);input.value=v;
 if(typeof window.igScheduleDateChanged==='function')window.igScheduleDateChanged(v);
 render();
}
function label(k,d,short){
 if(k==='month')return `${short?MON[d.getMonth()]:MONTH[d.getMonth()]} ${d.getFullYear()}`;
 if(short&&k==='week'){const s=monday(d),e=addDays(s,6);return s.getMonth()===e.getMonth()?`${s.getDate()} – ${e.getDate()} ${MON[e.getMonth()]}`:`${s.getDate()} ${MON[s.getMonth()]} – ${e.getDate()} ${MON[e.getMonth()]}`;}
 if(short)return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;
 if(k==='week'){const s=monday(d),e=addDays(s,6);
  return s.getMonth()===e.getMonth()?`${s.getDate()} – ${e.getDate()} ${MON[e.getMonth()]} ${e.getFullYear()}`
   :`${s.getDate()} ${MON[s.getMonth()]} – ${e.getDate()} ${MON[e.getMonth()]} ${e.getFullYear()}`;}
 return `From ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;
}
function step(k,d,n){
 if(k==='month')return firstOf(d,n);
 if(k==='week')return addDays(monday(d),7*n);
 return addDays(d,7*n);
}
function quick(k){
 const t=today();
 if(k==='month')return [['This month',firstOf(t)],['Next month',firstOf(t,1)]];
 if(k==='week')return [['This week',monday(t)],['Next week',addDays(monday(t),7)]];
 return [['Today',t],['Next Mon',addDays(monday(t),7)],['Next month',firstOf(t,1)]];
}
function chosenQuick(k,d,q){
 if(k==='month')return d.getFullYear()===q.getFullYear()&&d.getMonth()===q.getMonth();
 if(k==='week')return same(monday(d),monday(q));
 return same(d,q);
}

function grid(k,d){
 if(k==='month'){
  const y=view.getFullYear();
  return `<div class="v669-gridhead"><button type="button" data-nav="-12" aria-label="Previous year">‹</button><strong>${y}</strong><button type="button" data-nav="12" aria-label="Next year">›</button></div>
  <div class="v669-months">${MON.map((m,i)=>{const on=d.getFullYear()===y&&d.getMonth()===i,now=today().getFullYear()===y&&today().getMonth()===i;
   return `<button type="button" data-pick="${y}-${pad(i+1)}-01" class="${on?'on':''}${now?' now':''}">${m}</button>`;}).join('')}</div>`;
 }
 const start=monday(firstOf(view)),cells=[];
 for(let i=0;i<42;i++){const c=addDays(start,i);
  const inMonth=c.getMonth()===view.getMonth();
  const on=k==='week'?same(monday(c),monday(d)):same(c,d);
  if(i>=35&&!inMonth&&cells.length%7===0)break;
  cells.push(`<button type="button" data-pick="${iso(c)}" class="${on?'on':''}${inMonth?'':' out'}${same(c,today())?' now':''}">${c.getDate()}</button>`);}
 return `<div class="v669-gridhead"><button type="button" data-nav="-1" aria-label="Previous month">‹</button><strong>${MONTH[view.getMonth()]} ${view.getFullYear()}</strong><button type="button" data-nav="1" aria-label="Next month">›</button></div>
 <div class="v669-days ${k==='week'?'weeks':''}">${['Mo','Tu','We','Th','Fr','Sa','Su'].map(x=>`<span>${x}</span>`).join('')}${cells.join('')}</div>`;
}

function themeFrom(input,box){
 try{const cs=getComputedStyle(input);
  box.style.setProperty('--v669-bg',cs.backgroundColor);box.style.setProperty('--v669-line',cs.borderTopColor);
  box.style.setProperty('--v669-fg',cs.color);box.style.setProperty('--v669-radius',cs.borderTopLeftRadius);
  const act=document.querySelector('.ig-period-toggle button.active, #igModeSchedule.active, #igModeCalendar.active, #igModeUpcoming.active');
  if(act){const a=getComputedStyle(act);box.style.setProperty('--v669-acc',a.backgroundColor);box.style.setProperty('--v669-accfg',a.color);}
 }catch(_){}
}

function render(){
 const input=$('igScheduleDate');if(!input)return;
 let box=$('v669DateStepper');
 if(!box){
  box=document.createElement('div');box.id='v669DateStepper';box.className='v669-date';
  input.insertAdjacentElement('afterend',box);
  box.addEventListener('click',onClick);
 }
 if(!input.classList.contains('v669-hidden')){themeFrom(input,box);input.classList.add('v669-hidden');}
 if(input.parentElement)input.parentElement.classList.add('v669-field');
 const k=kind(),d=parse(input.value);
 if(!view||!open)view=k==='month'?new Date(d.getFullYear(),0,1,12):firstOf(d);
 const lab=input.parentElement&&input.parentElement.querySelector('label');
 if(lab)lab.textContent=k==='month'?'Month':k==='week'?'Week':'Starting from';
 const q=quick(k);
 const short=box.clientWidth>0&&box.clientWidth<300;
 const sig=[k,input.value,open,iso(view),short].join('|');
 if(box.dataset.sig===sig)return;box.dataset.sig=sig;
 box.innerHTML=`<div class="v669-step">
   <button type="button" class="v669-arrow" data-step="-1" aria-label="Previous ${k==='day'?'week':k}">‹</button>
   <button type="button" class="v669-label" data-toggle aria-expanded="${open}" title="${label(k,d)}">${label(k,d,short)}</button>
   <button type="button" class="v669-arrow" data-step="1" aria-label="Next ${k==='day'?'week':k}">›</button></div>
  <div class="v669-quick">${q.map(([t,v])=>`<button type="button" data-pick="${iso(v)}" class="${chosenQuick(k,d,v)?'on':''}">${t}</button>`).join('')}</div>
  ${open?`<div class="v669-grid">${grid(k,d)}</div>`:''}`;
}
function onClick(e){
 const b=e.target.closest('button');if(!b)return;
 const input=$('igScheduleDate');const k=kind(),d=parse(input.value);
 if(b.dataset.step){setDate(step(k,d,+b.dataset.step));return;}
 if('toggle' in b.dataset){open=!open;view=null;render();return;}
 if(b.dataset.nav){const n=+b.dataset.nav;view=k==='month'?new Date(view.getFullYear()+n/12,0,1,12):firstOf(view,n);render();return;}
 if(b.dataset.pick){const v=parse(b.dataset.pick);const inGrid=!!b.closest('.v669-grid');if(inGrid)open=false;
  setDate(k==='month'?firstOf(v):k==='week'?monday(v):v);}
}
document.addEventListener('click',e=>{
 if(open&&!e.target.closest('#v669DateStepper')){open=false;render();}
 if(e.target.closest('#igModeSchedule,#igModeCalendar,#igModeUpcoming,#igPeriodWeek,#igPeriodMonth'))setTimeout(()=>{open=false;render();},0);
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){open=false;render();}});
/* The generator redraws its own controls; keep the stepper in step with the stored date and format. */
setInterval(()=>{if($('igScheduleDate')&&$('igScheduleDate').offsetParent!==null||$('v669DateStepper')?.offsetParent)render();},700);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render,{once:true});else render();
})();
