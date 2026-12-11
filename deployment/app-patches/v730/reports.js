/* v730 Area Director visit reports: ratings as meters, warnings, notes in the AD's words and a club-by-round grid. */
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
  const text=String(v730Text(r[field])).trim(),long=text.length>260;
  const body=long?`<details class="v730-more"><summary><span class="v730-short">${esc(text.slice(0,220).replace(/\s+\S*$/,''))}… <u>Read more</u></span><span class="v730-less"><u>Show less</u></span></summary><div class="v730-quote">${esc(text)}</div></details>`:`<div class="v730-quote">${esc(text)}</div>`;
  return `<figure class="v730-note${long?' wide':''}"><div class="v730-label">${label}</div>${body}<figcaption>— ${esc(author?`${author}, Area Director visit`:'Area Director visit')}</figcaption></figure>`;
 }).join('');
 const leaders=splitFutureLeaderEntries(r.futureLeaders).length?`<div class="ad-visit-key future-leaders v730-leaders"><span>Future leaders</span>${formatFutureLeaders(r.futureLeaders)}</div>`:'';
 return notes||leaders?`<div class="v730-notes">${notes}${leaders}</div>`:'';
}
/* One row per club in scope; each score shows Round 1 and Round 2. */
/* On a phone the common "Toastmasters Club" ending is left off so names are not broken mid-word. */
function v730Name(name){
 const m=/^(.+?)( Toastmasters(?: Club)?| Club)$/.exec(String(name||''));
 return `<span class="v730-club">${m?`${esc(m[1])}<span class="v730-long">${esc(m[2])}</span>`:esc(name)}</span>`;
}
function v730ClubKey(x){return String(x||'').replace(/^0+/,'');}
function v730Grid(){
 const u=activeDashboardUser(),clubs=(db.clubs||[]).filter(c=>u.role!=='area-director'||c.area===u.area);
 if(!clubs.length)return '';
 const reports=roleScopedReports(u).filter(r=>r.type==='clubVisit').sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
 const mine=c=>reports.filter(r=>r.clubId===c.id||(v730ClubKey(c.number)&&v730ClubKey(r.clubNumber)===v730ClubKey(c.number)));
 const dot=(report,field,round)=>{
  if(!report)return `<i class="v730-dot none" title="Round ${round}: no report yet"></i>`;
  const value=report[field],at=v730Level(field,value);
  return `<i class="v730-dot t-${at?at.tone:'plain'}" title="Round ${round}: ${esc(v730Has(value)?value:'not recorded')}"></i>`;
 };
 const cell=(one,two,field,short)=>{
  const a=one&&v730Level(field,one[field]),b=two&&v730Level(field,two[field]);
  const move=a&&b?(b.level>a.level?['up','↑','improved']:b.level<a.level?['down','↓','dropped']:['same','→','unchanged']):null;
  const said=[one,two].map((r,i)=>`Round ${i+1} ${r?(v730Has(r[field])?r[field]:'not recorded'):'no report yet'}`).join(', ');
  return `<span class="v730-cell" role="img" aria-label="${esc(`${short}: ${said}${move?', '+move[2]:''}`)}">${dot(one,field,1)}${dot(two,field,2)}<b class="v730-move ${move?move[0]:''}">${move?move[1]:''}</b></span>`;
 };
 const areas=[...new Set(clubs.map(c=>c.area||'—'))].sort();
 const rows=areas.map(area=>`<div class="v730-area">${esc(area)}</div>`+clubs.filter(c=>(c.area||'—')===area).sort((a,b)=>String(a.name).localeCompare(String(b.name))).map(c=>{
  const all=mine(c),one=all.find(r=>(n(r.round)||1)===1),two=all.find(r=>n(r.round)===2);
  const cells=V730_SCORES.map(([field,,short])=>cell(one,two,field,short)).join('');
  return all.length?`<button type="button" class="v730-row" data-v730-open="${esc(all[0].id)}" onclick="v730Open(this.dataset.v730Open)">${v730Name(c.name)}${cells}</button>`:`<div class="v730-row novisit">${v730Name(c.name)}${cells}</div>`;
 }).join('')).join('');
 const key=[['top','Far exceeds · Exceptional · No concerns'],['high','Exceeds · Great'],['mid','Meets'],['low','Needs support · Below'],['warn','Some concerns'],['bad','Major concerns'],['none','No report yet']].map(([tone,label])=>`<span><i class="v730-dot ${tone==='none'?'none':'t-'+tone}"></i>${label}</span>`).join('');
 return `<div class="v730-grid"><div class="v730-row head"><span class="v730-club">Club</span>${V730_SCORES.map(([,label,short])=>`<span class="v730-cell"><span class="v730-long">${label}</span><span class="v730-abbr">${short}</span></span>`).join('')}</div>${rows}<div class="v730-key">${key}<span>Each pair is Round 1, Round 2</span></div></div>`;
}
function v730Open(id){
 const report=[...document.querySelectorAll('#reportTable details.ad-visit-report-disclosure')].find(d=>d.dataset.v730Report===id);
 if(!report)return;
 report.open=true;
 report.scrollIntoView({block:'start'});
 report.querySelector('summary').focus({preventScroll:true});
}
