/* WhatsApp roster parser, known-good copy taken from the v766 leader app (30 Dec 2026).
 * All 25 saved roster formats in deployment/tests/whatsapp pass with this code.
 * Restore from here if a later version breaks the parser. Pieces are in load order:
 * Changed for the public repository: one club contact default (name and phone) is blank here, and
 * people's names in code comments are made up. Put the contact back from the app when restoring.
 * the base functions, then each layer that wraps window.agendaMeetingFromWhatsApp. */

/* ===== base: date helpers ===== */
function agendaStore(){
  if(!db.database)ensureCentralDatabase(db);
  if(!Array.isArray(db.database.meetingAgendaRecords))db.database.meetingAgendaRecords=[];
  return db.database.meetingAgendaRecords;
}
function agendaNormalizeLabel(value){
  return String(value||'')
    .toLowerCase()
    .replace(/[–—]/g,'-')
    .replace(/^-+\s*/,'')
    .replace(/\s+/g,' ')
    .trim();
}
function agendaIsPlaceholder(value){
  const s=String(value||'').trim().toLowerCase();
  return !s || s==='-' || s==='--' || s==='tba' || /^[.·•…:_\-–—\s]+$/.test(s) || s.includes('choose speaker') || s.includes('path...') || s.includes('project...') || s.includes('time...');
}

