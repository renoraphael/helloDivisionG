/* v669: IG Schedule "Post setup" regrouped into four steps: Format, Dates, Clubs, Design. The app's own rows
   (and their ids and handlers) are moved, never rebuilt; if the app re-adds a row to the field list, it is moved
   back into its step. On wide screens the setup sits beside the live preview. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const STEPS=[
 ['format','Format',['igModeSchedule','igSchedulePeriodField']],
 ['dates','Dates',['igScheduleDate']],
 ['clubs','Clubs',['igScheduleScope','igMultiClubPickerV386','igSchedulePostTitle']],
 ['design','Design',['igStylePickerV428','igRatio45','igCompactOptionsV381','igClubColorModeV430']]
];
/* The row (direct child of the field list or of a step body) that holds a control. */
function rowOf(id,fields){
 let n=$(id);
 while(n&&n.parentElement&&n.parentElement!==fields&&!n.parentElement.classList.contains('v669-group-body'))n=n.parentElement;
 return n&&n.parentElement?n:null;
}
function arrange(){
 const fields=document.querySelector('#communityPanelIgPost .ig-generator-fields');if(!fields)return;
 const shell=fields.closest('.ig-generator-shell');if(shell)shell.classList.add('v669-shell');
 fields.classList.add('v669-fields');
 STEPS.forEach(([key,title,ids],i)=>{
  let step=fields.querySelector(`:scope > .v669-group[data-group="${key}"]`);
  if(!step){
   step=document.createElement('section');step.className='v669-group';step.dataset.group=key;
   step.innerHTML=`<h4 class="v669-group-title"><span>${i+1}</span>${title}</h4><div class="v669-group-body"></div>`;
   const prev=fields.querySelector(`:scope > .v669-group[data-group="${STEPS[i-1]?.[0]}"]`);
   if(prev)prev.after(step);else fields.prepend(step);
  }
  const body=step.querySelector('.v669-group-body');
  ids.forEach(id=>{const row=rowOf(id,fields);if(row&&row.parentElement!==body)body.appendChild(row);});
  /* Keep the order the step lists. */
  ids.map(id=>rowOf(id,fields)).filter(r=>r&&r.parentElement===body).forEach(r=>body.appendChild(r));
 });
 const fmt=rowOf('igModeSchedule',fields);if(fmt)fmt.classList.add('v669-format-row');
 const ratio=rowOf('igRatio45',fields);if(ratio)ratio.classList.add('v669-ratio-row');
}
setInterval(()=>{if($('ig-schedule')&&$('ig-schedule').offsetParent!==null)arrange();},700);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrange,{once:true});else arrange();
})();
