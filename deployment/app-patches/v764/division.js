/* Division line at the top of Area goals: the three levels, from today's recognition rules */
function divisionLine(rows){
 const row=rows.find(r=>r.isDivision);if(!row||!(db.clubs||[]).length)return '';
 const d=row.data,code=(db.settings||{}).divisionCode||'G';
 const levels=TIERS.map(([k,name])=>{
  const t=recognitionTarget(row,k),met=recognitionTierMet(d,k,true),lock=!met&&recognitionRosterLimit(row,k);
  const why=!lock?`${d.paid}/${t.paidTarget} paid · ${d.dist} of ${t.distTarget} Distinguished`
   :d.possibleDist<t.distTarget?`Needs ${t.distTarget} Distinguished clubs · at most ${d.possibleDist} possible`
   :`Needs ${t.paidTarget} paid clubs · ${d.rosterCount} now`;
  const state=met?pill('Met','good'):lock?pill('Out of reach'):pill(`${recognitionCurrentReadiness(row,k)}% ready`,'warn');
  return `<div class="ag-lvl"><span>${esc(name)}</span><span>${state}</span><small>${esc(why)}</small></div>`;}).join('');
 return `<div class="ag-div"><div class="ag-who"><span class="rn-badge">${esc(code)}</span><div><strong>Division ${esc(code)}</strong><small>${plural((db.clubs||[]).length,'club')} · ${plural((db.areas||[]).length,'area')}</small></div></div>${levels}</div>`;
}