function agendaParseDate(value){
  if(value===null||value===undefined||value==='')return '';
  if(value instanceof Date && !isNaN(value))return `${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}`;
  let raw=String(value).trim();
  // WhatsApp often produces ordinal dates and sometimes removes the space before the year: October 9th2026.
  raw=raw.replace(/^[^A-Za-z0-9]+/,'').trim()
    .replace(/(\d{1,2})(st|nd|rd|th)\b|(\d{1,2})(st|nd|rd|th)(?=\d{4})/ig,'$1$3 ')
    .replace(/,\s*(?=\d{4}\b)/g,' ')
    .replace(/\s+/g,' ').trim();
  if(/^\d{5}(?:\.\d+)?$/.test(raw)){
    const serial=Number(raw);
    const utc=Date.UTC(1899,11,30)+serial*86400000;
    return new Date(utc).toISOString().slice(0,10);
  }
  if(/^\d{4}-\d{2}-\d{2}/.test(raw))return raw.slice(0,10);
  let m=raw.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/);
  if(m){
    let y=Number(m[3]);if(y<100)y+=2000;
    const d=Number(m[1]),mo=Number(m[2]);
    if(d>=1&&d<=31&&mo>=1&&mo<=12)return `${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  }
  const months={jan:1,january:1,feb:2,february:2,mar:3,march:3,apr:4,april:4,may:5,jun:6,june:6,jul:7,july:7,aug:8,august:8,sep:9,sept:9,september:9,oct:10,october:10,nov:11,november:11,dec:12,december:12};
  const noWeekday=raw.replace(/^(?:mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)[a-z]*\.?,?\s+/i,'').replace(/,/g,' ').replace(/\s+/g,' ').trim();
  let natural=noWeekday.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if(natural){
    const mo=months[natural[2].toLowerCase()];
    if(mo)return `${natural[3]}-${String(mo).padStart(2,'0')}-${String(Number(natural[1])).padStart(2,'0')}`;
  }
  natural=noWeekday.match(/^([A-Za-z]+)\s+(\d{1,2})\s+(\d{4})$/);
  if(natural){
    const mo=months[natural[1].toLowerCase()];
    if(mo)return `${natural[3]}-${String(mo).padStart(2,'0')}-${String(Number(natural[2])).padStart(2,'0')}`;
  }
  const d=new Date(raw);
  return isNaN(d)?'':`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function agendaFirstParsedDateInRange(grid,startRow,endRow,col){
  for(let r=Math.max(0,startRow||0);r<=Math.min(grid.length-1,endRow==null?Math.min(4,grid.length-1):endRow);r++){
    const parsed=agendaParseDate(grid?.[r]?.[col]);
    if(parsed)return parsed;
  }
  return '';
}

function agendaPrettyDate(iso){
  if(!iso)return 'Date not set';
  const d=new Date(`${iso}T12:00:00`);
  return isNaN(d)?iso:d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
}

const AGENDA_TEMPLATES={
  regular5:{label:'Regular · 5 Speakers',description:'Regular meeting with five prepared-speech slots',speakerSlots:5},
  regular4:{label:'Regular · 4 Speakers',description:'BTC-style agenda with four prepared-speech slots',speakerSlots:4},
  regular3:{label:'Regular · 3 Speakers',description:'BTC-style agenda with three prepared-speech slots',speakerSlots:3},
  regular2:{label:'Regular · 2 Speakers',description:'BTC-style agenda with two prepared-speech slots',speakerSlots:2},
  regular1:{label:'Regular · 1 Speaker',description:'BTC-style agenda with one prepared-speech slot',speakerSlots:1},
  edu3:{label:'Education + 3 Speakers',description:'Education session plus three prepared speeches',speakerSlots:3,education:true},
  edu2:{label:'Education + 2 Speakers',description:'Education session plus two prepared speeches',speakerSlots:2,education:true},
  installation:{label:'Installation + 2 Speakers',description:'Officer-installation segment plus two prepared speeches',speakerSlots:2,installation:true},
  marathon:{label:'Speech Marathon',description:'Speech-heavy meeting with six prepared-speech slots',speakerSlots:6,marathon:true},
  // Legacy values kept so meetings created by earlier Beta builds still open.
  classic:{label:'Regular · 4 Speakers',alias:'regular4'},
  standard:{label:'Regular · 4 Speakers',alias:'regular4'},
  btc:{label:'Regular · 4 Speakers',alias:'regular4'},
  education:{label:'Education + 2 Speakers',alias:'edu2'},
  extended:{label:'Regular · 4 Speakers',alias:'regular4'},
  compact:{label:'Regular · 2 Speakers',alias:'regular2'},
  minimal:{label:'Regular · 2 Speakers',alias:'regular2'}
};

/* ===== base: WhatsApp parser ===== */
function agendaCleanSmartText(raw){
  // V398: All emojis are decoration. Never use an emoji as an identifier for
  // venue, date, role, person, project or meeting content. Extraction is based
  // only on text, line position and explicit structural labels.
  const pictographs=/[\p{Extended_Pictographic}\p{Regional_Indicator}\u{1F3FB}-\u{1F3FF}\u20E3\uFE0E\uFE0F]/gu;
  return String(raw||'')
    .replace(/\r\n?/g,'\n')
    .split('\n').map(original=>{
      let s=String(original||'')
        .replace(pictographs,' ')
        .replace(/[\u200B-\u200F\u2060\uFEFF\u2066-\u2069\u200D]/g,'')
        .replace(/(?:^|\s)@(?:all|everyone|tous|here)\b/gi,' ')
        .replace(/^\s*[•●◦‣⁃·]+\s*/u,'')
        .replace(/[\t\u00A0]+/g,' ')
        .replace(/ {2,}/g,' ')
        .trim();
      if(/^[\-–—_=~*•·.\s]+$/.test(s))return '';
      return s;
    }).join('\n').trim();
}
// Text-only venue detection for unlabeled WhatsApp lines like "Senjadibali Sanur".
// No reliance on a pin emoji; user can remove every emoji and get the same data.
function agendaIsUnlabelledVenueV398(line, context={}){
  const s=agendaStripWhatsAppFormatting(line).trim();
  if(!s||s.length>95||s.includes(':')||/[!?]$/.test(s))return false;
  if(!/[\p{L}]/u.test(s) || /^(?:hi|hello|hey|our|we|join|see|thank|let|please|grab|come|ready|dear|welcome|happy|good|final update|here are|you can|guest|speaker|tom|ge|ttm|saa)\b/i.test(s))return false;
  if(/\b(?:toastmasters?|club meeting|next meeting|meeting theme|word of the day|speaker|prepared|roles?|wod|time|gate opens|friday|saturday|sunday|monday|tuesday|wednesday|thursday|theme|check|link|register)\b/i.test(s))return false;
  const norm=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const p=context.profile||{};
  const venueTerms=[p.locationTitle,p.publicLocation,p.locationAddress,p.publicVenue,context.club?.venue].filter(Boolean);
  const words=norm(s).split(' ').filter(w=>w.length>=4);
  const matchedVenue=venueTerms.some(x=>{
    const other=norm(x), tokens=other.split(' ');
    return words.some(w=>tokens.includes(w)) && (words.length===1||words.some(w=>tokens.includes(w)&&w.length>=5));
  });
  const soundsLikeVenue=/\b(?:hotel|cafe|coffee|garden|restaurant|room|cowork|coworking|sanur|canggu|denpasar|jimbaran|ubud|venue|zoom|online|meeting hall|auditorium|toddopuli)\b/i.test(s);
  const closeToTime=Boolean(context.afterTime && context.beforeProgram && context.section==='header');
  return closeToTime && (matchedVenue || soundsLikeVenue);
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
function agendaLooksLikeWhatsApp(raw){
  const s=agendaCleanSmartText(raw);
  const plain=s.split('\n').map(x=>agendaStripWhatsAppLinePrefix(agendaStripWhatsAppFormatting(x))).join('\n');
  if(s.includes('\t'))return false;
  if(/(^|\n)\s*(meeting\s+roles?|roles?|role\s+takers(?:\s+needed)?|prepared speakers?|prepared speeches?|speakers?\s*(?:&|and)\s*evaluators?|speaker\s*#?\s*\d+|\d+\s*[.)-]\s*speaker\s*:)/im.test(plain))return true;
  if(/(^|\n)\s*(theme|wod|word of the day)\s*:/im.test(plain) && /(^|\n)\s*(tom|ttm|saa|sergeant|toastmaster|general evaluator|topicsmaster|table topics master|timer|grammarian)\b/im.test(plain))return true;
  if(/(^|\n)\s*\d+\s*[.)-]?\s*(?:tm|toastmaster)\b[^\n]*\/[^\n]*/im.test(plain))return true;
  if(/in[- ]person meeting/i.test(plain) && /(^|\n)\s*(tom|ge|ttm)\s*:/im.test(plain))return true;
  return false;
}
function agendaClubTokens(value){
  return agendaStripWhatsAppFormatting(value).toLowerCase().replace(/toastmasters?/g,'toastmaster').replace(/speakers?/g,'speaker').replace(/[^a-z0-9]+/g,' ').trim().split(/\s+/).filter(Boolean);
}
function agendaFindClubFromText(name){
  const input=agendaClubTokens(name);
  if(!input.length)return null;
  const normInput=input.join(' ');
  let best=null,bestScore=0;
  for(const c of (db.clubs||[])){
    for(const identityName of clubIdentityNames(c)){
      const tokens=agendaClubTokens(identityName);
      if(!tokens.length)continue;
      const inter=input.filter(t=>tokens.includes(t)).length;
      const score=(2*inter)/(input.length+tokens.length);
      const normClub=tokens.join(' ');
      const exact=normalized(name)===normalized(identityName);
      const boosted=exact?1:(normInput===normClub?1:(normClub.includes(normInput)||normInput.includes(normClub)?Math.max(score,.86):score));
      if(boosted>bestScore){bestScore=boosted;best=c;}
    }
  }
  return bestScore>=.62?best:null;
}
function agendaNormalizeSpeechTime(value){
  let s=agendaStripWhatsAppFormatting(value).trim();
  if(!s)return '';
  const range=s.match(/(\d+)\s*[-–—]\s*(\d+)\s*['’]?/);
  if(range)return `${range[1]} - ${range[2]} minutes`;
  const one=s.match(/(\d+)\s*['’]?/);
  if(one && !/minute/i.test(s))return `${one[1]} minutes`;
  return s.replace(/mins?\.?/ig,'minutes');
}
function agendaSplitProject(value){
  const s=agendaStripWhatsAppFormatting(value);
  const m=s.match(/^((?:L\d+[PE]\d+[A-Za-z]?|L\d+\s*[PE]\d+[A-Za-z]?))\s*[-–—:]?\s*(.*)$/i);
  if(!m)return {projectNum:'',projectName:s};
  return {projectNum:m[1].replace(/\s+/g,'').toUpperCase(),projectName:m[2].trim()};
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
    const exactlyNamedClub=(db.clubs||[]).some(c=>clubIdentityNames(c).some(alias=>normalized(alias)===normalized(clean)));
    const explicitlyClubHeader=/\btoastmasters?\b|\bspeakers?\s+club\b|\bmeeting\s+roster\b|\bclub\s+meeting\b/i.test(clean);
    if(!explicitlyClubHeader && !exactlyNamedClub)continue;
    const hit=agendaFindClubFromText(clean);
    if(hit)return hit.name||clean;
    if(/toastmasters?/i.test(clean) && !/:/.test(clean))return clean;
    if(/club/i.test(clean) && !/:/.test(clean) && !/theme|roles|speaker/i.test(clean))return clean;
  }
  return '';
}
function agendaStripWhatsAppLinePrefix(value){
  // Remove decorative emoji/symbol prefixes while preserving ordinary punctuation inside values.
  return String(value||'').replace(/^[\s\u200B-\u200D\u2060\uFE0F\p{Extended_Pictographic}\u2022\u2023\u2043\u25E6\u2219]+/gu,'').replace(/^[\s\p{Extended_Pictographic}\uFE0F\u200D]+/gu,'').trim();
}
/* v606: one reader for TM / DTM typed before ("TM Rafi"), after ("Rafi, TM" / "Rafi TM") or not at all, and an
   optional trailing club note "(Eagle TMC)". The credential is separated from the name so it can never be doubled. */
function agendaSplitCredentialV606(value){
  let s=String(value==null?'':value).replace(/\s+/g,' ').trim(),cred='',paren='';
  const note=c=>{c=String(c).toUpperCase();if(c==='DTM'||!cred)cred=c;};
  const lead=()=>{const m=s.match(/^(DTM|TM)\.?(?:\s+|\s*,\s*)(?=\S)/i);if(m){note(m[1]);s=s.slice(m[0].length).trim();return true;}return false;};
  const tail=()=>{const m=s.match(/^(.*?\S)(?:\s*,\s*|\s+)(DTM|TM)\.?$/i);if(m){note(m[2]);s=m[1].trim();return true;}return false;};
  const par=()=>{if(paren)return false;const m=s.match(/^(.*?\S)\s*(\([^()]*\))$/);if(m){paren=m[2];s=m[1].trim();return true;}return false;};
  for(let i=0;i<6;i++){if(!(lead()||tail()||par()))break;}
  return {name:s,credential:cred,paren};
}
/* "Name (CLUB)" + TM -> "Name, TM (CLUB)": the credential sits right after the name, the club note stays last */
function agendaAddCredentialV606(name,cred){const m=String(name||'').match(/^(.*?\S)\s*(\([^()]*\))$/);return m?`${m[1]}${cred?', '+cred:''} ${m[2]}`:`${name}${cred?', '+cred:''}`;}
/* name without any TM / DTM (a club note stays) */
function agendaBareNameV606(value){const p=agendaSplitCredentialV606(value);return p.name+(p.paren?' '+p.paren:'');}
/* canonical stored form: "Name, TM" or "Name, DTM", club note last */
function agendaCanonNameV606(value){const p=agendaSplitCredentialV606(value);return p.name+(p.credential?', '+p.credential:'')+(p.paren?' '+p.paren:'');}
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
function agendaNormalizePathwayName(value){
  const s=agendaStripWhatsAppFormatting(value).trim();
  return canonicalPathwayName(s);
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
function agendaWhatsAppFormatSignature(raw){
  const plain=agendaCleanSmartText(raw).split('\n').map(x=>agendaStripWhatsAppLinePrefix(agendaStripWhatsAppFormatting(x))).join('\n');
  if(/role\s+takers\s+needed/i.test(plain)||/speakers?\s*(?:&|and)\s*evaluators?/i.test(plain)||/^\s*\d+\s*[.)-]?\s*(?:tm|toastmaster)\b[^\n]*\//im.test(plain))return 'promo-paired';
  if(/^\s*speaker\s*#?\s*\d+\s*$/im.test(plain)&&/^\s*name\s*:/im.test(plain))return 'emoji-block';
  if(/^\s*speaker\s*#\s*\d+\s*[:\-]/im.test(plain)||/meeting\s+roster/i.test(plain))return 'classic-roster';
  return 'flexible';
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
function agendaQuotedThemeSubtitleV463(theme,rawLines,themeIndex){
  if(!theme||agendaThemePartsV424(theme).hasSubtitle)return theme;
  // Only a nearby, standalone quotation in the theme header qualifies.
  // Blank lines and the Word of the Day may separate title and subtitle.
  for(let i=themeIndex+1;i<Math.min(rawLines.length,themeIndex+7);i++){
    const text=String(rawLines[i]||'').trim().replace(/^[*_~]+|[*_~]+$/g,'').trim();
    if(!text)continue;
    if(/^(?:wod|word\s+of\s+the\s+day)\s*[:：]/i.test(text))continue;
    const quoted=text.match(/^(?:“([\s\S]+)”|"([\s\S]+)"|‘([\s\S]+)’|'([\s\S]+)')$/);
    if(!quoted)return theme;
    const subtitle=(quoted[1]||quoted[2]||quoted[3]||quoted[4]||'').trim();
    if(!subtitle||/^(?:title|speaker|evaluator|project|time|venue|roles?)\s*[:：]/i.test(subtitle))return theme;
    return theme+': '+subtitle;
  }
  return theme;
}
function agendaMeetingFromWhatsApp(raw){
  const cleaned=agendaCleanSmartText(raw);
  const rawLines=cleaned.split('\n').map(x=>x.trim());
  const normalizedLines=rawLines.map(x=>agendaStripWhatsAppLinePrefix(agendaStripWhatsAppFormatting(x)).trim());
  const lines=normalizedLines.filter(Boolean);
  const formatStyle=agendaWhatsAppFormatSignature(raw);
  const headerClubName=agendaDetectWhatsAppClubName(lines);
  const matchedClub=agendaFindClubFromText(headerClubName);
  const selectedClub=(db.clubs||[]).find(c=>normalized(c.number)===normalized($('agendaImportClub')?.value));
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
    const rawLine=agendaStripWhatsAppFormatting(rawLines[li]).trim();
    const line=normalizedLines[li];
    if(!line)continue;
    // WhatsApp's emoji prefix is stripped for matching, but the original line remains available for location.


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

    // Style MTC: 1. Speaker: Name / 2) Speaker: Name (WhatsApp may insert U+2060).
    m=line.match(/^(\d{1,2})\s*[.)\-:]?\s*speaker\s*[:：]\s*(.+)$/i);
    if(m){
      flushSpeaker();section='speakers';
      const person=agendaWhatsAppPerson(cleanValue(m[2]));
      current={sourceNumber:Number(m[1]),name:person.display,title:'',pathway:'',projectNum:'',projectName:'',time:'',evaluator:'',_identityHints:{speaker:person.identityHint}};
      continue;
    }
    // Style A: Speaker #1 : FERA
    m=line.match(/^speaker\s*#?\s*(\d+)\s*[:\-]\s*(.*)$/i);
    if(m){
      flushSpeaker();section='speakers';
      const person=agendaWhatsAppPerson(cleanValue(m[2]));
      current={sourceNumber:Number(m[1]),name:person.display,title:'',pathway:'',projectNum:'',projectName:'',time:'',evaluator:'',_identityHints:{speaker:person.identityHint}};
      continue;
    }
    // Style B: Speaker 1 (person follows on a Name: line)
    m=line.match(/^speaker\s*#?\s*(\d+)\s*$/i);
    if(m){
      flushSpeaker();section='speakers';
      current={sourceNumber:Number(m[1]),name:'',title:'',pathway:'',projectNum:'',projectName:'',time:'',evaluator:'',_identityHints:{}};
      continue;
    }
    // Style C: 1. TM Arlo / TM Bima  -> speaker / evaluator on the same numbered line.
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

    // v605: a numbered detail header ("1. Rafi Santoso, TM") starts that speaker's detail block. Without this, every
    // Path / Level / Title / Length / Evaluator line below it was applied to whichever speaker came last in the roster,
    // so later blocks overwrote earlier ones and the first speaker kept nothing.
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

/* ===== layer: v356-partial-whatsapp-poster-link-script ===== */
(function(){
  const baseLooks=window.agendaLooksLikeWhatsApp;
  const baseParse=window.agendaMeetingFromWhatsApp;
  if(typeof baseLooks==='function'){
    window.agendaLooksLikeWhatsApp=function(raw){
      if(baseLooks(raw))return true;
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
    };
  }
  if(typeof baseParse==='function'){
    window.agendaMeetingFromWhatsApp=function(raw){
      const record=baseParse(raw);
      if(!record)return record;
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
      return record;
    };
  }
})();

/* ===== layer: v491-education-parser ===== */
(function(){
 const base=window.agendaMeetingFromWhatsApp;if(typeof base!=='function')return;
 const HEAD=/^\W*edu(?:cation(?:al)?)?\b(?:\s+(?:session|speech|slot|speaker|presenter))?\s*(?:[:\-–]\s*(.*)|by\b\s*(.*)|$)/i; /* v530: 'Edu Session by' with the name on the next line */ /* v518: also 'Education: …' and 'education by …' */
 const STOP=/^\W*(?:prepared\s+speak|speakers?\s*(?:#\s*)?\d|speaker\s*\d|roles?\b|table\s+topics|evaluators?\b\s*$|general\s+evaluator|ge\b)/i;
 const clean=v=>String(v||'').replace(/[*_~]/g,'').trim();
 const empty=v=>!v||/^[-–—.]*$/.test(v)||(typeof agendaIsPlaceholder==='function'&&agendaIsPlaceholder(v));
 function parseEdu(raw){const lines=String(raw||'').split(/\r?\n/);let i=lines.findIndex(l=>HEAD.test(clean(l)));if(i<0)return null;
  const e={speaker:'',title:'',description:'',time:'',project:'',evaluator:''};const hm=clean(lines[i]).match(HEAD),inline=(hm[1]||hm[2]||'').trim();
  if(inline&&!/^(?:speaker|title)\b/i.test(inline)){const m=inline.match(/^(?:by\s+)?(.+)$/i);if(m&&!empty(clean(m[1])))e.speaker=clean(m[1]);}
  for(let j=i+1;j<lines.length;j++){const l=clean(lines[j]);if(!l){const nxt=lines.slice(j+1).find(x=>clean(x));if(!nxt||STOP.test(clean(nxt))||!/:/.test(nxt))break;continue;}
   if(STOP.test(l))break;const m=l.match(/^([^:]{1,40}):\s*(.*)$/);
   if(!m){/* v530: plain lines in the block: "(from Tung Chung Toastmasters Club)" is the club, the first other plain line is the speaker */
    const fr=l.match(/^[\(\[]?\s*(?:from|of)\s+(.+?)\s*[\)\]]?$/i);if(fr){e.club=e.club||fr[1].trim();continue;}
    if(!e.speaker&&!e.title&&!e.time&&l.length<=80&&!empty(l))e.speaker=l.replace(/^[\(\[]|[\)\]]$/g,'').trim();continue;}const k=m[1].toLowerCase().trim(),v=clean(m[2]);if(empty(v))continue;
   if(/silent\s+evaluator|^evaluator/.test(k))e.evaluator=v;else if(/speaker|presenter|^by$|^name$|educator/.test(k))e.speaker=e.speaker||v;else if(/title|topic/.test(k))e.title=v;else if(/project|series|path/.test(k))e.project=v;else if(/time|duration/.test(k))e.time=v;else if(/desc|about/.test(k))e.description=v;}
  if(e.speaker){const tm0=e.speaker;const tm=e.speaker.match(/\s*[\(\[]([^\)\]]*\d[^\)\]]*\b(?:min|mins|minutes|menit|hr|hrs|hour|hours)\b[^\)\]]*)[\)\]]\s*/i);if(tm){e.time=e.time||tm[1].trim();e.speaker=e.speaker.replace(tm[0],' ').replace(/\s+/g,' ').trim();}
   /* v518: "DTM Kiran from Tung Chung Toastmasters Club" -> speaker "DTM Kiran", club "Tung Chung Toastmasters Club" */
   try{const sp=window.posterSplitPersonV505&&posterSplitPersonV505(e.speaker);if(sp&&sp.name){e.speaker=sp.name;if(sp.from)e.club=sp.from;if(sp.time&&!e.time)e.time=sp.time;}}catch(_){}}
  return (e.speaker||e.title)?e:null;}
 window.agendaMeetingFromWhatsApp=agendaMeetingFromWhatsApp=function(raw){const r=base.apply(this,arguments);
  try{const e=parseEdu(raw);if(e&&r){r.education=Object.assign({},r.education||{},Object.fromEntries(Object.entries(e).filter(([,v])=>v)));
    const n=(r.speakers||[]).filter(s=>s&&s.name&&!(typeof agendaIsPlaceholder==='function'&&agendaIsPlaceholder(s.name))).length;
    if(!/^(marathon|installation)$/.test(String(r.template||'')))r.template=n>=3?'edu3':'edu2';}}catch(err){console.warn('v491 education parser',err);}
  return r;};
 window.agendaParseEducationV491=parseEdu;
})();

/* ===== layer: 12373549 ===== */
(function(){
 const $=id=>document.getElementById(id);
 const save=()=>{try{persistLocalState?.()}catch(_){}};
 const esc=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const slug=t=>String(t||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const prof=c=>{try{return publicClubProfile(c)||{};}catch(_){return (c&&c.publicProfile)||{};}};
 const clubById=id=>(db.clubs||[]).find(c=>c.id===id||('c'+c.number)===id)||null;
 const clubByNo=n=>(db.clubs||[]).find(c=>String(c.number).replace(/^0+/,'')===String(n||'').replace(/^0+/,''))||null;
 const SV=()=>{db.ui=db.ui||{};return db.ui.posterSeriesV500=db.ui.posterSeriesV500||{};};
 const cfg=c=>{const all=SV();return all[c.id]=all[c.id]||{active:'',stash:{},names:{}};};
 function splitLoc(l){l=String(l||'').trim();if(!l)return {venue:'',note:''};const parts=l.split(/\s*·\s*/);let v=parts[0],n=parts.slice(1).join(' · ');if(/varies|tbc|tba/i.test(v)){v='';}return {venue:v,note:n};}
 function time24(sch){const m=String(sch||'').match(/(\d{1,2})(?::(\d{2}))?\s*([AP]M)/i);if(!m)return '';let h=+m[1]%12;if(/p/i.test(m[3]))h+=12;return String(h).padStart(2,'0')+':'+(m[2]||'00');}
 /* next date for schedules like "Last Saturday", "1st & 3rd Wednesday", "2nd & 4th Friday", "Every Tuesday" */
 function nextDate(sch,fromIso){const t=String(sch||'').toLowerCase();const days=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];const wd=days.findIndex(d=>t.includes(d));if(wd<0)return '';
  const ords=[];if(/last/.test(t))ords.push(-1);(t.match(/\b([1-5])(?:st|nd|rd|th)\b/g)||[]).forEach(x=>ords.push(parseInt(x)));const every=!ords.length;
  const from=fromIso?new Date(fromIso+'T12:00:00'):new Date();from.setHours(12,0,0,0);
  for(let i=0;i<70;i++){const d=new Date(from);d.setDate(from.getDate()+i);if(d.getDay()!==wd)continue;const n=Math.ceil(d.getDate()/7),last=new Date(d.getFullYear(),d.getMonth(),d.getDate()+7).getMonth()!==d.getMonth();
   if(every||ords.includes(n)||(ords.includes(-1)&&last))return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}return '';}
 function seriesOf(c){if(!c)return [];const p=prof(c),ex=Array.isArray(p.extraSchedules)?p.extraSchedules:[];if(!ex.length)return [];
  return [{key:'',title:c.name,short:'Main',location:p.publicLocation||'',schedule:p.meetingSchedule||'',mode:p.meetingMode||''}].concat(ex.map(x=>({key:slug(x.title),title:x.title||'Additional meeting',short:x.calendarShortName||x.calendarBrand?.shortName||x.title,location:x.location||'',schedule:x.schedule||'',mode:x.meetingMode||'',notes:x.notes||''}))).map(x=>Object.assign(x,{varies:/varies|changes|tbc|tba/i.test(x.location)},SERIES_DEFAULTS(c,x)));}
 /* v502: built-in defaults for known series. STC's networking series is SATURNET; its contacts come from the SATURNET poster.
    Everything stays editable in the Meeting series panel. */
 function SERIES_DEFAULTS(c,x){if(x.key&&/^surabaya toastmasters/i.test(c.name||'')&&/network/.test(x.key))return {defName:'SATURNET',defContacts:{contactName:'',contactValue:'',instagram:'surabaya_toastmasters'},varies:true};return {};}
 const dname=(c,x)=>{if(!x)return '';if(!x.key)return x.title;const C=SV()[c.id]||{};return (C.names&&String(C.names[x.key]||'').trim())||x.defName||x.title;};
 window.seriesDisplayNameV502=(c,k)=>{const x=seriesOf(c).find(y=>y.key===k);return x?dname(c,x):'';};
 window.meetingSeriesOfClubV500=seriesOf;
 window.posterSeriesActiveV501=club=>{if(!club)return '';const k=((SV()[club.id]||{}).active)||'';return k&&seriesOf(club).some(x=>x.key===k)?k:'';};
 /* v501: wording for the Event card (top banner, label, host role, bottom note), per club / series, with sensible defaults */
 window.posterCopyV501=function(club,D){if(!club)return {};const C=SV()[club.id]||{},k=window.posterSeriesActiveV501(club),list=seriesOf(club),sr=list.find(x=>x.key===k)||null,p=prof(club);
  let code='';try{code=clubPosterCode(club);}catch(_){}
  const name=k&&sr?dname(club,sr):club.name,net=!!k&&/network|saturnet|cowork/i.test((sr?sr.title:'')+' '+name);
  const fmt=String((D&&D.fmt)||'').replace(/^(WIB|WITA|WIT)\s*·\s*/i,'').trim(),mode=k?(sr&&sr.mode)||'':(p.meetingMode||fmt);
  const regLabel=(/meeting|event/i.test(fmt)?fmt:((fmt||mode||'')+' regular meeting')).replace(/\s+/g,' ').trim();
  const def=net?{head:'JOIN US FOR A FUN NETWORKING EVENT!',text:'Make the connections you never knew existed. Meet passionate people for meaningful networking sessions.',sessions:'Sessions : Group Discussion + Networking',label:`${code} ${(D&&D.weekday)||''} networking event`.replace(/\s+/g,' '),hostRole:'Event Host',noteHead:`Let's network at ${name}!`,note:"You can bring your business card, catalog or portfolio to exchange information! But let's keep the transactions outside of the event.",mode}
   :{head:'JOIN US FOR A FULL TOASTMASTERS EXPERIENCE!',text:'Enhance your public speaking abilities and connect with like-minded individuals in a safe, supportive and welcoming club atmosphere.',sessions:'Sessions : Prepared Speech + Table Topics® + Evaluations',label:`${code} ${regLabel}`,hostRole:'',noteHead:'',note:'',mode};
  const kind=(D&&D.s&&D.s.kind)||'meeting',PW={
   'open-house':{head:'JOIN OUR OPEN HOUSE!',text:'Experience a Toastmasters meeting as our guest: no obligation, just come along and see how we help people speak and lead with confidence.'},
   'special':{head:'JOIN US FOR A SPECIAL EVENT!',text:'A special meeting of our club. Everyone is welcome, members and guests alike.'},
   'membership':{head:'JOIN US AS A MEMBER!',text:'Build confidence in public speaking and leadership in a safe, supportive and welcoming club. Ask us how to join.'},
   'networking':{head:'JOIN US FOR A FUN NETWORKING EVENT!',text:'Make the connections you never knew existed. Meet passionate people for meaningful networking sessions.',sessions:'Sessions : Group Discussion + Networking'},
   'speaker':{head:'JOIN US FOR A FEATURED SESSION!',text:'A special education session to help you grow as a speaker and leader, plus a full Toastmasters meeting.'}}[kind];
  if(PW&&!net){Object.assign(def,PW);def.label=`${code} ${D&&D.event?D.event:''}`.trim();}
  const saved=(C.copy||{})[k||'__main']||{};const out=Object.assign({},def);Object.keys(saved).forEach(x=>{if(String(saved[x]||'').trim())out[x]=saved[x];});out.label=String(out.label||'').toUpperCase();return out;};
 /* the name printed on the poster: the series' own name (editable), otherwise the club */
 window.posterSeriesNameV500=function(s,club){if(!club)return '';const C=(SV()[club.id]||{});const k=C.active||'';if(!k)return '';const sr=seriesOf(club).find(x=>x.key===k);if(!sr)return '';return dname(club,sr);};
 /* ---------- poster ---------- */
 const PS=()=>db.ui&&db.ui.clubPosterGenerator;
 const CONTACT=['registerUrl','contactName','contactValue','instagram','regStyle'];
 function placeholderFor(c,key){const sr=seriesOf(c).find(x=>x.key===key);const v=$('clubPosterVenue');if(v)v.placeholder=sr&&sr.key&&sr.varies?"This month's venue (changes every month)":'';}
 function setField(id,key,val){const s=PS();s[key]=val;const i=$(id);if(i&&document.activeElement!==i)i.value=val;}
 function switchSeries(c,key,opts){opts=opts||{};const s=PS();if(!s||!c)return;const C=cfg(c),cur=C.active||'';const sr=seriesOf(c).find(x=>x.key===key);if(!sr)return;
  db.ui.posterClubContactV485=db.ui.posterClubContactV485||{};const MEM=db.ui.posterClubContactV485;
  if(cur!==key){C.stash[cur||'__main']=JSON.parse(JSON.stringify(MEM[c.id]||{}));
   const next=C.stash[key||'__main'];MEM[c.id]=next?JSON.parse(JSON.stringify(next)):Object.assign({instagram:(MEM[c.id]||{}).instagram||'',contactName:(MEM[c.id]||{}).contactName||'',contactValue:(MEM[c.id]||{}).contactValue||'',registerUrl:''},sr.defContacts||{});
   /* always replace the previous side's contacts; main falls back to the club profile's public contact */
   const m=MEM[c.id],pp=prof(c),dc=key?(sr.defContacts||{}):{contactName:'',contactValue:String(pp.posterContactValue||pp.primaryContact||'').replace(/^club\s*#.*$/i,''),instagram:String(pp.instagram||'')};
   const pick=f=>m[f]!=null&&String(m[f]).trim()!==''?m[f]:(dc[f]||'');
   setField('clubPosterRegisterUrl','registerUrl',m.registerUrl||'');setField('clubPosterInstagram','instagram',pick('instagram'));
   setField('clubPosterContactName','contactName',pick('contactName'));setField('clubPosterContactValue','contactValue',pick('contactValue'));s.regStyle=m.regStyle||'';}
  if(cur!==key){C.pal=C.pal||{};C.pal[cur||'__main']=s.v484Palette||'';if(C.pal[key||'__main']!=null)s.v484Palette=C.pal[key||'__main'];}
  C.active=key;placeholderFor(c,key);
  if(!opts.keepVenue){const L=splitLoc(sr.location);if(key){setField('clubPosterVenue','venue',L.venue);setField('clubPosterLocationNote','locationNote',L.note);}
   else{const p=prof(c);setField('clubPosterVenue','venue',String(p.locationTitle||L.venue||'').trim());setField('clubPosterLocationNote','locationNote',String(p.locationAddress||L.note||'').trim());}
   const t=time24(sr.schedule);if(t)setField('clubPosterTime','time',t);
   /* only for schedule-based posters (no saved Agenda meeting): move the date to this series' next meeting */
   if(!s.meetingRecordId||/^schedule:/.test(String(s.meetingRecordId))){const nd=nextDate(sr.schedule);if(nd)setField('clubPosterDate','date',nd);}}
  s.v487FeeKey='';s.v488FeeKey='';save();setTimeout(()=>{try{posterRenderV483();}catch(_){}},0);}
 function posterUi(){const s=PS();const c=s&&clubById(s.clubId);let box=$('v500Series');const list=seriesOf(c);
  if(!list.length){if(box)box.remove();return;}
  /* a meeting picked from the Agenda brings its own series */
  if(s.meetingRecordId!==s._v500Rec){s._v500Rec=s.meetingRecordId;let rec=null;try{rec=(agendaStore()||[]).find(r=>r.id===s.meetingRecordId);}catch(_){}
   if(rec&&(cfg(c).active||'')!==(rec.meetingSeriesV500||'')){switchSeries(c,rec.meetingSeriesV500||'',{keepVenue:!!String(rec.venue||'').trim()});return;}}
  const anchor=$('clubPosterMeeting')?.closest('.field,div');if(!anchor)return;
  if(!box){box=document.createElement('div');box.id='v500Series';anchor.parentNode.insertBefore(box,anchor.nextSibling);
   box.addEventListener('click',ev=>{const b=ev.target.closest('[data-series]');if(!b)return;const c=clubById(PS().clubId);switchSeries(c,b.dataset.series);});
   box.addEventListener('input',ev=>{if(ev.target.matches('[data-copy]')){const c=clubById(PS().clubId),C=cfg(c);C.copy=C.copy||{};const kk=C.active||'__main';C.copy[kk]=C.copy[kk]||{};C.copy[kk][ev.target.dataset.copy]=ev.target.value;clearTimeout(box._t);box._t=setTimeout(()=>{save();try{posterRenderV483();}catch(_){}},400);return;}
    if(!ev.target.matches('[data-sname]'))return;const c=clubById(PS().clubId),C=cfg(c);C.names[C.active]=ev.target.value;clearTimeout(box._t);box._t=setTimeout(()=>{save();try{posterRenderV483();}catch(_){}},400);});}
  else if(box.previousElementSibling!==anchor)anchor.parentNode.insertBefore(box,anchor.nextSibling);
  if(box.contains(document.activeElement))return;
  const C=cfg(c),k=C.active||'',sr=list.find(x=>x.key===k)||list[0];
  box.innerHTML=`<div class="v500-head"><strong>Meeting series</strong><small>${list.length-1} sister series</small></div>
   <div class="v500-seg">${list.map(x=>`<button type="button" data-series="${esc(x.key)}" class="${x.key===k?'on':''}">${esc(x.key?dname(c,x):x.title+' (main)')}</button>`).join('')}</div>
   <div class="v500-meta">${esc(sr.schedule||'Schedule not listed')} · ${esc(sr.location||'Venue varies')}${sr.mode?' · '+esc(sr.mode):''}<br>
   ${k&&sr.varies?`<div class="v502-varies${String(s.venue||'').trim()?'':' missing'}">${String(s.venue||'').trim()?`This month's venue: <b>${esc(s.venue)}</b>. The venue changes every month, so check it before downloading.`:`The venue changes every month. Enter this month's venue under <b>Meeting details</b>; last month's venue is never reused.`}</div>`:''}<small>${k?'This series keeps its own venue, time, registration link and contacts. The fee is remembered per venue.':'Main club meetings.'}</small></div>
   ${k?`<label class="v500-name">Name on the poster<input type="text" data-sname value="${esc(dname(c,sr))}" placeholder="${esc(sr.defName||sr.title)}"></label>`:''}
   ${(()=>{const def=window.posterCopyV501(c,null),sv=((C.copy||{})[k||'__main'])||{};const F=[['label','Meeting label (yellow line above the title)'],['head','Banner headline'],['text','Banner text'],['sessions','Sessions line'],['hostRole','Host role under the photo'],['noteHead','Bottom note heading (in-person events)'],['note','Bottom note text']];
     return `<details class="v501-copy" ${box.dataset.copyOpen?'open':''}><summary>Event card wording${k?' for this series':''}</summary>${F.map(([f,l])=>`<label class="v500-name">${l}<input type="text" data-copy="${f}" value="${esc(sv[f]||'')}" placeholder="${esc(def[f]||'(none)')}"></label>`).join('')}<small>Leave a box empty to use the suggestion shown in grey.</small></details>`;})()}`;
  const dt=box.querySelector('details.v501-copy');if(dt)dt.addEventListener('toggle',()=>{box.dataset.copyOpen=dt.open?'1':'';});}
 const baseTidy=window.posterTidyV485;
 if(typeof baseTidy==='function')window.posterTidyV485=function(){baseTidy.apply(this,arguments);try{posterUi();}catch(e){console.warn('v500 poster',e);}};
 /* ---------- agenda ---------- */
 function agendaUi(){const ven=$('agendaEditVenue');if(!ven)return;const rec=(()=>{try{return communityAgendaCurrentRecord();}catch(_){return null;}})();const c=rec&&clubByNo(rec.clubNumber);const list=seriesOf(c);
  let cell=document.querySelector('.v500-agenda-series');
  if(!list.length){if(cell)cell.remove();return;}
  if(!cell){cell=document.createElement('div');cell.className='field v500-agenda-series';cell.innerHTML='<label>Meeting series</label><select id="v500AgendaSeries" class="app-standard-select"></select>';const vf=ven.closest('.field');vf.parentNode.insertBefore(cell,vf);
   cell.querySelector('select').addEventListener('change',ev=>{const r=communityAgendaCurrentRecord();const c=r&&clubByNo(r.clubNumber);const L=seriesOf(c);const k=ev.target.value;const prev=L.find(x=>x.key===(r.meetingSeriesV500||''))||L[0],next=L.find(x=>x.key===k);
    r.meetingSeriesV500=k;const v=$('agendaEditVenue');const prevV=splitLoc(prev.location).venue,nv=k?splitLoc(next.location).venue:String(prof(c).locationTitle||splitLoc(next.location).venue||'');
    if(v&&(!v.value.trim()||v.value.trim()===prevV||L.some(x=>splitLoc(x.location).venue===v.value.trim())||v.value.trim()===String(prof(c).locationTitle||''))){v.value=nv;}
    try{saveAgendaRecordEditor();}catch(e){console.warn(e);}try{saveData();}catch(_){}});}
  const sel=cell.querySelector('select');if(document.activeElement===sel)return;const k=rec.meetingSeriesV500||'';
  {const cur=list.find(x=>x.key===k);const v=$('agendaEditVenue');if(v)v.placeholder=cur&&cur.key&&cur.varies?"This month's venue (changes every month)":'';}
  sel.innerHTML=list.map(x=>`<option value="${esc(x.key)}"${x.key===k?' selected':''}>${esc(x.key?dname(c,x):x.title+' (main)')}</option>`).join('');}
 const prevTidy=window.v489Tidy;window.v489Tidy=function(){const r=prevTidy&&prevTidy.apply(this,arguments);try{agendaUi();}catch(e){console.warn('v500 agenda',e);}return r;};
 const rd=window.renderCommunityAgendaRecord;if(typeof rd==='function'){const w=function(){const r=rd.apply(this,arguments);setTimeout(()=>{try{agendaUi();}catch(_){}},70);return r;};window.renderCommunityAgendaRecord=w;}
 /* ---------- WhatsApp parser: "Canggu", the series venue or its poster name in the roster selects the series ---------- */
 const parse=window.agendaMeetingFromWhatsApp;
 if(typeof parse==='function'){window.agendaMeetingFromWhatsApp=function(raw){const rec=parse.apply(this,arguments);try{const c=rec&&clubByNo(rec.clubNumber);const list=seriesOf(c);if(list.length>1){const txt=String(raw||'').toLowerCase();const C=(SV()[c.id]||{names:{}});
    const words=x=>[x.short,splitLoc(x.location).venue,(C.names||{})[x.key],x.defName,x.title].join(' ').toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>=5&&!/^(meeting|meetings|toastmasters|club|venue|varies)$/.test(w)&&!String(c.name).toLowerCase().split(/\s+/).includes(w));
    const hit=list.slice(1).find(x=>words(x).some(w=>txt.includes(w)));if(hit){rec.meetingSeriesV500=hit.key;const L=splitLoc(hit.location),v=String(rec.venue||'').trim().toLowerCase(),p=prof(c),mainV=[p.locationTitle,splitLoc(list[0].location).venue,p.publicLocation].map(x=>String(x||'').trim().toLowerCase()).filter(Boolean);if(!v||mainV.includes(v))rec.venue=hit.varies?'':(L.venue||rec.venue);}}}catch(e){console.warn('v500 parse',e);}return rec;};}
})();

/* ===== layer: v531: WhatsApp rosters often name the pathway only inside the Project line ("Pr ===== */
(function(){
 const base=window.agendaMeetingFromWhatsApp;if(typeof base!=='function')return;
 const list=()=>{try{return ALL_PATHWAYS||[];}catch(_){return [];}};
 const esc=s=>String(s).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 function infer(text){const t=String(text||'');if(!t.trim())return null;
  for(const p of list().slice().sort((a,b)=>b.name.length-a.name.length)){const re=new RegExp('(^|[^A-Za-z])('+esc(p.name)+')(?![A-Za-z])','i');if(re.test(t))return {name:p.name,rest:t.replace(re,'$1')};}
  for(const p of list()){if(!p.code)continue;const c=esc(p.code);
   const re=new RegExp('(^|[\\s(\\[/·\\-])\\(?('+c+')\\)?(?=\\s*(?:[-·:/]\\s*)?(?:L(?:evel)?\\s*\\d|\\d|$|[)\\]]))');if(re.test(t))return {name:p.name,rest:t.replace(new RegExp('\\(?\\b'+c+'\\b\\)?'),'')};}
  return null;}
 const tidy=s=>String(s||'').replace(/\(\s*\)/g,'').replace(/\s*[-–·:|]\s*(?=[-–·:|]|$)/g,'').replace(/^\s*[-–·:|]\s*/,'').replace(/\s{2,}/g,' ').trim();
 window.agendaPathwayFromProjectV531=infer;
 window.agendaMeetingFromWhatsApp=agendaMeetingFromWhatsApp=function(){const r=base.apply(this,arguments);
  try{(r&&r.speakers||[]).forEach(sp=>{if(!sp||String(sp.pathway||'').trim())return;
   for(const f of ['projectName','projectNum','project']){const hit=infer(sp[f]);if(hit){sp.pathway=hit.name;sp[f]=tidy(hit.rest);break;}}});}catch(e){console.warn('v531 pathway from project',e);}
  return r;};
})();

/* ===== layer: 12895459 ===== */
(function(){
 const base=window.agendaMeetingFromWhatsApp;if(typeof base!=='function')return;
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
  if(raw){const keep={n:sp.projectNum,m:sp.projectName,t:sp.time};if(!given)sp.time='';const before=JSON.stringify([sp.projectNum,sp.projectName]);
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
 window.agendaResolveProjectV532=resolve;
 window.agendaMeetingFromWhatsApp=agendaMeetingFromWhatsApp=function(){const r=base.apply(this,arguments);
  try{(r&&r.speakers||[]).forEach(sp=>{if(sp)resolve(sp);});}catch(e){console.warn('v532 project from code',e);}return r;};
})();

/* ===== layer: v634-elective-level-parse ===== */
(function(){
 const base=window.agendaMeetingFromWhatsApp;if(typeof base!=='function')return;
 const ELECTIVE=/^\s*L(?:evel)?\s*(\d)\s*[\/\-·,:\s]*\s*Elective(?:\s+Project)?\s*[-–·:|]?\s*(.*)$/i;
 function fix(sp){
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
 window.agendaMeetingFromWhatsApp=agendaMeetingFromWhatsApp=function(){
  const r=base.apply(this,arguments);
  try{(r&&r.speakers||[]).forEach(fix);}catch(e){console.warn('v634 elective level',e);}
  return r;};

 /* the save / form step must not turn the plain level-elective code back into the catalogue's L3E6 */
 const std=window.standardizeAgendaProjectFields;
 if(typeof std==='function')window.standardizeAgendaProjectFields=standardizeAgendaProjectFields=function(projectNum,projectName,time,pathway){
  const m=String(projectNum||'').trim().match(/^L(?:evel)?\s*([345])\s*E$/i);
  if(!m)return std.apply(this,arguments);
  const name=String(projectName||'').trim();
  let hit=null;if(name){try{hit=projectCatalogEntry(pathway||'','',name);}catch(_){}}
  if(hit&&!(hit.type==='elective'||/E\d/i.test(hit.code||'')))hit=null;
  return {projectNum:'L'+m[1]+'E',projectName:hit?hit.name:name,time:String(time||'').trim()||(hit&&hit.time&&/\d/.test(hit.time)?hit.time:''),projectType:'elective',projectNote:'',timerReference:hit?.timerReference||''};};
})();

/* ===== layer: v578-roster-theme-description ===== */
(function(){
 const base=window.agendaMeetingFromWhatsApp;
 window.agendaMeetingFromWhatsApp=function(raw){
  const clean=line=>String(line).replace(/^[^A-Za-z0-9]+/,'').trim();
  const lines=String(raw||'').split(/\r?\n/),explanation=lines.map(clean).find(l=>/^theme\s+(?:explanation|description|subtitle)\s*:/i.test(l));
  const input=lines.filter(l=>!/^theme\s+(?:explanation|description|subtitle)\s*:/i.test(clean(l))).join('\n');
  const record=base.call(this,input);
  if(explanation){const titleLine=lines.map(clean).find(l=>/^theme\s*:/i.test(l));const title=titleLine?titleLine.replace(/^theme\s*:\s*/i,''):record.theme;const sub=explanation.replace(/^theme\s+(?:explanation|description|subtitle)\s*:\s*/i,'');if(title&&sub)record.theme=title+': '+sub;}
  const combined=lines.map(clean).find(l=>/^registration\s*(?:&|and|\/)\s*ballot\s*counter\s*:/i.test(l));
  if(combined){const name=combined.slice(combined.indexOf(':')+1).trim();record.roles=record.roles||{};record.roles.ballotCounter=name;record.roles.registration=name;}
  return record;
 };
})();

/* ===== layer: v582-education-tracking ===== */
(function(){
 const key=m=>String(m.memberId||normalized(m.name));
 const members=()=>db.memberRecords||db.database?.memberRecords||[];
 function catalogue(){return window.educationSeriesReferenceV589;}
 function match(title){const canonical=v=>normalized(v).replace(/^the/,'').replace(/foryourclub$/,'');const normalizedTitle=canonical(title||'');if(!normalizedTitle)return null;for(const [level,groups] of Object.entries(catalogue()?.levels||{}))for(const group of groups)for(const title of group.titles)if(canonical(title)===normalizedTitle)return {level:Number(level),series:group.series,title};return null;}
 function annotate(record){if(!record?.education)return record;const found=match(record.education.title);if(found){record.education.educationSeries=found;if(!record.education.time)record.education.time='10-15 mins';}return record;}
 const parse=window.agendaMeetingFromWhatsApp;
 window.agendaMeetingFromWhatsApp=function(raw){const record=parse.apply(this,arguments);annotate(record);return record;};
 const deck=window.agendaPresentationSlides;
 window.agendaPresentationSlides=function(record){annotate(record);return deck.apply(this,arguments).map(slide=>{if(slide.layout==='education'&&record?.education?.educationSeries){const e=record.education;return Object.assign({},slide,{title:e.title,presenter:e.speaker,time:e.time||'10-15 mins',description:e.educationSeries.series+' · Level '+e.educationSeries.level});}return slide;});};
 const agenda=window.agendaBtcEducationRows;
 window.agendaBtcEducationRows=function(record){annotate(record);return agenda.apply(this,arguments);};
 /* v658: the Education Series tracking panel was removed (owner request); education titles still get their series and time on agendas and slides. */
})();

/* ===== layer: v584-series-durations ===== */
(function(){
 const norm=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^the/,'').replace(/foryourclub$/,'');
 function catalogue(){
  db.database=db.database||{};const rules=window.educationSeriesReferenceV589;const list=[];
  for(const [level,groups] of Object.entries(rules?.levels||{}))for(const group of groups)for(const title of group.titles){const long=norm(title)==='momentsoftruth';list.push({title,series:group.series,level:Number(level),durationMinutes:{min:long?60:10,max:long?90:15}});}
  db.database.educationSeriesCatalogueV584=list;return list;
 }
 window.educationSessionDefaultsV584=function(e){
  if(!e)return null;const found=catalogue().find(x=>norm(x.title)===norm(e.title));if(!found)return null;
  const duration=found.durationMinutes;if(!e.time)e.time=duration.min+'-'+duration.max+' mins';
  e.educationSeries={title:found.title,series:found.series,level:found.level};return found;
 };
 const parse=window.agendaMeetingFromWhatsApp;
 window.agendaMeetingFromWhatsApp=function(raw){const record=parse.apply(this,arguments);const lines=String(raw||'').split(/\r?\n/);const start=lines.findIndex(l=>/edu(?:cation)?\s*(?:session|speech|slot)?\s*(?:by|:)/i.test(l));
  if(record.education){const end=lines.findIndex((l,i)=>i>start&&/prepared speeches|speaker\s*1/i.test(l));const block=lines.slice(Math.max(0,start),end<0?undefined:end);const explicit=block.find(l=>/^\s*(?:time|duration)\s*:/i.test(l));
   if(!explicit)record.education.time='';else record.education.time=explicit.replace(/^\s*(?:time|duration)\s*:\s*/i,'').trim();educationSessionDefaultsV584(record.education);
  }return record;};
 function init(){catalogue();persistLocalState();}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

/* ===== layer: v593-stc-parser-and-timing-autosave ===== */
(function(){
 const parse=window.agendaMeetingFromWhatsApp;
 window.agendaMeetingFromWhatsApp=function(raw){
  const original=String(raw||'');
  if(!/Surabaya\s+Toastmasters\s+Club/i.test(original))return parse.apply(this,arguments);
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
  const record=parse.call(this,lines.join('\n'));
  if(record){
   record.wordOfDay=record.wordOfDay||{};
   if(definition||example)record.wordOfDay.definition=[definition,example?'Example: '+example:''].filter(Boolean).join('\n\n');
   if(example)record.wordOfDay.example=example;
   if(online){record.onlinePlatform=online;record.meetingMode='hybrid';}
   if(/GMT\s*\+\s*7/i.test(original))record.timezone='WIB';
   record.source=Object.assign({},record.source,{rawText:original,parserVersion:10,formatStyle:'stc-roster'});
  }
  return record;
 };
 // Persist the whole visible speaker row on input without replacing the editor or losing focus.
 // A new row's name/title must be included when its manual timing is first entered.
 function saveSpeakerTiming(event){
  const input=event.target;const pickedProject=event.type==='change' && input?.matches?.('.agenda-sp-project-num');
  if(!pickedProject && (!input?.matches?.('.agenda-sp-time')||input.readOnly))return;
  const row=input.closest('.agenda-speaker-edit-row');if(!row?.closest('#agendaSpeakerEditor'))return;
  const record=communityAgendaCurrentRecord();if(!record)return;
  if(pickedProject){
    const index=Number(row.dataset.speakerIndex);
    if(!Number.isInteger(index)||!record.speakers?.[index])return;
    Object.assign(record.speakers[index],agendaReadSpeakerEditor([row])[0]);
  }else{
    const speakers=agendaReadSpeakerEditor();
    record.speakers=speakers.map((s,i)=>Object.assign({},record.speakers?.[i]||{},s));
  }
  db.updated=new Date().toISOString();
  if(persistLocalState()===false)return;
  updateAgendaProjectSummary(row);
  syncAgendaPresentationResults(record);
 }
 document.addEventListener('input',saveSpeakerTiming);
 document.addEventListener('change',saveSpeakerTiming);
})();

/* ===== layer: 14490121 ===== */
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
