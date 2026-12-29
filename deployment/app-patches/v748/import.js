<script id="v748-import-tidy">
/* v748: after a Members list or Officers list file is chosen, a short summary card replaces the long form.
   The column grid, the missing-members switch and the import date move (not copy) into a closed "More options";
   every id and handler stays, so applyMembershipImport works unchanged. It opens by itself, with a reason, only when
   a required column is not recognised or the mapping looks wrong. */
(function(){
'use strict';
if(window.__hdgV748)return;window.__hdgV748=true;
const $=id=>document.getElementById(id);
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const niceDate=v=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(v||'');return m?(+m[3])+' '+MON[+m[2]-1]+' '+m[1]:'';};
let built=false,lastSig='',lastReason=null;
/* one card: the file row, a hairline, the counts, the import button, then More options */
function actions(wrap,handler,more){
 const card=wrap.closest('.card');if(card)card.classList.add('v748-card');
 const b=wrap.querySelector('[onclick*="'+handler+'"]');
 if(b){b.parentElement.classList.add('v748-act');more.before(b.parentElement);}
}
function fileTitles(){document.querySelectorAll('#data-hub .v748-card .v703-file-t b').forEach(b=>{if(b.title!==b.textContent)b.title=b.textContent;});}
function build(){
 const wrap=$('membershipMappingWrap');if(!wrap||built)return !!built;
 const grid=wrap.querySelector('.form-grid'),title=wrap.querySelector('.section-title'),warn=$('membershipMappingWarning');
 if(!grid||!title)return false;
 const sum=document.createElement('div');sum.id='v748Sum';sum.className='v748-sum';sum.hidden=true;
 sum.innerHTML='<div class="v748-line" id="v748Line"></div><div class="v748-ok" id="v748Cols"></div><div class="v748-why" id="v748Why" hidden></div><div class="v748-miss"><span id="v748Miss"></span><button type="button" class="v703-link" id="v748Change">Change</button></div>';
 const more=document.createElement('details');more.id='v748More';more.className='v748-more';
 more.innerHTML='<summary>More options</summary><div class="v748-body" id="v748Body"></div>';
 wrap.insertBefore(sum,wrap.firstChild);
 sum.after(more);
 if(warn)more.before(warn);
 actions(wrap,'applyMembershipImport',more);
 const body=more.querySelector('#v748Body');
 body.append(title,grid);
 const seg=document.querySelector('.v703-segwrap');if(seg)body.append(seg);
 $('v748Change').addEventListener('click',()=>{more.open=true;const s=body.querySelector('.v703-seg button,#membershipSyncMode');if(s){s.scrollIntoView({block:'center'});s.focus&&s.focus();}});
 built=true;return true;
}
function partsLabel(){
 try{
  const have=['First Name','Middle Name','Last Name'].filter(l=>membershipHeaders.some(h=>normalized(h)===normalized(l)));
  if(!have.length)return '';
  const short=have.map(l=>l.replace(/ Name$/,''));
  return short.join(' + ')+' Name (combined)';
 }catch(_){return '';}
}
function nameOption(){
 const sel=$('mapMemberName');if(!sel||!sel.options.length)return;
 const op=[...sel.options].find(o=>o.value==='');if(!op)return;
 let want='— none —';
 try{if(membershipNamePartsAvailable())want=partsLabel()||want;}catch(_){}
 if(op.textContent!==want)op.textContent=want;
}
function update(){
 const wrap=$('membershipMappingWrap');
 if(!wrap||!build()){return;}
 const sum=$('v748Sum');
 const open=wrap.style.display!=='none'&&typeof membershipRawRows!=='undefined'&&membershipRawRows.length>0;
 sum.hidden=!open;
 if(!open){lastSig='';lastReason=null;return;}
 nameOption();
 const g=id=>($(id)&&$(id).value)||'';
 const rows=membershipRawRows.filter(r=>Object.values(r).some(v=>String(v).trim()!==''));
 const clubCol=g('mapClubNumber')||g('mapClubName');
 const clubs=clubCol?new Set(rows.map(r=>String(r[clubCol]||'').trim()).filter(Boolean)).size:0;
 const date=niceDate($('membershipImportDate').value)||niceDate(new Date().toISOString().slice(0,10));
 let parts=false;try{parts=membershipNamePartsAvailable();}catch(_){}
 const miss=[];
 if(!g('mapMemberName')&&!parts)miss.push('member name');
 if(!g('mapMemberId'))miss.push('member ID');
 if(!clubCol)miss.push('club number or name');
 let suspicious=false;try{suspicious=membershipMappingIsSuspicious();}catch(_){}
 const mode=$('membershipSyncMode')?$('membershipSyncMode').value:'snapshot';
 const sig=[rows.length,clubs,date,miss.join(','),suspicious,mode].join('|');
 if(sig===lastSig)return;lastSig=sig;
 $('v748Line').textContent=rows.length+' member'+(rows.length===1?'':'s')+' · '+clubs+' club'+(clubs===1?'':'s')+' · file from '+date;
 const ok=$('v748Cols');
 if(miss.length||suspicious){ok.textContent='Check the columns';ok.classList.add('bad');}
 else{ok.textContent='✓\u2002Columns recognised';ok.classList.remove('bad');}
 $('v748Miss').textContent=mode==='update'?'Members not in this file will be kept as they are.':'Members not in this file will be marked inactive.';
 const why=$('v748Why'),more=$('v748More');
 const reason=suspicious?'Opened because the member name looks like the club name. Please check the columns.'
  :miss.length?'Opened because this file has no recognised '+miss.join(', ')+' column. Please choose it below.':'';
 if(reason){why.textContent=reason;why.hidden=false;if(reason!==lastReason)more.open=true;}
 else why.hidden=true;
 lastReason=reason;
}
/* Officers list: the same pattern. The column grid and the list date move into "More options"; applyOfficerImport reads the same ids. */
let offBuilt=false,offSig='',offReason=null;
function buildOfficer(){
 const wrap=$('officerMappingWrap'),file=$('officerFile');if(!wrap||!file||offBuilt)return offBuilt;
 const grid=wrap.querySelector('.form-grid'),title=wrap.querySelector('.section-title'),card=file.closest('.card');
 const dsum=card&&card.querySelector('.v703-datesum');
 if(!grid||!title||!dsum)return false;
 const sum=document.createElement('div');sum.id='v748OffSum';sum.className='v748-sum';sum.hidden=true;
 sum.innerHTML='<div class="v748-line" id="v748OffLine"></div><div class="v748-ok" id="v748OffCols"></div><div class="v748-why" id="v748OffWhy" hidden></div>';
 const more=document.createElement('details');more.id='v748OffMore';more.className='v748-more';
 more.innerHTML='<summary>More options</summary><div class="v748-body" id="v748OffBody"></div>';
 wrap.insertBefore(sum,wrap.firstChild);
 sum.after(more);
 actions(wrap,'applyOfficerImport',more);
 const dateField=$('officerImportDate').closest('.field');
 more.querySelector('#v748OffBody').append(title,grid,dsum,dateField);
 offBuilt=true;return true;
}
const officerNameParts=()=>['First Name','Middle Name','Last Name'].filter(l=>officerHeaders.includes(l));
function updateOfficer(){
 const wrap=$('officerMappingWrap');
 if(!wrap||!buildOfficer())return;
 const sum=$('v748OffSum');
 const open=wrap.style.display!=='none'&&typeof officerRawRows!=='undefined'&&officerRawRows.length>0;
 sum.hidden=!open;
 if(!open){offSig='';offReason=null;return;}
 const g=id=>($(id)&&$(id).value)||'';
 const have=officerNameParts(),parts=have.includes('First Name')||have.includes('Last Name');
 const sel=$('mapOfficerName'),op=sel&&[...sel.options].find(o=>o.value==='');
 const label=parts?have.map(l=>l.replace(/ Name$/,'')).join(' + ')+' Name (combined)':'— none —';
 if(op&&op.textContent!==label)op.textContent=label;
 const rows=officerRawRows.filter(r=>Object.values(r).some(v=>String(v).trim()!==''));
 const clubCol=g('mapOfficerClubNumber')||g('mapOfficerClubName');
 const clubs=clubCol?new Set(rows.map(r=>String(r[clubCol]||'').trim()).filter(Boolean)).size:0;
 const date=niceDate($('officerImportDate').value)||niceDate(new Date().toISOString().slice(0,10));
 const name=g('mapOfficerName'),miss=[];
 if(!name&&!parts)miss.push('officer name');
 if(!g('mapOfficerRole'))miss.push('role');
 if(!clubCol)miss.push('club number or name');
 const clash=!!name&&!parts&&(name===g('mapOfficerRole')||name===g('mapOfficerClubName'));
 const sig=[rows.length,clubs,date,miss.join(','),clash].join('|');
 if(sig===offSig)return;offSig=sig;
 $('v748OffLine').textContent=rows.length+' officer row'+(rows.length===1?'':'s')+' · '+clubs+' club'+(clubs===1?'':'s')+' · file from '+date;
 const ok=$('v748OffCols');
 if(miss.length||clash){ok.textContent='Check the columns';ok.classList.add('bad');}
 else{ok.textContent='✓\u2002Columns recognised';ok.classList.remove('bad');}
 const why=$('v748OffWhy'),more=$('v748OffMore');
 const reason=clash?'Opened because the officer name uses the same column as the role or club. Please check the columns.'
  :miss.length?'Opened because this file has no recognised '+miss.join(', ')+' column. Please choose it below.':'';
 if(reason){why.textContent=reason;why.hidden=false;if(reason!==offReason)more.open=true;}
 else why.hidden=true;
 offReason=reason;
}
function updateAll(){update();updateOfficer();fileTitles();}
setInterval(updateAll,500);
document.addEventListener('change',e=>{const id=(e.target&&e.target.id)||'';if(/^(membershipFile|membershipSyncMode|officerFile|officerSheet|officerImportDate)$|^map/.test(id))setTimeout(updateAll,150);});
})();
</script>
