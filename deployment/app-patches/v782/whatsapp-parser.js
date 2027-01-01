// Shared WhatsApp roster reader. Preserve the order of normalization, validation and enrichment.
(function(){
'use strict';

// 1. Normalize copied text once. Preserve unstripped lines for header and venue rules.
// 91-gap-indonesian-labels.txt: Indonesian labels and dates.
// 92-gap-numeric-date-7pm.txt: Numeric dates and single-hour starts.
// 94-gap-dotted-pm-time.txt: Dotted clock notation.
// 90-gap-emoji-header-dash-speakers.txt: Decorative prefixes and dash-separated speakers.
// 11-btc-workshop-session.txt: Workshop headings become education sessions.
// 17-makassar-official-bullets.txt: Official bullets and project codes.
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
function prepareText(raw){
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
function agendaStripWhatsAppFormatting(value){
  return String(value||'')
    .replace(/\*\*([^*]+)\*\*/g,'$1')
    .replace(/\*([^*]+)\*/g,'$1')
    .replace(/_([^_]+)_/g,'$1')
    .replace(/~([^~]+)~/g,'$1')
    // WhatsApp exports sometimes contain unmatched markdown markers around mixed speaker/evaluator lines.
    .replace(/[\*_~]+/g,'')
    .trim();
}
function agendaStripWhatsAppLinePrefix(value){
  // Remove decorative emoji/symbol prefixes while preserving ordinary punctuation inside values.
  return String(value||'').replace(/^[\s\u200B-\u200D\u2060\uFE0F\p{Extended_Pictographic}\u2022\u2023\u2043\u25E6\u2219]+/gu,'').replace(/^[\s\p{Extended_Pictographic}\uFE0F\u200D]+/gu,'').trim();
}

function plainLine(line){
  return agendaStripWhatsAppLinePrefix(agendaStripWhatsAppFormatting(line)).trim();
}
function hasRosterLayout(raw){
  const s=agendaCleanSmartText(raw);
  const plain=s.split('\n').map(x=>agendaStripWhatsAppLinePrefix(agendaStripWhatsAppFormatting(x))).join('\n');
  if(s.includes('\t'))return false;
  if(/(^|\n)\s*(meeting\s+roles?|roles?|role\s+takers(?:\s+needed)?|prepared speakers?|prepared speeches?|speakers?\s*(?:&|and)\s*evaluators?|speaker\s*#?\s*\d+|\d+\s*[.)-]\s*speaker\s*:)/im.test(plain))return true;
  if(/(^|\n)\s*(theme|wod|word of the day)\s*:/im.test(plain) && /(^|\n)\s*(tom|ttm|saa|sergeant|toastmaster|general evaluator|topicsmaster|table topics master|timer|grammarian)\b/im.test(plain))return true;
  if(/(^|\n)\s*\d+\s*[.)-]?\s*(?:tm|toastmaster)\b[^\n]*\/[^\n]*/im.test(plain))return true;
  if(/in[- ]person meeting/i.test(plain) && /(^|\n)\s*(tom|ge|ttm)\s*:/im.test(plain))return true;
  return false;
}
// 08-official-number-grace-registration.txt: Partial invitations can carry only a date, meeting number and venue.

function hasInvitationFields(raw){
      const s=String(raw||'').replace(/\r/g,'\n');
      if(s.includes('\t'))return false;
      let signals=0;
      if(/(^|\n)\s*(?:theme|meeting\s*theme)\s*[:：]/im.test(s))signals++;
      if(/(^|\n)\s*(?:wod|word\s+of\s+the\s+day)\s*[:：]/im.test(s))signals++;
      if(/(^|\n)\s*(?:date|meeting\s*date)\s*[:：]/im.test(s)||/\b(?:\d{1,2}\s+[A-Za-z]+|[A-Za-z]+\s+\d{1,2}(?:st|nd|rd|th)?)\s*,?\s*20\d{2}\b/i.test(s))signals++;
      if(/(^|\n)\s*(?:time|start\s*time)\s*[:：]/im.test(s))signals++;
      if(/(^|\n)\s*(?:venue|location)\s*[:：]/im.test(s)||/📍/u.test(s))signals++;
      if(/(?:meeting|mtg)\s*#\s*\d+/i.test(s))signals++;
      try{if(typeof agendaDetectWhatsAppClubName==='function'&&agendaDetectWhatsAppClubName(s.split(/\n/).map(x=>x.trim()).filter(Boolean)))signals++;}catch(_){ }
      return signals>=2;
}
function agendaLooksLikeWhatsApp(raw){
  if(hasRosterLayout(raw)||hasInvitationFields(raw))return true;
  const prepared=prepareText(raw);
  return prepared!==raw&&(hasRosterLayout(prepared)||hasInvitationFields(prepared));
}
function classify(plain){
  if(/role\s+takers\s+needed/i.test(plain)||/speakers?\s*(?:&|and)\s*evaluators?/i.test(plain)||/^\s*\d+\s*[.)-]?\s*(?:tm|toastmaster)\b[^\n]*\//im.test(plain))return 'promo-paired';
  if(/^\s*speaker\s*#?\s*\d+\s*$/im.test(plain)&&/^\s*name\s*:/im.test(plain))return 'emoji-block';
  if(/^\s*speaker\s*#\s*\d+\s*[:\-]/im.test(plain)||/meeting\s+roster/i.test(plain))return 'classic-roster';
  return 'flexible';
}
function agendaWhatsAppFormatSignature(raw){
  return classify(agendaCleanSmartText(raw).split('\n').map(plainLine).join('\n'));
}

// 02-surabaya-two-part-roster.txt, 09-stc-roster-with-split-details.txt and
// 10-stc-roster-only.txt: collect multiline labels before splitting speaker details.
function readSurabaya(original){
  const clean=s=>agendaStripWhatsAppFormatting(s).trim();
  const lines=original.split(/\r?\n/).map(clean);
  const next=i=>{while(++i<lines.length){if(lines[i])return i;}return -1;};
  let definition='',example='',online='';
  for(let i=0;i<lines.length;i++){
   let m=lines[i].match(/^(theme|wod|word of the day|meaning|example)\s*:\s*(.*)$/i);
   if(m){let value=m[2],j=i;if(!value){j=next(i);if(j>=0&&!/^[\w -]+\s*:/.test(lines[j])){value=lines[j];lines[j]='';}}
    const key=m[1].toLowerCase();
    if(key==='theme'){
     const k=next(j);if(k>=0&&!/^(?:wod|word of the day|meaning|example|role[ -]takers)\s*:/i.test(lines[k])&&!/^[\w -]+\s*:/.test(lines[k])){value+=': '+lines[k];lines[k]='';}
     lines[i]='Theme: '+value;
    }else if(key==='wod'||key==='word of the day'){lines[i]='WoD: '+value.replace(/^["“](.*?)["”](\s*\([^)]+\))?$/, '$1$2');}
    else {if(key==='meaning')definition=value;else example=value.replace(/^["“]|["”]$/g,'');lines[i]='';}
   }
   const venue=lines[i].match(/^onsite\s+at\s*[:：]?\s*(.+)$/i);if(venue)lines[i]='Venue: '+venue[1].replace(/`/g,'').trim();
   if(/^online\s+on\s+/i.test(lines[i])){online=lines[i].replace(/^online\s+on\s+/i,'');lines[i]='';}
  }
  return {text:lines.join('\n'),definition,example,online,original};
}
function finishSurabaya(record,{definition,example,online,original}){
   record.wordOfDay=record.wordOfDay||{};
   if(definition||example)record.wordOfDay.definition=[definition,example?'Example: '+example:''].filter(Boolean).join('\n\n');
   if(example)record.wordOfDay.example=example;
   if(online){record.onlinePlatform=online;record.meetingMode='hybrid';}
   if(/GMT\s*\+\s*7/i.test(original))record.timezone='WIB';
   record.source=Object.assign({},record.source,{rawText:original,parserVersion:10,formatStyle:'stc-roster'});
  }

// 11-btc-workshop-session.txt: match series only after workshop headings are normalized.
function selectSeries(record,input){
  try{
    const {clubByNo,seriesOf,SV,splitLoc,prof}=window.hdgMeetingSeries;
    const club=clubByNo(record.clubNumber),list=seriesOf(club);
    if(list.length<2)return;
    const names=SV()[club.id]?.names||{}, text=String(input||'').toLowerCase();
    const skip=new Set(String(club.name).toLowerCase().split(/\s+/));
    const hit=list.slice(1).find(item=>{
      const words=[item.short,splitLoc(item.location).venue,names[item.key],item.defName,item.title];
      return words.join(' ').toLowerCase().split(/[^a-z0-9]+/).some(word=>
        word.length>=5&&!/^(meeting|meetings|toastmasters|club|venue|varies)$/.test(word)&&
        !skip.has(word)&&text.includes(word));
    });
    if(!hit)return;
    record.meetingSeriesV500=hit.key;
    const profile=prof(club),venue=String(record.venue||'').trim().toLowerCase();
    const main=[profile.locationTitle,splitLoc(list[0].location).venue,profile.publicLocation];
    if(!venue||main.some(value=>String(value||'').trim().toLowerCase()===venue)){
      record.venue=hit.varies?'':(splitLoc(hit.location).venue||record.venue);
    }
  }catch(error){console.warn('v500 parse',error);}
}

// 2. Club and date. Reject a match based solely on generic words.
// 95-gap-unknown-club-matched.txt: Unrecognized club headings must not inherit a different club.
const GENERIC=new Set(['toastmaster','club','speaker','tmc','tm','meeting','roster','the','of','in','and','official','online','person','hybrid','family','members','member']);
function agendaClubTokens(value){
  return agendaStripWhatsAppFormatting(value).toLowerCase().replace(/toastmasters?/g,'toastmaster').replace(/speakers?/g,'speaker').replace(/[^a-z0-9]+/g,' ').trim().split(/\s+/).filter(Boolean);
}
function agendaFindClubFromText(name){
  const input=agendaClubTokens(name);
  if(!input.length)return null;
  const normInput=input.join(' ');
  // With distinct input tokens the overlap score cannot exceed one.
  // A first perfect match wins ties. Repeated tokens still need the full scan.
  const unique=new Set(input).size===input.length;
  const key=normalized(name);
  let best=null,bestScore=0;
  for(const c of (db.clubs||[])){
    if(unique&&bestScore===1)break;
    for(const identityName of clubIdentityNames(c)){
      const tokens=agendaClubTokens(identityName);
      if(!tokens.length)continue;
      const inter=input.filter(t=>tokens.includes(t)).length;
      const score=(2*inter)/(input.length+tokens.length);
      const normClub=tokens.join(' ');
      const exact=key===normalized(identityName);
      const boosted=exact?1:(normInput===normClub?1:(normClub.includes(normInput)||normInput.includes(normClub)?Math.max(score,.86):score));
      if(boosted>bestScore){bestScore=boosted;best=c;}
    }
  }

  if(bestScore<.62||!best)return null;
  const distinct=v=>agendaClubTokens(v).filter(t=>t&&!GENERIC.has(t));
  const names=clubIdentityNames(best).flatMap(distinct);
  return input.some(token=>!GENERIC.has(token)&&names.includes(token))?best:null;
}
function agendaDetectWhatsAppClubName(lines){
  const candidates=(lines||[]).slice(0,12);
  // First prefer an explicit roster header.
  for(const line of candidates){
    const clean=agendaStripWhatsAppFormatting(line).trim();
    const m=clean.match(/^(.+?)\s+(?:meeting\s+)?roster\s*$/i);
    if(m)return m[1].trim();
  }
  // Then look for a known club identity inside promotional headers.
  for(const line of candidates){
    let clean=agendaStripWhatsAppFormatting(line).trim();
    if(!clean || clean.length>140)continue;
    clean=clean.replace(/[!！\s]+$/g,'').trim();
    clean=clean
      .replace(/\s*[—–-]\s*(?:\d+(?:st|nd|rd|th)?\s+)?(?:official\s+)?meeting(?:\s*#?\d+)?\s*$/i,'')
      .replace(/\s*[—–-]\s*(?:in[- ]person\s+meeting|online\s+meeting|meeting).*$/i,'')
      .replace(/\s+(?:family|members?)\s*!?$/i,'')
      .replace(/[!✨🌴]+$/gu,'')
      .trim();
    // Role values like "General Evaluator: Sam (BSC)" and speaker titles
    // are never a club heading. Do not use other-club affiliations as evidence.
    if(/[:：]/.test(clean))continue;
    const explicitlyClubHeader=/\btoastmasters?\b|\bspeakers?\s+club\b|\bmeeting\s+roster\b|\bclub\s+meeting\b/i.test(clean);
    if(!explicitlyClubHeader){
      const key=normalized(clean);
      if(!(db.clubs||[]).some(c=>clubIdentityNames(c).some(alias=>normalized(alias)===key)))continue;
    }
    const hit=agendaFindClubFromText(clean);
    if(hit)return hit.name||clean;
    if(/toastmasters?/i.test(clean) && !/:/.test(clean))return clean;
    if(/club/i.test(clean) && !/:/.test(clean) && !/theme|roles|speaker/i.test(clean))return clean;
  }
  return '';
}
function agendaParseWhatsAppMeetingStart(value){
  const s=agendaStripWhatsAppFormatting(value).replace(/\s+/g,' ').trim();
  // Regional 24-hour notation: Time: 19.00 - 21.00 WITA (UTC +8).
  const clock=s.match(/\b([01]?\d|2[0-3])[.:]([0-5]\d)\s*[-–—]\s*([01]?\d|2[0-3])[.:]([0-5]\d)\b/);
  if(clock){const hr=Number(clock[1]);return `${hr%12||12}:${clock[2]} ${hr>=12?'PM':'AM'}`;}
  let m=s.match(/\b(\d{1,2})(?::(\d{2}))?\s*[-–—]\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\b/i);
  if(m)return `${Number(m[1])}:${m[2]||'00'} ${m[5].toUpperCase()}`;
  m=s.match(/\b(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\b/i);
  if(m)return `${Number(m[1])}:${m[2]||'00'} ${m[3].toUpperCase()}`;
  return '';
}

// 3. Role aliases and the section-sensitive reader. A speaker name can be followed by
// a role, a project, an evaluator or a continuation line, so scan in roster order.
// 18-makassar-greeting-meet-link.txt: Unlabelled meeting headers and venue links.
// 10-stc-roster-only.txt: Role-only copy and vacant posts.
// 15-bali-speakers-roster-filled.txt: Names, mentions and meeting roles.
function agendaWhatsAppPerson(value){
  let raw=agendaStripWhatsAppFormatting(value).replace(/[\u2066-\u2069]/g,'').trim();
  raw=raw.replace(/\s+/g,' ');
  const cleanPerson=(v)=>{
    let s=String(v||'').replace(/^@\s*/,'').replace(/^~\s*/,'').trim();
    let cred='';{const lead=s.match(/^(dtm|tm)\b\.?\s*[:-]?\s*(?=\S)/i);if(lead)cred=lead[1].toUpperCase();}
    s=s.replace(/^(?:dtm|tm|toastmaster)\s*[.:-]?\s*/i,'').trim();
    s=s.replace(/\s*[-–—]\s*$/,'').replace(/[,:;.]+$/,'').trim();
    {const sp=agendaSplitCredentialV606(s);if(sp.credential){if(sp.credential==='DTM'||!cred)cred=sp.credential;s=sp.name+(sp.paren?' '+sp.paren:'');}}
    if(!s || !/[\p{L}]/u.test(s) || /^[.·•…:_\-–—\s]+$/.test(s) || /^(?:tba|open|needed|vacant|available|unassigned|to be announced|none)$/i.test(s))return '';
    return cred?agendaCanonNameV606(`${s}, ${cred}`):s;
  };
  // Capture WhatsApp @mention text. Keep the typed nickname/name before it for display.
  const mentionMatch=raw.match(/@\s*([^@]+?)\s*$/);
  const mention=cleanPerson(mentionMatch?mentionMatch[1]:'');
  let display=cleanPerson(mentionMatch?raw.slice(0,mentionMatch.index):raw);
  if(!display)display=mention;
  return {display,identityHint:mention};
}
function agendaWhatsAppRoleKey(label){
  let s=agendaStripWhatsAppFormatting(label).toLowerCase();
  s=s.replace(/[–—]/g,'-')
    .replace(/[()\[\]{}]/g,' ')
    .replace(/[+&/]/g,' and ')
    .replace(/[^a-z0-9 -]+/g,' ')
    .replace(/\s+/g,' ')
    .trim();
  // Common shorthand / parenthetical aliases are deliberately tolerated.
  if(/\b(?:acting|interim|temporary)\b/.test(s)&&/\bpresident\b/.test(s))return 'actingPresident';
  if(/\b(?:acting|interim|temporary)\b/.test(s)&&( /\bsergeant\b/.test(s) || /\bsaa\b/.test(s)))return 'actingSaa';
  if(/\bsergeant\b/.test(s)&&/\barms\b/.test(s) || /^(saa|sergeant at arms|sergeant of arms)$/.test(s))return 'saa';
  if(/\bpresident\b/.test(s) || /^(prez|pres)$/.test(s))return 'president';
  if(/^tom$/.test(s) || (/\btoastmaster/.test(s) && !/table topics/.test(s)))return 'tom';
  if(/^ge$/.test(s) || /\bgeneral evaluator\b/.test(s))return 'ge';
  if(/^ttm$/.test(s) || /\btopicsmaster\b/.test(s) || /\btopics master\b/.test(s) || /\btable topics? master\b/.test(s))return 'ttm';
  if(/\bgrammarian\b/.test(s))return 'grammarian';
  if(/\bah\b.*\bcounter\b/.test(s))return 'ahCounter';
  if(/^(?:zoom master|zoom host)$/.test(s))return 'zoomMaster';
  if(/^timer$/.test(s) || /\bmeeting timer\b/.test(s))return 'timer';
  if(/\bballot\b/.test(s))return 'ballotCounter';
  if(/^tte$/.test(s) || /\btable topics evaluator\b/.test(s))return 'tableTopicsEvaluator';
  if(/\bregistration\b/.test(s))return 'registration';
  if(/\bdocumentation\b/.test(s) || /\bphotograph/.test(s))return 'documentation';
  if(/\bguest greeter\b/.test(s) || /^greeter$/.test(s))return 'guestGreeter';
  return '';
}

function readRoster(raw){
  const cleaned=agendaCleanSmartText(raw);
  const rawLines=cleaned.split('\n').map(x=>x.trim());
  const normalizedLines=rawLines.map(plainLine);
  const lines=normalizedLines.filter(Boolean);
  const formatStyle=classify(normalizedLines.join('\n'));
  const headerClubName=agendaDetectWhatsAppClubName(lines);
  const matchedClub=agendaFindClubFromText(headerClubName);
  const selectedNumber=normalized($('agendaImportClub')?.value);
  const selectedClub=matchedClub?null:(db.clubs||[]).find(c=>normalized(c.number)===selectedNumber);
  const club=matchedClub||selectedClub||null; // Never guess the first club merely because the message has no heading.
  if(matchedClub && $('agendaImportClub'))$('agendaImportClub').value=matchedClub.number;

  let meetingDate='',theme='',word='',wordPartOfSpeech='',section='header',venue='',parsedStartTime='',parsedEndTime='',meetingNumber='',gracePeriodSeconds=null;
  const roles={saa:'',president:'',actingPresident:'',actingSaa:'',tom:'',ttm:'',ge:'',grammarian:'',ahCounter:'',timer:'',ballotCounter:'',tableTopicsEvaluator:'',registration:'',documentation:'',guestGreeter:''};
  // Explicit blank placeholders mean "still needed", not "use an old club officer".
  const explicitlyVacantRoles=new Set();
  const identityHints={roles:{},speakers:[]};
  const speakers=[];
  let current=null;

  const cleanValue=(v)=>agendaStripWhatsAppFormatting(v).replace(/[\u2066-\u2069]/g,'').replace(/^[-–—]\s*/,'').trim();
  const assignPerson=(target,key,value)=>{
    const person=agendaWhatsAppPerson(cleanValue(value));
    target[key]=person.display;
    return person.identityHint;
  };
  const flushSpeaker=()=>{
    if(current && (current.name||current.title||current.projectNum||current.projectName||current.evaluator)){
      const standardized=standardizeAgendaSpeakerRecord(current);
      // Roster and detail messages may repeat a numbered speaker. Keep roster identity,
      // and merge only populated details into that same numbered slot.
      const existing=speakers.findIndex(s=>current.sourceNumber!=null&&s.sourceNumber===current.sourceNumber);
      if(existing<0){
        speakers.push(standardized);
        identityHints.speakers.push(current._identityHints||{});
      }else{
        const prior=speakers[existing];
        const filled=Object.fromEntries(Object.entries(standardized).filter(([key,value])=>key!=='_identityHints'&&value!==''&&value!=null));
        speakers[existing]={...prior,...filled,name:prior.name||standardized.name,evaluator:prior.evaluator||standardized.evaluator};
        identityHints.speakers[existing]={...(current._identityHints||{}),...Object.fromEntries(Object.entries(identityHints.speakers[existing]||{}).filter(([,v])=>v))};
      }
    }
    current=null;
  };

  for(let li=0;li<rawLines.length;li++){
    const line=normalizedLines[li];
    if(!line)continue;

    if(/^(?:meeting\s+)?roles?\s*:?[!\s]*$/i.test(line)||/^role[\s-]+takers(?:\s+needed)?\s*:?[!\s]*$/i.test(line)){flushSpeaker();section='roles';continue;}
    if(/^(?:prepared\s+speakers?|prepared\s+speech(?:es)?|speakers?|speakers?\s*(?:&|and)\s*evaluators?)\s*:?[!\s]*$/i.test(line)){flushSpeaker();section='speakers';continue;}

    if(!meetingDate && section==='header'){
      const dateCandidate=line.replace(/^(?:day\s*\/\s*)?date\s*[:：]\s*/i,'').trim();
      if(/\b(?:\d{1,2}\s+[A-Za-z]+|[A-Za-z]+\s+\d{1,2}(?:st|nd|rd|th)?)\s*,?\s*\d{4}\b/i.test(dateCandidate))meetingDate=agendaParseDate(dateCandidate);
    }
    if(section==='header' && !parsedStartTime && (/^time\s*[:：]/i.test(line)||/^\d{1,2}(?::\d{2})?\s*[-–—]/.test(line))){
      parsedStartTime=agendaParseWhatsAppMeetingStart(line);
      const range=line.match(/\b(\d{1,2})[.:](\d{2})\s*[-–—]\s*(\d{1,2})[.:](\d{2})\b/);
      if(range){
        const format24=(h,m)=>{const hour=Number(h);return `${hour%12||12}:${m} ${hour>=12?'PM':'AM'}`;};
        parsedEndTime=format24(range[3],range[4]);
      }
      if(!parsedEndTime){
        const periodRange=line.match(/\b(\d{1,2})(?::(\d{2}))?\s*[-–—]\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\b/i);
        if(periodRange)parsedEndTime=`${Number(periodRange[3])}:${periodRange[4]||'00'} ${periodRange[5].toUpperCase()}`;
      }
    }
    if(!meetingNumber){const no=line.match(/(?:^|[–—-]\s*)(\d+)(?:st|nd|rd|th)?\s+official\s+meeting\b/i);if(no)meetingNumber=no[1];}
    if(gracePeriodSeconds===null){const grace=line.match(/^grace\s+period\s*[:：]\s*(\d+)\s*(?:seconds?|secs?|s)?/i);if(grace)gracePeriodSeconds=Number(grace[1]);}
    let vm=line.match(/^(?:venue|location)\s*[:：]\s*(.*)$/i);
    if(vm){venue=cleanValue(vm[1]);continue;}
    if(!venue && section==='header' && parsedStartTime){
      const previous=normalizedLines.slice(0,li).reverse().find(Boolean)||'';
      const adjacentToTime=/(?:^time\s*[:：]|^\d{1,2}(?::\d{2})?\s*[-–—]\s*\d)/i.test(previous);
      if(agendaIsUnlabelledVenueV398(line,{afterTime:true,beforeProgram:true,section,profile:publicClubProfile(club||{}),club,adjacentToTime})){
        venue=cleanValue(line);continue;
      }
    }

    let m=line.match(/^(?:meeting\s+)?theme\s*[:：]\s*(.*)$/i);
    if(m){theme=cleanValue(m[1]);if(section==='header')theme=agendaQuotedThemeSubtitleV463(theme,rawLines,li);continue;}
    m=line.match(/^(?:wod|word\s+of\s+the\s+day)\s*[:：]\s*(.*)$/i);
    if(m){
      const value=cleanValue(m[1]);
      const pos=value.match(/^(.+?)\s*\((noun|verb|adjective|adverb|pronoun|preposition|interjection|conjunction)\)\s*$/i);
      word=pos?pos[1].trim():value;
      if(pos)wordPartOfSpeech=pos[2].toLowerCase();
      continue;
    }

    // 06-mtc-numbered-speaker-colon.txt: Numbered speaker and colon.
    m=line.match(/^(\d{1,2})\s*[.)\-:]?\s*speaker\s*[:：]\s*(.+)$/i);
    if(m){
      flushSpeaker();section='speakers';
      const person=agendaWhatsAppPerson(cleanValue(m[2]));
      current={sourceNumber:Number(m[1]),name:person.display,title:'',pathway:'',projectNum:'',projectName:'',time:'',evaluator:'',_identityHints:{speaker:person.identityHint}};
      continue;
    }
    // 04-style-a-speaker-hash.txt: Speaker number with a hash.
    m=line.match(/^speaker\s*#?\s*(\d+)\s*[:\-]\s*(.*)$/i);
    if(m){
      flushSpeaker();section='speakers';
      const person=agendaWhatsAppPerson(cleanValue(m[2]));
      current={sourceNumber:Number(m[1]),name:person.display,title:'',pathway:'',projectNum:'',projectName:'',time:'',evaluator:'',_identityHints:{speaker:person.identityHint}};
      continue;
    }
    // 05-style-b-speaker-then-name.txt: Speaker name on the next line.
    m=line.match(/^speaker\s*#?\s*(\d+)\s*$/i);
    if(m){
      flushSpeaker();section='speakers';
      current={sourceNumber:Number(m[1]),name:'',title:'',pathway:'',projectNum:'',projectName:'',time:'',evaluator:'',_identityHints:{}};
      continue;
    }
    // 03-magical-bali-tm-pairs.txt: Speaker and evaluator on one line.
    m=line.match(/^(\d+)\s*[.)-]?\s*((?:dtm|tm|toastmaster)\b.*)$/i);
    if(m && (section==='speakers'||/\//.test(m[2]))){
      const pair=m[2].split(/\s*\/\s*/);
      if(pair.length){
        flushSpeaker();section='speakers';
        const sp=agendaWhatsAppPerson(pair.shift()||'');
        const ev=agendaWhatsAppPerson(pair.join(' / '));
        current={sourceNumber:Number(m[1]),name:sp.display,title:'',pathway:'',projectNum:'',projectName:'',time:'',evaluator:ev.display,_identityHints:{speaker:sp.identityHint,evaluator:ev.identityHint}};
        continue;
      }
    }

    // 09-stc-roster-with-split-details.txt: Numbered detail blocks merge with the earlier roster by speaker.
    m=line.match(/^(\d{1,2})\s*[.)]\s*([^:：]+)$/);
    if(m && section==='speakers'){
      const bare=v=>normalized(String(v||'').replace(/\([^)]*\)/g,'').replace(/(?:,\s*|\s+)(?:DTM|TM)\b.*$/i,''));
      const known=[...speakers,...(current?[current]:[])];
      const byName=known.find(s=>bare(s.name)&&bare(s.name)===bare(cleanValue(m[2])));
      const target=byName||known.find(s=>s.sourceNumber===Number(m[1]));
      if(target){
        flushSpeaker();
        current={sourceNumber:target.sourceNumber,name:'',title:'',pathway:'',projectNum:'',projectName:'',time:'',evaluator:'',_identityHints:{}};
        continue;
      }
    }
    // Numbered STC evaluator lines attach to the stated speaker, even out of order.
    m=line.match(/^evaluator\s*#?\s*(\d+)\s*[:：-]\s*(.*)$/i);
    if(m){
      const target=current&&current.sourceNumber===Number(m[1])?current:speakers.find(s=>s.sourceNumber===Number(m[1]));
      if(target){const p=agendaWhatsAppPerson(cleanValue(m[2]));target.evaluator=p.display;
        if(target===current)current._identityHints.evaluator=p.identityHint;
        else {const index=speakers.indexOf(target);identityHints.speakers[index]=identityHints.speakers[index]||{};identityHints.speakers[index].evaluator=p.identityHint;}}
      continue;
    }
    if(section==='speakers' && current){
      m=line.match(/^name\s*:\s*(.*)$/i);
      if(m){const p=agendaWhatsAppPerson(cleanValue(m[1]));current.name=p.display;current._identityHints.speaker=p.identityHint;continue;}
      m=line.match(/^(?:title|tit+le|tilte|titel)\s*:\s*(.*)$/i); if(m){current.title=agendaIsPlaceholder(cleanValue(m[1]))?'':cleanValue(m[1]);continue;}
      m=line.match(/^project\s*:\s*(.*)$/i);
      if(m){
        const parsed=agendaParseWhatsAppProject(cleanValue(m[1]));
        current.projectRawV536=cleanValue(m[1]);current.projectTimeGivenV536=/\(\s*\d+\s*[-–—]\s*\d+/.test(cleanValue(m[1]));
        current.pathway=parsed.pathway||current.pathway;
        current.projectNum=parsed.projectNum||current.projectNum;
        current.projectName=parsed.projectName||current.projectName;
        current.time=parsed.time||current.time;
        continue;
      }
      m=line.match(/^path(?:way)?\s*:\s*(.*)$/i); if(m){current.pathway=agendaNormalizePathwayName(cleanValue(m[1]).replace(/\s*\(third[- ]?pathways?\)\s*$/i,''));continue;}
      m=line.match(/^level\s*\/\s*project\s*:\s*(.*)$/i);
      if(m){const parsed=agendaParseWhatsAppLevelProject(cleanValue(m[1]));current.projectNum=parsed.projectNum||current.projectNum;current.projectName=parsed.projectName||current.projectName;continue;}
      m=line.match(/^(?:time|duration|length)\s*[:：]\s*(.*)$/i); if(m){current.time=agendaNormalizeSpeechTime(cleanValue(m[1]));continue;}
      m=line.match(/^evaluator\s*:\s*(.*)$/i);
      if(m){const p=agendaWhatsAppPerson(cleanValue(m[1]));current.evaluator=p.display;current._identityHints.evaluator=p.identityHint;continue;}
    }

    if(section!=='speakers'){
      m=line.match(/^([^:：]{2,80})\s*[:：]\s*(.*)$/);
      if(m){
        const label=m[1],value=m[2];
        const key=agendaWhatsAppRoleKey(label);
        if(key){
          const hint=assignPerson(roles,key,value);
          if(roles[key])explicitlyVacantRoles.delete(key);
          else explicitlyVacantRoles.add(key);
          if(hint)identityHints.roles[key]=hint;
          const normLabel=agendaStripWhatsAppFormatting(label).toLowerCase();
          if(/registration/.test(normLabel)&&/ballot/.test(normLabel)){
            roles.registration=roles[key];identityHints.roles.registration=hint||'';
            roles.ballotCounter=roles[key];identityHints.roles.ballotCounter=hint||'';
          }
          section='roles';continue;
        }
      }
    }
  }
  flushSpeaker();

  const p=publicClubProfile(club||{});
  const record={
    id:`agenda-${normalized(club?.number||headerClubName||'club')}-${meetingDate||Date.now()}`,
    clubNumber:club?.number||'',
    clubName:matchedClub?.name||headerClubName||club?.name||'Toastmasters Club',
    area:club?.area||'',
    meetingDate,
    nextMeetingDate:'',
    startTime:parsedStartTime||(club?meetingTimeLabel(p.meetingSchedule||''):'')||'',
    endTime:parsedEndTime||'',
    timezone:/\bWITA\b/i.test(cleaned)?'WITA':/\bWIB\b/i.test(cleaned)?'WIB':/\bWIT\b/i.test(cleaned)?'WIT':(club?clubTimezoneInfo(club,p).alias:''),
    theme,
    wordOfDay:{word,pronunciation:wordPartOfSpeech,definition:''},
    meetingNumber,
    venue,
    roles,
    speakers:speakers.map(s=>{const copy=standardizeAgendaSpeakerRecord(s);delete copy._identityHints;return copy;}),
    education:null,
    source:{type:'whatsapp-paste',clubHeader:headerClubName,importedAt:new Date().toISOString(),parserVersion:9,normalization:"emoji-discarded-text-only-v398",clubDetection:matchedClub?"known-heading":selectedClub?"selected-club":"unidentified",formatStyle,identityHints,gracePeriodSeconds}
  };
  const speakerCount=record.speakers.length;
  record.template=speakerCount>=6?'marathon':speakerCount===5?'regular5':speakerCount===4?'regular4':speakerCount===3?'regular3':speakerCount===2?'regular2':'regular1';
  if(club)agendaEnrichWithClubDefaults(record,club);
  // Restore advertised vacancies after default enrichment (especially SAA).
  for(const key of explicitlyVacantRoles)record.roles[key]='';
  if(headerClubName&&!matchedClub)record.clubName=headerClubName;

  agendaLinkMeetingIdentities(record,club);
  const hints=record.source?.identityHints||identityHints;
  Object.entries(hints.roles||{}).forEach(([role,hint])=>{
    if(!hint || record.identityLinks?.roles?.[role])return;
    const hit=resolveMemberIdentity(hint,record.clubNumber);
    if(hit){
      record.identityLinks=record.identityLinks||{roles:{},speakers:[]};
      record.identityLinks.roles=record.identityLinks.roles||{};
      record.identityLinks.roles[role]={memberKey:hit.key,memberId:hit.memberId,canonicalName:hit.canonicalName};
    }
  });
  (hints.speakers||[]).forEach((hint,i)=>{
    const s=record.speakers[i];if(!s)return;
    record.identityLinks=record.identityLinks||{roles:{},speakers:[]};
    record.identityLinks.speakers=record.identityLinks.speakers||[];
    record.identityLinks.speakers[i]=record.identityLinks.speakers[i]||{};
    if(hint?.speaker && !record.identityLinks.speakers[i].speaker){
      const hit=resolveMemberIdentity(hint.speaker,record.clubNumber);
      if(hit){s.memberKey=hit.key;s.memberId=hit.memberId;s.canonicalName=hit.canonicalName;record.identityLinks.speakers[i].speaker={memberKey:hit.key,memberId:hit.memberId,canonicalName:hit.canonicalName};}
    }
    if(hint?.evaluator && !record.identityLinks.speakers[i].evaluator){
      const hit=resolveMemberIdentity(hint.evaluator,record.clubNumber);
      if(hit){s.evaluatorMemberKey=hit.key;s.evaluatorMemberId=hit.memberId;s.evaluatorCanonicalName=hit.canonicalName;record.identityLinks.speakers[i].evaluator={memberKey:hit.key,memberId:hit.memberId,canonicalName:hit.canonicalName};}
    }
  });
  record.warnings=agendaValidateMeeting(record);
  if(headerClubName&&!matchedClub)record.warnings.unshift(`Club “${headerClubName}” was not matched automatically; selected club defaults were used.`);
  return record;
}

// 4. Speaker details, project codes and electives.
// 13-magical-bali-l3-elective-dash.txt: Level and elective separated by a dash.
// 14-magical-bali-reordered-tm-placeholder.txt: Reordered speaker fields with placeholders.
// 16-bali-speakers-roster-empty-details.txt: Empty detail fields.
function agendaParseWhatsAppProject(value){
  let s=agendaStripWhatsAppFormatting(value).trim();
  let time='';
  // A time range is often embedded at the end of the Project line.
  const tm=s.match(/\(\s*(\d+)\s*[-–—]\s*(\d+)\s*(?:mins?|minutes?)?\s*\)\s*$/i);
  if(tm){time=`${tm[1]} - ${tm[2]} minutes`;s=s.slice(0,tm.index).trim();}
  let pathway='',projectNum='',projectName='';
  // Some clubs number projects 01-04 without the Pathways code, using legacy names.
  // Only map to a Pathways code when the project NAME corroborates it.
  const numbered=s.match(/^0?([1-9]\d?)\s*[-–—:]\s*(.+)$/);
  if(numbered){
    const n=Number(numbered[1]);
    let name=numbered[2].trim();
    let code='';
    if(n===1 && /^ice\s*break(?:ing|er)$/i.test(name)){code='L1P1';name='Ice Breaker';}
    else if(n===2 && /^(?:writing\s+a\s+)?speech\s+with\s+purpose$/i.test(name)){code='L1P2';name='Writing a Speech with Purpose';}
    else if(n===3 && /^(?:introduction\s+to\s+)?(?:vocal\s+variety\s*(?:&|and)\s*body\s+language|body\s+language\s*(?:&|and)\s*vocal\s+variety)$/i.test(name)){code='L1P3';name='Introduction to Vocal Variety and Body Language';}
    else if(n===4 && /^evaluation\s*(?:&|and)\s*feedback\s*[-–—:]?\s*(?:part\s*)?0?1$/i.test(name)){code='L1P4a';name='Evaluation and Feedback (1st speech)';}
    else if(n===4 && /^evaluation\s*(?:&|and)\s*feedback\s*[-–—:]?\s*(?:part\s*)?0?2$/i.test(name)){code='L1P4b';name='Evaluation and Feedback (2nd speech)';}
    else if(/^evaluation\s*(?:&|and)\s*feedback$/i.test(name)){code='L1P4';name='Evaluation and Feedback';}
    // If unfamiliar, preserve original project title; the two-digit heading is not proof of a Pathways level.
    return {pathway,...standardizeAgendaProjectFields(code,name,time,pathway)};
  }
  // Pathway/L2P3-Project Name
  let m=s.match(/^(.+?)\s*\/\s*(L\d+[PE]\d+[A-Za-z]?)\s*[-–—:]\s*(.+)$/i);
  if(m){pathway=agendaNormalizePathwayName(m[1]);projectNum=m[2].toUpperCase();projectName=m[3].trim();return {pathway,...standardizeAgendaProjectFields(projectNum,projectName,time,pathway)};}
  // L2P3-Project Name
  m=s.match(/^(L\d+[PE]\d+[A-Za-z]?)\s*[-–—:]\s*(.+)$/i);
  if(m){projectNum=m[1].toUpperCase();projectName=m[2].trim();return {pathway,...standardizeAgendaProjectFields(projectNum,projectName,time,pathway)};}
  const base=agendaSplitProject(s);
  return {pathway,...standardizeAgendaProjectFields(base.projectNum,base.projectName,time)};
}

function agendaParseWhatsAppLevelProject(value){
  let s=agendaStripWhatsAppFormatting(value).trim();
  if(!s)return {projectNum:'',projectName:''};
  let projectName='';
  const paren=s.match(/\(([^)]+)\)\s*$/);
  if(paren){projectName=paren[1].trim();s=s.slice(0,paren.index).trim();}
  let result={projectNum:'',projectName:''};
  let m=s.match(/^(?:level\s*)?l?(\d+)\s*\/\s*(?:project\s*)?p?\s*(\d+[A-Za-z]?)\s*$/i);
  if(m){
    const code=`L${m[1]}P${m[2]}`;
    // Common club shorthand such as 1/P4 means Level 1, Project 4.
    result={projectNum:code,projectName:projectName||(standardProjectKey(code)==='L1P4'?'Evaluation and Feedback':'')};
  }
  else if((m=s.match(/^l(\d+)\s*p(\d+[A-Za-z]?)\s*[-–—:]?\s*(.*)$/i))){
    const code=`L${m[1]}P${m[2]}`;
    result={projectNum:code,projectName:projectName||m[3].trim()||(standardProjectKey(code)==='L1P4'?'Evaluation and Feedback':'')};
  }
  else if((m=s.match(/^(?:level\s*)?(\d+)\s*\/\s*(.+)$/i))){
    const level=m[1],rest=m[2].trim();
    if(/^ice\s*breaker$/i.test(rest))result={projectNum:`L${level}P1`,projectName:'Ice Breaker'};
    else{
      const p=rest.match(/^(?:project\s*)?p?\s*(\d+[A-Za-z]?)\s*[-–—:]?\s*(.*)$/i);
      if(p){
        const code=`L${level}P${p[1]}`;
        result={projectNum:code,projectName:projectName||p[2].trim()||(standardProjectKey(code)==='L1P4'?'Evaluation and Feedback':'')};
      }
      else result={projectNum:`L${level}`,projectName:projectName||rest};
    }
  }else{
    const base=agendaSplitProject(s);
    result={projectNum:base.projectNum,projectName:projectName||base.projectName};
  }
  const standardized=standardizeAgendaProjectFields(result.projectNum,result.projectName,'');
  return {projectNum:standardized.projectNum,projectName:standardized.projectName};
}
 const list=()=>{try{return ALL_PATHWAYS||[];}catch(_){return [];}};
 const esc=s=>String(s).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 function infer(text){const t=String(text||'');if(!t.trim())return null;
  for(const p of list().slice().sort((a,b)=>b.name.length-a.name.length)){const re=new RegExp('(^|[^A-Za-z])('+esc(p.name)+')(?![A-Za-z])','i');if(re.test(t))return {name:p.name,rest:t.replace(re,'$1')};}
  for(const p of list()){if(!p.code)continue;const c=esc(p.code);
   const re=new RegExp('(^|[\\s(\\[/·\\-])\\(?('+c+')\\)?(?=\\s*(?:[-·:/]\\s*)?(?:L(?:evel)?\\s*\\d|\\d|$|[)\\]]))');if(re.test(t))return {name:p.name,rest:t.replace(new RegExp('\\(?\\b'+c+'\\b\\)?'),'')};}
  return null;}
 const tidy=s=>String(s||'').replace(/\(\s*\)/g,'').replace(/\s*[-–·:|]\s*(?=[-–·:|]|$)/g,'').replace(/^\s*[-–·:|]\s*/,'').replace(/\s{2,}/g,' ').trim();
 const CODE=/\b(?:L(?:evel)?\s*(\d)\s*[\/\-·,\s]*\s*(?:P(?:roject)?|E(?:lective)?)?\s*(\d{1,2})([ab])?|(\d)\s*\/\s*(\d{1,2})([ab])?)(?![\d])/i;
 const NOISE=/\b(?:elective|required|project|level|speech|pathways?)\b/gi;
 const REFLECT=/\breflect(?:ion)?\b(?:\s+on\s+(?:your|my|the)\s+path(?:way)?)?|\bfinal\s+(?:project|speech)\b|\bpath(?:way)?\s+completion\b/i;
 const norm=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 function catalogue(path){let list=[];try{list=path?pathwayProjectChoices(path):[];}catch(_){}if(!list.length){try{list=[...COMMON_LEVEL1_PROJECTS];}catch(_){}}return list;}
 function byName(list,name){const k=norm(name);if(!k)return null;let aliases=new Set([k]);try{aliases=projectNameAliases(name);}catch(_){}
  return list.find(p=>aliases.has(normalized(p.name))||norm(p.name)===k)||list.find(p=>k.length>=8&&(norm(p.name).startsWith(k)||k.startsWith(norm(p.name))))||null;}
 function resolve(sp){
  /* v536: use the roster's own Project line (the first pass guessed a project before the pathway was known) */
  const raw=String(sp.projectRawV536||'').replace(/\(\s*\d+\s*[-–—]\s*\d+\s*(?:mins?|minutes?)?\s*\)\s*$/i,'').trim();
  const given=!!sp.projectTimeGivenV536;delete sp.projectRawV536;delete sp.projectTimeGivenV536;
  if(raw){const keep={n:sp.projectNum,m:sp.projectName,t:sp.time};if(!given)sp.time='';
   sp.projectNum='';sp.projectName=raw;resolve2(sp);if(!sp.projectNum&&sp.projectName===raw){sp.projectNum=keep.n;sp.projectName=keep.m;if(!sp.time)sp.time=keep.t;}return;}
  resolve2(sp);}
 function resolve2(sp){const text=[sp.projectNum,sp.projectName].filter(v=>String(v||'').trim()).join(' - ');if(!text.trim())return;
  const list=catalogue(sp.pathway);const m=text.match(CODE);
  let level='',num='',sub='';if(m){level=m[1]||m[4];num=m[2]||m[5];sub=(m[3]||m[6]||'').toLowerCase();}
  let rest=(m?text.replace(m[0],' '):text).replace(NOISE,' ').replace(/[-–·:|\/,()]+/g,' ').replace(/\s{2,}/g,' ').trim();
  /* a name the older parser guessed from a legacy / vintage table ("Speech Number 6 — …", "Project 9: …") is not the roster's text */
  if(rest&&!byName(list,rest)&&!REFLECT.test(rest)){try{const pw=pathwayMeta(sp.pathway);const legacy=(allKnownPathwayProjects()||[]).some(p=>norm(p.name)===norm(sp.projectName)||norm(p.name)===norm(rest));if(legacy&&(!pw||pw.category==='current'||!sp.pathway))rest='';}catch(_){}}
  const isE=m&&/^L(?:evel)?\s*\d\s*[\/\-·,\s]*\s*E/i.test(m[0]);
  const code=m&&level&&num?`L${level}${isE?'E':'P'}${num}${sub}`:'';
  /* keep the roster's own wording for names not in the catalogue ("My Custom Elective"); "Elective 1" style labels count as no name */
  let given=(m?text.replace(m[0],' '):text).replace(/^[\s\-–·:|\/,()]+|[\s\-–·:|\/,()]+$/g,'').replace(/^(?:elective|required)\b[\s\-–·:]*/i,'').trim();
  if(/^elective\s*\d*$/i.test(given)||/^\d*$/.test(given))given='';
  const PART=/\b(?:1st|2nd|3rd|first|second|third|both|speech\s*\d|part\s*\d)\b/i;
  const nameArg=PART.test(given)?given:rest?(byName(list,rest)||REFLECT.test(rest)?rest:given):'';
  let hit=null;try{hit=projectCatalogEntry(sp.pathway||'',code,nameArg);}catch(_){}
  if(!hit)return;
  sp.projectNum=hit.code;sp.projectName=hit.name;sp.projectNote=hit.note||'';if(hit.type)sp.projectType=hit.type;if(!String(sp.time||'').trim()&&hit.time&&/\d/.test(hit.time))sp.time=hit.time;}

// 13-magical-bali-l3-elective-dash.txt: an elective may have a level but no number.
 const ELECTIVE=/^\s*L(?:evel)?\s*(\d)\s*[\/\-·,:\s]*\s*Elective(?:\s+Project)?\s*[-–·:|]?\s*(.*)$/i;
 function resolveElective(sp){
  if(!sp||String(sp.projectNum||'').trim())return;
  const m=String(sp.projectName||'').trim().match(ELECTIVE);if(!m)return;
  const name=m[2].replace(/\(\s*\d+\s*[-–—]\s*\d+\s*(?:mins?|minutes?)?\s*\)\s*$/i,'').replace(/^[\s\-–·:|\/,()]+|[\s\-–·:|\/,()]+$/g,'').trim();
  let hit=null;if(name){try{hit=projectCatalogEntry(sp.pathway||'','',name);}catch(_){}}
  if(hit&&!(hit.type==='elective'||/E\d/i.test(hit.code||'')))hit=null;
  sp.projectNum='L'+m[1]+'E';
  sp.projectName=hit?hit.name:name;
  sp.projectType='elective';
  if(hit&&hit.time&&/\d/.test(hit.time)&&!String(sp.time||'').trim())sp.time=hit.time;
 }

function assignProjects(speakers){
  for(const sp of speakers||[]){
    if(!sp)continue;
    if(!String(sp.pathway||'').trim()){
      for(const field of ['projectName','projectNum','project']){
        const hit=infer(sp[field]);
        if(!hit)continue;
        sp.pathway=hit.name;
        sp[field]=tidy(hit.rest);
        break;
      }
    }
    resolve(sp);
    resolveElective(sp);
  }
}

// 5. Education details and series durations. The catalogue is shared with the timer.
// 07-education-session-block.txt: Read the education block through the next section heading.
// 12-btc-edu-session-empty-title.txt: Allow an empty education title.
// 01-bali-tm-education-session.txt: Guest speaker, evaluation and duration.
 const HEAD=/^\W*edu(?:cation(?:al)?)?\b(?:\s+(?:session|speech|slot|speaker|presenter))?\s*(?:[:\-–]\s*(.*)|by\b\s*(.*)|$)/i;
 const STOP=/^\W*(?:prepared\s+speak|speakers?\s*(?:#\s*)?\d|speaker\s*\d|roles?\b|table\s+topics|evaluators?\b\s*$|general\s+evaluator|ge\b)/i;
 const clean=v=>String(v||'').replace(/[*_~]/g,'').trim();
 const empty=v=>!v||/^[-–—.]*$/.test(v)||(typeof agendaIsPlaceholder==='function'&&agendaIsPlaceholder(v));
 function parseEdu(raw){const lines=String(raw||'').split(/\r?\n/);let i=lines.findIndex(l=>HEAD.test(clean(l)));if(i<0)return null;
  const e={speaker:'',title:'',description:'',time:'',project:'',evaluator:''};const hm=clean(lines[i]).match(HEAD),inline=(hm[1]||hm[2]||'').trim();
  if(inline&&!/^(?:speaker|title)\b/i.test(inline)){const m=inline.match(/^(?:by\s+)?(.+)$/i);if(m&&!empty(clean(m[1])))e.speaker=clean(m[1]);}
  for(let j=i+1;j<lines.length;j++){const l=clean(lines[j]);if(!l){const nxt=lines.slice(j+1).find(x=>clean(x));if(!nxt||STOP.test(clean(nxt))||!/:/.test(nxt))break;continue;}
   if(STOP.test(l))break;const m=l.match(/^([^:]{1,40}):\s*(.*)$/);
   if(!m){
    const fr=l.match(/^[\(\[]?\s*(?:from|of)\s+(.+?)\s*[\)\]]?$/i);if(fr){e.club=e.club||fr[1].trim();continue;}
    if(!e.speaker&&!e.title&&!e.time&&l.length<=80&&!empty(l))e.speaker=l.replace(/^[\(\[]|[\)\]]$/g,'').trim();continue;}const k=m[1].toLowerCase().trim(),v=clean(m[2]);if(empty(v))continue;
   if(/silent\s+evaluator|^evaluator/.test(k))e.evaluator=v;else if(/speaker|presenter|^by$|^name$|educator/.test(k))e.speaker=e.speaker||v;else if(/title|topic/.test(k))e.title=v;else if(/project|series|path/.test(k))e.project=v;else if(/time|duration/.test(k))e.time=v;else if(/desc|about/.test(k))e.description=v;}
  if(e.speaker){const tm0=e.speaker;const tm=e.speaker.match(/\s*[\(\[]([^\)\]]*\d[^\)\]]*\b(?:min|mins|minutes|menit|hr|hrs|hour|hours)\b[^\)\]]*)[\)\]]\s*/i);if(tm){e.time=e.time||tm[1].trim();e.speaker=e.speaker.replace(tm[0],' ').replace(/\s+/g,' ').trim();}

   try{const sp=window.posterSplitPersonV505&&posterSplitPersonV505(e.speaker);if(sp&&sp.name){e.speaker=sp.name;if(sp.from)e.club=sp.from;if(sp.time&&!e.time)e.time=sp.time;}}catch(_){}}
  return (e.speaker||e.title)?e:null;}

function readEducation(record,raw){
  const education=parseEdu(raw);
  if(!education)return;
  const details=Object.entries(education).filter(([,value])=>value);
  record.education=Object.assign({},record.education||{},Object.fromEntries(details));
  const count=(record.speakers||[]).filter(sp=>sp&&sp.name&&!agendaIsPlaceholder(sp.name)).length;
  if(!/^(marathon|installation)$/.test(String(record.template||'')))record.template=count>=3?'edu3':'edu2';
}
function readDuration(record,lines){
  if(!record.education)return;
  const start=lines.findIndex(l=>/edu(?:cation)?\s*(?:session|speech|slot)?\s*(?:by|:)/i.test(l));
  const end=lines.findIndex((l,i)=>i>start&&/prepared speeches|speaker\s*1/i.test(l));const block=lines.slice(Math.max(0,start),end<0?undefined:end);const explicit=block.find(l=>/^\s*(?:time|duration)\s*:/i.test(l));
   if(!explicit)record.education.time='';else record.education.time=explicit.replace(/^\s*(?:time|duration)\s*:\s*/i,'').trim();educationSessionDefaultsV584(record.education);
}

// 08-official-number-grace-registration.txt: Additional poster fields come from the partially parsed invitation.
function invitationDetails(record,raw){
      const text=String(raw||'').replace(/\r/g,'\n');
      record.wordOfDay=record.wordOfDay||{word:'',pronunciation:'',definition:''};
      let m;
      if(!record.meetingNumber && (m=text.match(/(?:meeting|mtg)\s*#\s*([A-Za-z0-9-]+)/i)))record.meetingNumber=m[1].trim();
      if(!record.wordOfDay.pronunciation && (m=text.match(/(?:wod\s*)?(?:pronunciation|pronounciation)\s*[:：]\s*([^\n]+)/i)))record.wordOfDay.pronunciation=m[1].replace(/[\*_~]/g,'').trim();
      if(!record.wordOfDay.definition && (m=text.match(/(?:wod\s*)?(?:definition|meaning)\s*[:：]\s*([^\n]+)/i)))record.wordOfDay.definition=m[1].replace(/[\*_~]/g,'').trim();
      if(!record.mode){
        if(/\bhybrid\b/i.test(text))record.mode='Hybrid';
        else if(/\b(?:online|zoom)\b/i.test(text))record.mode='Online';
        else if(/\b(?:in[- ]person|onsite|on-site)\b/i.test(text))record.mode='In-person';
      }
      const edu=record.education||{};
      if(!edu.speaker && (m=text.match(/(?:edu(?:cation)?\s*session|featured\s*session|featured\s*speaker)(?:\s*-\s*speaker|\s+speaker)?\s*[:：]\s*([^\n]+)/i)))edu.speaker=m[1].replace(/[\*_~]/g,'').trim();
      if(!edu.title && (m=text.match(/(?:edu(?:cation)?\s*(?:session)?\s*title|education\s*title)\s*[:：]\s*([^\n]+)/i)))edu.title=m[1].replace(/[\*_~]/g,'').trim();
      if(!edu.description && (m=text.match(/(?:edu(?:cation)?\s*(?:session)?\s*(?:description|topic)|education\s*(?:description|topic))\s*[:：]\s*([^\n]+)/i)))edu.description=m[1].replace(/[\*_~]/g,'').trim();
      if(edu.speaker||edu.title||edu.description)record.education=edu;
      record.posterHints=record.posterHints||{};
      if(!record.posterHints.fee && (m=text.match(/(?:participation\s*fee|meeting\s*fee|fee|min(?:imum)?\.?\s*(?:order|spend(?:ing)?))\s*[:：]\s*([^\n]+)/i)))record.posterHints.fee=m[1].replace(/[\*_~]/g,'').trim();
      if(!record.posterHints.dressCode && (m=text.match(/dress\s*code\s*[:：]\s*([^\n]+)/i)))record.posterHints.dressCode=m[1].replace(/[\*_~]/g,'').trim();
      if(!record.posterHints.badgeText){
        if(/\bfree\s+(?:entry|of\s+charge|to\s+join)\b/i.test(text))record.posterHints.badgeText='FREE';
        else if(/\bopen\s+for\s+(?:the\s+)?public\b/i.test(text))record.posterHints.badgeText='OPEN TO PUBLIC';
      }
      const useful=[record.theme,record.wordOfDay.word,record.wordOfDay.pronunciation,record.wordOfDay.definition,record.meetingDate,record.startTime,record.venue,record.meetingNumber,record.education?.speaker,record.education?.title,record.posterHints.fee,record.posterHints.dressCode].filter(v=>String(v||'').trim()).length;
      record.source=record.source||{};record.source.partial=!!((record.warnings||[]).length);record.source.posterUsefulFields=useful;record.source.posterLinked=true;
}
// 93-gap-open-speaker-placeholder.txt: Drop open placeholders without discarding a speaker with details.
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

// 19-btc-theme-explanation-tentative.txt: Separate theme explanation from the headline.
// 02-surabaya-two-part-roster.txt: Combined registration and ballot-counter assignments.
function agendaMeetingFromWhatsApp(raw){
  const prepared=prepareText(raw);
  const stc=/Surabaya\s+Toastmasters\s+Club/i.test(prepared)?readSurabaya(prepared):null;
  const text=stc?stc.text:prepared;
  const lines=text.split('\n');
  const labels=lines.map(line=>line.replace(/^[^A-Za-z0-9]+/,'').trim());
  const isExplanation=line=>/^theme\s+(?:explanation|description|subtitle)\s*:/i.test(line);
  const explanation=labels.find(isExplanation);
  const input=explanation?lines.filter((_,i)=>!isExplanation(labels[i])).join('\n'):text;
  const record=readRoster(input);
  invitationDetails(record,input);
  readEducation(record,input);
  selectSeries(record,input);
  assignProjects(record.speakers);
  if(explanation){const titleLine=labels.find(l=>/^theme\s*:/i.test(l));const title=titleLine?titleLine.replace(/^theme\s*:\s*/i,''):record.theme;const sub=explanation.replace(/^theme\s+(?:explanation|description|subtitle)\s*:\s*/i,'');if(title&&sub)record.theme=title+': '+sub;}
  const combined=labels.find(l=>/^registration\s*(?:&|and|\/)\s*ballot\s*counter\s*:/i.test(l));
  if(combined){const name=combined.slice(combined.indexOf(':')+1).trim();record.roles=record.roles||{};record.roles.ballotCounter=name;record.roles.registration=name;}

  window.agendaAnnotateEducationV582(record);
  readDuration(record,lines);
  if(stc)finishSurabaya(record,stc);
  return post(record,prepared);
}

// Existing public helpers are used directly by the roster and speaker-detail inputs.
Object.assign(window,{
  agendaMeetingFromWhatsApp,agendaLooksLikeWhatsApp,agendaStripWhatsAppFormatting,
  agendaClubTokens,agendaFindClubFromText,agendaDetectWhatsAppClubName,
  agendaStripWhatsAppLinePrefix,agendaWhatsAppPerson,agendaParseWhatsAppProject,
  agendaParseWhatsAppLevelProject,agendaParseWhatsAppMeetingStart,
  agendaWhatsAppFormatSignature,agendaWhatsAppRoleKey,
  agendaParseEducationV491:parseEdu,agendaPathwayFromProjectV531:infer,agendaResolveProjectV532:resolve
});
})();
