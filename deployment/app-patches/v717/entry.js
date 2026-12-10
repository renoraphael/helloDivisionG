/* v717: expected contestants and the "Contestants confirmed" check come from the Contest Progression tracker, which is
   only read here, never changed. Area contest: the club representatives of its Areas (all four contest types; a club
   marked "Not competing" is not expected). Division contest: the Area finalists, the same figure the page header shows.
   Club contests, and contests the tracker has nothing for yet, keep the manual tick. */
function entry717(level,areas){
 const R=db.contestResults||{};
 const touched=r=>!!(r&&(r.first||r.second||r.third||Object.prototype.hasOwnProperty.call(r,'entryCount')));
 let have=0,total=0,data=false,what='';
 if(level==='Division'){
  const rows=Object.values(R.area||{});
  have=rows.reduce((n,r)=>n+automaticAreaRepresentatives(r).length,0);
  total=(db.areas||[]).length*areaRepresentativeLimit()*CONTEST_CATEGORIES.length;
  data=rows.some(touched);what='Area finalists';
 }else if(level==='Area'&&areas.length){
  for(const c of db.clubs||[]){
   if(!areas.includes(c.area)||!clubContestEligibility(c).eligible)continue;
   const limit=clubRepresentativeLimit(c.area);
   for(const category of CONTEST_CATEGORIES){
    const r=(R.club||{})[contestResultKey(c.id,category)];
    if(!r){total+=limit;continue;}
    const want=Object.prototype.hasOwnProperty.call(r,'entryCount')?Math.min(limit,contestEntryCount(r)):limit;
    data=data||touched(r);total+=want;have+=Math.min(want,automaticClubRepresentatives(r,c.area).length);
   }
  }
  what='club representatives';
 }else return null;
 return {have,total,data,ready:data&&total>0&&have>=total,what};
}
function contestantsReady717(c){
 let areas=parseAreas715(c.coverage);if(!areas.length&&c.area)areas=[c.area];
 const e=entry717(c.level,areas);
 return e&&e.data?e.ready:!!c.contestantsConfirmed;
}
window.contestReadiness=c=>Math.round([c.venueConfirmed,c.judgesConfirmed,contestantsReady717(c),c.promoReady].filter(Boolean).length*25);
window.hdgV717Tracker=()=>{
 const d=$i('v663Editor');if(d&&d.open)d.querySelector('.v663-x').click();
 setTimeout(()=>{if(d&&d.open)return;$i('contestCategoryPills')?.closest('.contest-tracker-card')?.scrollIntoView({behavior:'smooth',block:'start'});},450);
};

