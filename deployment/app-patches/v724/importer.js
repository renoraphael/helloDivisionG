/* v724: step strip, "Import & review" and the "No roster yet?" button state. Parsing is unchanged. */
(function(){
'use strict';
const $id=i=>document.getElementById(i);
let imported='';
function record(){try{return communityAgendaCurrentRecord();}catch(_){return null;}}
function sync(){
 const strip=document.querySelector('#communityPanelAgenda .v724-strip');if(!strip)return;
 const r=record();let generated='';try{generated=agendaGeneratedRecordId;}catch(_){}
 const step=!r?0:(generated===r.id?2:1);
 strip.querySelectorAll('.agenda-workflow-step').forEach((el,i)=>{el.classList.toggle('is-on',i===step);if(i===step)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');});
 const club=$id('agendaImportClub'),btn=$id('v724New'),cap=$id('v724NewCap');
 if(!btn)return;
 const has=!!(club&&club.value);
 btn.disabled=!has;
 const text=has?"Start from the club's next meeting, Exco and venue, then fill in the rest.":'Pick a club above, then start from its schedule and fill the meeting in.';
 if(cap.textContent!==text)cap.textContent=text;
}
function wrap(name,after){
 const f=window[name];if(typeof f!=='function'||f.__v724)return;
 const w=function(){const r=f.apply(this,arguments);try{after();}catch(e){console.warn('v724',e);}return r;};w.__v724=true;window[name]=w;
}
const done=()=>{const s=$id('agendaImportStatus');return !!s&&(s.classList.contains('v724-result')||s.classList.contains('success'));};
window.hdgV724Import=function(){
 const area=$id('agendaRosterPaste');if(!area)return;
 /* A pasted roster is already imported: don't parse it again over any edits made since. */
 if(!area.value.trim()||area.value!==imported||!done())parseAndSaveAgendaRoster();
 if(area.value.trim()&&done()){const ed=$id('agendaRecordEditorDisclosure');if(ed){ed.open=true;ed.scrollIntoView({behavior:'smooth',block:'start'});}}
};
function start(){
 wrap('parseAndSaveAgendaRoster',()=>{const a=$id('agendaRosterPaste');imported=a&&done()?a.value:'';sync();});
 ['renderCommunityAgendaRecord','selectCommunityAgendaMeeting','renderCommunityAgendaPrototype','agendaClubChanged'].forEach(n=>wrap(n,sync));
 document.addEventListener('change',e=>{if(e.target&&e.target.id==='agendaImportClub')sync();});
 setInterval(()=>{const p=$id('communityPanelAgenda');if(p&&p.getClientRects().length)sync();},800);
 sync();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(start,0),{once:true});else setTimeout(start,0);
})();
