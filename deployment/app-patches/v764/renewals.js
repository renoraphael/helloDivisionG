/* Renewals paid ahead: its own card, with the same club rules as the old More box.
   "8+" for Sep follows aprilRenewalReadiness, so a club recorded as April-paid counts. */
let paidTo='sep',renewalWhy=false;
const RN_ICON={bill:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
 members:'<circle cx="9" cy="8" r="3.2"/><path d="M3 19c0-3.3 2.7-5 6-5s6 1.700 6 5"/><path d="M16 5.5a3 3 0 0 1 0 5.800M18 14.500c2 .7 3 2.200 3 4.500"/>',
 club:'<path d="M5 20V5h9v15M14 10h5v10M3 20h18"/><path d="M8 9h3M8 13h3"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
 tick:'<path d="M5 12l5 5L20 7"/>'};
function renewalsCard(){
 const host=$('ovRenewals');if(!host)return;
 const all=db.clubs||[],list=clubs(),dl=hdgDeadlines(),year=+dl.yearEnd.slice(0,4),today=iso(new Date());
 const month={mar:`Mar ${year}`,sep:`Sep ${year}`},label=`Paid to ${month[paidTo]}`;
 const paid=c=>paidTo==='sep'?sep27SecuredCount(c):mar27SecuredCount(c);
 const ready=c=>paidTo==='sep'?aprilRenewalReadiness(c).ready:paid(c)>=8;
 const state=c=>ready(c)?'ok':paid(c)>=5?'close':'need';
 const toneOfBar=share=>share>=75?'good':paidTo==='sep'||share>=40?'':'soon';
 const total=area?list.length:divisionRecognition().base;
 const unpaid=list.filter(c=>!currentPaidClub(c)).length,october=list.filter(currentPaidClub).length;
 const members=sum(list,baseOf),secured=sum(list,paid),share=pc(secured,members);
 const eight=list.filter(ready).length,close=list.filter(c=>state(c)==='close').length;
 const cell=(icon,name,value,unit,note)=>`<div class="ov-kpi"><span class="ov-kl"><i class="ov-tile">${ICON(RN_ICON[icon])}</i>${name}</span><span class="ov-kv"><b>${value}</b><em>${unit}</em></span><span class="ov-kn">${note}</span></div>`;
 const stats=cell('bill','Paid in October',october,`/ ${total} clubs`,unpaid?pill(`${plural(unpaid,'club')} unpaid`,'bad'):pill('All paid','good'))
  +cell('members',label,secured,`/ ${members} members`,pill(`${share}%${paidTo==='sep'?' · most pay near April':''}`,share>=75?'good':paidTo==='sep'?'':'warn'))
  +cell('club','Clubs with 8+ paid',eight,`/ ${total} clubs`,pill(`${close} close`,'close'));
 const rows=areas().map(a=>{
  const l=all.filter(c=>c.area===a.code),m=sum(l,baseOf),p=sum(l,paid),r=pc(p,m),done=l.filter(ready).length;
  const tiles=l.map(c=>{const s=state(c),tip=`${c.name} · ${paid(c)} of ${baseOf(c)} members paid to ${month[paidTo]}`;
   return `<button type="button" class="rn-tile is-${s}" data-club="${esc(c.number)}" title="${esc(tip)}" aria-label="${esc(`Open ${tip}`)}">${s==='ok'?ICON(RN_ICON.tick):''}<span>${esc(clubShort(c))}</span><em>${paid(c)}/${baseOf(c)}</em></button>`;}).join('');
  return `<li class="rn-row" style="--a:var(--ds-area-${(db.areas||[]).indexOf(a)%4+1})">
   <div class="rn-who"><span class="rn-badge">${esc(a.code)}</span><div><strong>${esc(a.director||'Director not set')}</strong><small>${plural(l.length,'club')}</small></div></div>
   <div class="rn-num"><p><b>${p}</b> <em>/ ${m} · ${r}%</em></p>${bar(r,toneOfBar(r))}</div>
   <div class="rn-tiles">${tiles||'<span class="rn-none">No clubs yet</span>'}</div>
   <span class="rn-eight" title="${done} of ${l.length} clubs have 8 or more paid">${pill(`${done} / ${l.length}`,l.length&&done===l.length?'good':done?'close':'')}<i>8+</i></span></li>`;}).join('');
 const why=`Paid in October: clubs whose October dues are paid. ${label}: memberships that run to at least ${month[paidTo]}, against the members on 1 July. 8+: clubs with 8 or more of them${paidTo==='sep'?', or recorded as April-paid':''}.`;
 const seg=`<div class="ds-seg" role="group" aria-label="Paid to">${['mar','sep'].map(k=>`<button type="button" data-period="${k}" aria-pressed="${paidTo===k}"><span><span class="rn-long">Paid to </span>${month[k]}</span></button>`).join('')}</div>`;
 const info=`<button type="button" class="ds-btn ds-m ds-quiet ds-ico" data-rnwhy aria-expanded="${renewalWhy}" aria-label="${esc(why)}">${ICON(RN_ICON.info)}</button>`;
 const hint=paidTo==='sep'?`Most ${month.sep} renewals come nearer April, so low numbers now are normal.`:`March dues are due ${short(dl.renewal)}.`;
 host.innerHTML=head('Renewals paid ahead',`Members who already paid the next dues · as of ${short(today)}`,`<div class="rn-tools">${seg}${info}</div>`)
  +(renewalWhy?`<p class="ag-why">${esc(why)}</p>`:'')
  +(all.length?`<div class="ov-kpis rn-stats">${stats}</div>
  <div class="rn-cols" aria-hidden="true"><span>Area</span><span>${label}</span><span>Clubs · members paid ahead</span><span>8+</span></div>
  <ul class="rn-list">${rows}</ul>
  <footer class="rn-foot"><span class="rn-legend"><span><i class="ok"></i>8 or more paid</span><span><i class="close"></i>Close · 5 to 7</span><span><i class="need"></i>Under 5</span></span><span class="rn-hint">${ICON(RN_ICON.info)}${esc(hint)}</span></footer>`:'<p class="ov-empty">No clubs yet.</p>');
}
