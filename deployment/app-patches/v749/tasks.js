<script id="v749-tasks">
/* v749: the top-bar Tasks pop-up shows every open task, soonest due first. Clicking a row does what it did before. */
(function(){
'use strict';
const base=window.renderTaskBell;
if(typeof base!=='function')return;
const rank=t=>{try{return taskPriorityRank(t.priority);}catch(_){return 0;}};
const tone=iso=>{if(!iso)return '';const d=taskDaysUntil(iso);return d===null?'':d<0?'v749-past':d<=14?'v749-soon':'';};
window.renderTaskBell=function(open,urgent){
 base(open,urgent); /* badge and summary */
 const list=document.getElementById('taskBellList');if(!list||!open.length)return;
 const rows=open.slice().sort((a,b)=>{
  if(a.dueDate&&b.dueDate)return a.dueDate.localeCompare(b.dueDate)||rank(b)-rank(a);
  if(a.dueDate)return -1;if(b.dueDate)return 1;
  return rank(b)-rank(a);
 });
 list.innerHTML=rows.map(t=>`<button type="button" class="task-bell-item" onclick="openTasksFromBell()"><span class="task-bell-priority ${esc(t.priority||'medium')}">${esc((t.priority||'medium').toUpperCase())}</span><strong>${esc(t.title||'Task')}</strong><small class="${tone(t.dueDate)}">${t.dueDate?`Due ${esc(prettyDate(t.dueDate))}`:esc(t.category||'No due date')}</small></button>`).join('');
};
try{const open=visibleTasksForUser().filter(t=>!t.completed&&!t.dismissed);window.renderTaskBell(open,open.filter(t=>t.priority==='urgent'));}catch(e){console.warn('v749 tasks',e);}
})();
</script>
