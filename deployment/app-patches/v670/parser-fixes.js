/* v670: WhatsApp parser fixes, checked against every saved roster (deployment/tests/whatsapp, 25 formats).
   1. Club matching needs a distinctive shared word: "Kenari Toastmasters Club" no longer matches Empire Toastmasters
      Club just because both end in "Toastmasters Club".
   2. Before parsing, the pasted text is tidied: Indonesian labels (Tanggal, Waktu, Tempat, Tema, Pembicara) and
      month and day names; unlabelled ⏰ time and 📍 place lines; day-first dates (04/12/2026); "7.00 PM";
      project shorthands ("L3/P3 - Elective - X", "L5PE X", "Path | Project | L1P4 part 2", "(5-7 Min.)",
      "Speech 01"); "Workshop Session: Name - Title" read as the education session.
   3. After parsing: "1. Name - project - "title"" speaker lists with a separate numbered Evaluators list;
      quotes around a theme; "(open)", "TBA" and similar placeholders never become speakers; an unknown club
      keeps the name from the roster heading. */
(function(){
'use strict';
const base=window.agendaMeetingFromWhatsApp;
if(typeof base!=='function'||base.__v670)return;

/* ---------- 1. Club matching ---------- */
const GENERIC=new Set(['toastmaster','club','speaker','tmc','tm','meeting','roster','the','of','in','and','official','online','person','hybrid','family','members','member']);
const baseFind=window.agendaFindClubFromText;
if(typeof baseFind==='function'&&!baseFind.__v670){
 const strictFind=function(name){
  const hit=baseFind.apply(this,arguments);
  if(!hit)return hit;
  try{
   const tok=v=>(typeof agendaClubTokens==='function'?agendaClubTokens(v):String(v||'').toLowerCase().split(/[^a-z0-9]+/)).filter(t=>t&&!GENERIC.has(t));
   const mine=tok(name);if(!mine.length)return null;
   const names=(typeof clubIdentityNames==='function'?clubIdentityNames(hit):[hit.name]).flatMap(tok);
   return mine.some(t=>names.includes(t))?hit:null;
  }catch(_){return hit;}
 };
 strictFind.__v670=true;window.agendaFindClubFromText=strictFind;
}

/* ---------- 2. Tidy the pasted text ---------- */
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const ID_MONTH={januari:'January',februari:'February',maret:'March',april:'April',mei:'May',juni:'June',juli:'July',agustus:'August',september:'September',oktober:'October',november:'November',desember:'December'};
const ID_DAY={senin:'Monday',selasa:'Tuesday',rabu:'Wednesday',kamis:'Thursday',jumat:'Friday',"jum'at":'Friday',sabtu:'Saturday',minggu:'Sunday'};
const plainOf=line=>String(line).replace(/[⁠​⁦-⁩﻿]/g,'').replace(/^[^A-Za-z0-9]+/,'').replace(/[*_~`]/g,'').trim();
const labelled=p=>/^[A-Za-z][A-Za-z ()/&+.-]{0,30}\s*[:：]/.test(p);
function dateWords(s){
 s=s.replace(/\b(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\b/gi,m=>ID_MONTH[m.toLowerCase()]);
 s=s.replace(/\b(senin|selasa|rabu|kamis|jum'?at|sabtu|minggu)\b/gi,m=>ID_DAY[m.toLowerCase()]||m);
 return s.replace(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](20\d{2})\b/,(m,d,mo,y)=>(+mo>=1&&+mo<=12&&+d>=1&&+d<=31)?`${+d} ${MONTHS[+mo-1]} ${y}`:m);
}
function prep(raw){
 const out=[];
 for(let line of String(raw||'').replace(/\r\n?/g,'\n').split('\n')){
  let p=plainOf(line);
  /* Indonesian labels */
  const idLabel=p.match(/^(tanggal|hari\s*\/\s*tanggal|waktu|jam|tempat|lokasi|tema|pembicara\s*#?\s*(\d+))\s*[:：]\s*(.*)$/i);
  if(idLabel){
   const k=idLabel[1].toLowerCase();
   const label=/tanggal/.test(k)?'Date':/waktu|jam/.test(k)?'Time':/tempat|lokasi/.test(k)?'Venue':/tema/.test(k)?'Theme':`Speaker #${idLabel[2]} `;
   line=`${label}: ${idLabel[3]}`;p=plainOf(line);
  }
  /* Unlabelled ⏰ time and 📍 place lines */
  if(!labelled(p)&&/^\s*(?:⏰|🕐|🕑|🕒|🕓|🕔|🕕|🕖|🕗|🕘|🕙|🕚|🕛|⌚)/u.test(line)&&/\d/.test(p)){line='Time: '+p;p=plainOf(line);}
  else if(!labelled(p)&&/^\s*📍/u.test(line)&&p){line='Venue: '+p;p=plainOf(line);}
  /* Dates: Indonesian names, day-first numbers */
  if(/^(?:day\s*\/\s*)?date\s*[:：]/i.test(p)||/^\s*(?:📅|🗓)/u.test(line))line=dateWords(line);
  /* "7.00 PM" on a time line */
  if(/^time\s*[:：]/i.test(p))line=line.replace(/\b(\d{1,2})\.(\d{2})(\s*(?:AM|PM))\b/gi,'$1:$2$3');
  /* A single 24-hour start time ("Time: 19.00 WITA") -> "7:00 PM" (ranges like 19.00 - 21.00 are read already) */
  if(/^time\s*[:：]/i.test(p)&&!/\d\s*[-–—]\s*\d/.test(p)&&!/\b(?:AM|PM)\b/i.test(p))
   line=line.replace(/\b([01]?\d|2[0-3])[.:]([0-5]\d)\b/,(m,h,mm)=>{h=+h;return h>=12?`${h===12?12:h-12}:${mm} PM`:`${h===0?12:h}:${mm} AM`;});
  /* Project shorthands, on project lines only */
  if(/^(?:project|level\s*\/\s*project)\s*[:：]/i.test(p)){
   line=line
    .replace(/\bL(\d)\s*\/\s*P\d+\s*[-–—]\s*Elective\s*[-–—:]\s*/i,'L$1 Elective - ')
    .replace(/\bL(\d)\s*PE\s+(?=[A-Za-z])/,'L$1 Elective - ')
    
    .replace(/\((\d+)\s*[-–—]\s*(\d+)\s*Min\.?\s*\)/gi,'($1 - $2 Minutes)')
    .replace(/\bSpeech\s+0?(\d)\b/i,'Part 0$1')
    .replace(/\bBody Gestures\b/i,'Body Language');
  }
  /* "Project: Path | Project | L1P4 part 2" -> a Pathway line and "Project: L1P4 Project (2nd speech)" */
  const pipe=plainOf(line).match(/^project\s*[:：]\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*L(\d+)\s*P(\d+)\s*part\s*(\d)\b/i);
  if(pipe){const ord=pipe[5]==='1'?'1st':pipe[5]==='2'?'2nd':pipe[5]+'th';
   out.push(`Pathway: ${pipe[1].trim()}`);out.push(`Project: L${pipe[3]}P${pipe[4]} ${pipe[2].trim()} (${ord} speech)`);continue;}
  /* Workshop session line = the education session */
  const ws=p.match(/^workshop\s+session\s*[:：]\s*(.+?)\s+[-–—]\s+(.+)$/i);
  if(ws){out.push(`Education session: ${ws[1]}`);out.push(`Title: ${ws[2]}`);continue;}
  out.push(line);
 }
 return out.join('\n');
}

/* ---------- 3. After parsing ---------- */
const PLACEHOLDER=/^\(?\s*(?:open|tba|tbd|tbc|vacant|kosong|available|n\/?a|-+|–+|…+|\.+)\s*\)?$/i;
const isPlaceholder=v=>{const s=String(v||'').trim();return !s||PLACEHOLDER.test(s)||/^(?:d?tm)\s*[.…]+$/i.test(s);};
const unquote=s=>String(s||'').trim().replace(/^["“”'‘’](.+)["“”'‘’]$/,'$1').trim();
const templateFor=n=>n>=6?'marathon':n===5?'regular5':n===4?'regular4':n===3?'regular3':n===2?'regular2':'regular1';
function dashSpeakers(text){
 const lines=text.split('\n').map(plainOf);
 const head=lines.findIndex(l=>/^(?:prepared\s+speech(?:es)?|prepared\s+speakers?|speakers?)\s*:?\s*$/i.test(l));
 if(head<0)return [];
 const list=[];
 for(let i=head+1;i<lines.length;i++){
  const l=lines[i];if(!l){if(list.length)break;continue;}
  const m=String(text.split('\n')[i]).replace(/[*_~]/g,'').match(/^\s*(\d{1,2})\s*[.)]\s*(.+)$/);
  if(!m)break;
  const parts=m[2].split(/\s+[-–—]\s+/).map(x=>x.trim()).filter(Boolean);
  if(parts.length<2)break;
  const name=parts.shift();const last=parts[parts.length-1]||'';
  const title=/^["“'‘].*["”'’]$/.test(last)?unquote(parts.pop()):'';
  list.push({n:+m[1],name,title,project:parts.join(' - ')});
 }
 if(!list.length)return [];
 const ev=lines.findIndex(l=>/^evaluators?\s*:?\s*$/i.test(l));
 if(ev>=0)for(let i=ev+1;i<lines.length;i++){
  const m=String(text.split('\n')[i]).replace(/[*_~]/g,'').match(/^\s*(\d{1,2})\s*[.)]\s*(.+)$/);
  if(!m){if(lines[i])break;continue;}
  const s=list.find(x=>x.n===+m[1]);if(s)s.evaluator=m[2].trim();
 }
 return list.map(s=>{
  let rec={name:s.name,title:s.title,pathway:'',projectNum:'',projectName:s.project,time:'',evaluator:isPlaceholder(s.evaluator)?'':(s.evaluator||'')};
  try{if(typeof agendaSplitProject==='function'&&s.project){const sp=agendaSplitProject(s.project);rec.projectNum=sp.projectNum;rec.projectName=sp.projectName;}}catch(_){}
  try{if(typeof standardizeAgendaSpeakerRecord==='function')rec=standardizeAgendaSpeakerRecord(rec);}catch(_){}
  return rec;
 });
}
function headingName(text){
 for(const raw of text.split('\n').slice(0,6)){
  const p=plainOf(raw).replace(/[!✨🌴\s]+$/u,'').trim();
  if(!p)continue;
  if(/[:：]/.test(p)||p.length>70||!/\bclub\b/i.test(p))return '';
  return p.replace(/\s+(?:meeting(?:\s+roster)?|roster)\s*$/i,'').trim();
 }
 return '';
}
function post(rec,text){
 if(!rec)return rec;
 try{
  if(rec.theme)rec.theme=unquote(rec.theme);
  if(Array.isArray(rec.speakers)){
   const before=rec.speakers.length;
   if(!rec.speakers.length){const ds=dashSpeakers(text);if(ds.length)rec.speakers=ds;}
   rec.speakers=rec.speakers.filter(s=>s&&(!isPlaceholder(s.name)||s.title||s.projectNum||s.projectName));
   rec.speakers.forEach(s=>{if(isPlaceholder(s.evaluator))s.evaluator='';});
   if(rec.speakers.length!==before&&!(rec.template&&/edu/i.test(rec.template)))rec.template=templateFor(rec.speakers.length);
  }
  if(!rec.clubNumber){
   const h=headingName(text);
   if(h&&(!rec.clubName||/^toastmasters?\s+club$/i.test(rec.clubName)||/\s+meeting$/i.test(rec.clubName)))rec.clubName=h;
  }
 }catch(e){console.warn('v670 parser fixes',e);}
 return rec;
}

const fixed=function(raw){
 const text=prep(raw);
 return post(base.call(this,text),text);
};
fixed.__v670=true;
window.agendaMeetingFromWhatsApp=fixed;
try{agendaMeetingFromWhatsApp=fixed;}catch(_){}
const looks=window.agendaLooksLikeWhatsApp;
if(typeof looks==='function'&&!looks.__v670){
 const l2=function(raw){return looks(raw)||looks(prep(raw));};l2.__v670=true;window.agendaLooksLikeWhatsApp=l2;
 try{agendaLooksLikeWhatsApp=l2;}catch(_){}
}
})();
