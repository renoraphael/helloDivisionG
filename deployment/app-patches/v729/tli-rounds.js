/* v729: one card per training round, with every session of that round on it. */
function tliRoundOf(t){
 const slot=/^main-.*-([12])$/.exec(String(tliSemanticSlot(t)||''));
 if(slot)return 'tli'+slot[1];
 const set=supplementaryTliRound(t)||(t.round==='tli1'||t.round==='tli2'?t.round:'');
 if(set||t.round==='none'||!t.date)return set;
 const month=+String(t.date).slice(5,7); /* no round recorded: June-October is TLI 1, November-February TLI 2 */
 return month>=6&&month<=10?'tli1':month>=11||month<=2?'tli2':'';
}
function tliRounds(sessions){
 const now=today();
 const place=t=>t.mode==='Online'&&!t.city?`Online${/district\s*87/i.test(`${t.lead||''} ${t.name||''}`)?' (District 87)':''}`:t.island==='Bali'?'Bali':t.city||t.island||'Place TBA';
 const state=t=>t.status==='Completed'?['✓','green']:t.status==='Cancelled'||t.status==='Postponed'?[t.status.toLowerCase(),'grey']:t.date&&String(t.date)<now?['status not updated','gold']:['planned','accent'];
 const cards=[['tli1','TLI 1'],['tli2','TLI 2'],['','Other sessions']].map(([round,label])=>{
  const mine=sessions.filter(t=>tliRoundOf(t)===round);
  if(!mine.length&&!round)return '';
  const officers=mine.filter(t=>t.status!=='Cancelled').reduce((sum,t)=>sum+n(t.officers),0);
  return `<div class="v729-round"><div class="v729-rhead"><div class="v728-strong">${label}</div><div class="v728-dim">${officers?`${officers} officer attendances recorded`:'No attendance recorded yet'}</div></div><div class="v729-sessions">${mine.map(t=>{const [word,tone]=state(t);return `<div class="v729-session"><div class="v728-strong">${E(place(t))}</div><div class="v728-dim">${E(t.date?prettyDate(t.date).replace(/ \d{4}$/,''):'date TBA')}</div><div class="v729-sstate t-${tone}-text">${E(word)}</div></div>`;}).join('')||'<div class="v728-dim">No session scheduled.</div>'}</div></div>`;
 }).join('');
 return `<div class="v729-rounds">${cards}</div>`;
}
