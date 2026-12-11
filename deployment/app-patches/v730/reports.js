/* v730 Area Director visit reports: ratings as meters, warnings, notes in the AD's words. */
/* The TI forms use fixed rating words. Anything else is shown as written, never placed on the scale. */
const V730_RATING={'needs support':1,'improvement recommended':1,'below expectations':1,'meets expectations':2,'exceeds expectations':3,'great':3,'far exceeds expectations':4,'exceptional':4};
const V730_CONCERN={'major concerns':1,'minor concerns':2,'some concerns':2,'moderate concerns':2,'no concerns':3};
const V730_SCORES=[['summaryScore','Summary','Sum'],['meetingObservationScore','Meeting observation','Meet'],['clubExperienceScore','Club experience','Exp'],['clubSupportScore','Club support','Supp'],['clubConcernsScore','Club concerns','Conc']];
function v730Has(value){return !/^[\s—–-]*$/.test(String(value||''));}
function v730Level(field,value){
 const concern=field==='clubConcernsScore';
 const key=String(value||'').toLowerCase().replace(/\s+/g,' ').trim().replace(/expectation\b/,'expectations').replace(/concern\b/,'concerns');
 const level=(concern?V730_CONCERN:V730_RATING)[key];
 if(!level)return null;
 return {level,max:concern?3:4,tone:concern?['bad','warn','top'][level-1]:['low','mid','high','top'][level-1]};
}
function v730Scores(r){
 return `<div class="v730-scores">${V730_SCORES.map(([field,label])=>{
  const value=r[field],at=v730Level(field,value);
  const bar=at?`<div class="v730-meter" aria-hidden="true">${Array.from({length:at.max},(_,i)=>`<i class="${i<at.level?'t-'+at.tone:''}"></i>`).join('')}</div>`:'';
  return `<div class="v730-score${field==='summaryScore'?' summary':''}"><div class="v730-label">${label}</div>${bar}<div class="v730-rating">${esc(v730Has(value)?value:'Not recorded')}</div></div>`;
 }).join('')}</div>`;
}
function v730SummaryBadge(r){
 if(!v730Has(r.summaryScore))return '';
 const at=v730Level('summaryScore',r.summaryScore);
 return `<span class="v730-badge t-${at?at.tone:'plain'}">${esc(r.summaryScore)}</span>`;
}
function v730Warning(r){
 const low=V730_SCORES.filter(([field])=>v730Level(field,r[field])?.level===1).map(([field,label])=>`${label}: ${r[field]}`);
 return low.length?`<div class="v730-warn" role="note"><span aria-hidden="true">⚠</span> Needs attention — ${esc(low.join(' · '))}</div>`:'';
}
function v730Author(r){
 const who=String(r.visitConductedBy||'').trim();
 if(!/^\d+$/.test(who))return who;
 const member=(db.memberRecords||[]).find(m=>String(m.memberId||'').replace(/^0+/,'')===who.replace(/^0+/,''));
 return member?.name||'';
}
function v730Text(value){return typeof niceStampsInTextV599==='function'?niceStampsInTextV599(value):value;}
function v730Notes(r){
 const author=v730Author(r);
 const notes=[['nextGoals','Next 6 months'],['supportNeeded','Support needed'],['observations','Observations'],['concernsNotes','Concerns notes']].filter(([field])=>v730Has(r[field])).map(([field,label])=>{
  const raw=String(r[field]).trim(),text=String(v730Text(r[field])).trim(),entries=v730Entries(raw),long=!!entries||text.length>260;
  const original=`<details class="v730-original"><summary>Show original</summary><div class="v730-quote">${esc(raw)}</div></details>`;
  const body=entries?v730EntryRows(entries,v730Text)+original:(text!==raw?original:'')+(text.length>260?`<details class="v730-more"><summary><span class="v730-short">${esc(text.slice(0,220).replace(/\s+\S*$/,''))}… <u>Read more</u></span><span class="v730-less"><u>Show less</u></span></summary><div class="v730-quote">${esc(text)}</div></details>`:`<div class="v730-quote">${esc(text)}</div>`);
  return `<figure class="v730-note${long?' wide':''}"><div class="v730-label">${label}</div>${body}<figcaption>— ${esc(author?`${author}, Area Director visit`:'Area Director visit')}</figcaption></figure>`;
 }).join('');
 const leaders=splitFutureLeaderEntries(r.futureLeaders).length?`<div class="ad-visit-key future-leaders v730-leaders"><span>Future leaders</span>${formatFutureLeaders(r.futureLeaders)}</div>`:'';
 return notes||leaders?`<div class="v730-notes">${notes}${leaders}</div>`:'';
}
function v730Open(id){
 const report=[...document.querySelectorAll('#reportTable details.ad-visit-report-disclosure')].find(d=>d.dataset.v730Report===id);
 if(!report)return;
 report.open=true;
 report.scrollIntoView({block:'start'});
 report.querySelector('summary').focus({preventScroll:true});
}
