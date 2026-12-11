"""v724 page edits, run from make_v724.py: swap(old, new, label) and a cut(start, end) helper on the page text."""
import re

def apply(html):
    def swap(old, new, label, count=1):
        nonlocal html
        found = html.count(old)
        if found != count:
            raise SystemExit(f'{label}: expected {count}, found {found}')
        html = html.replace(old, new)

    def cut(start, end, new, label):
        nonlocal html
        if html.count(start) != 1:
            raise SystemExit(f'{label}: start found {html.count(start)}')
        a = html.index(start)
        b = html.index(end, a)
        html = html[:a] + new + html[b:]

    def ic(paths, tone=''):
        style = f' style="--tone:{tone}"' if tone else ''
        return f'<i class="v724-ic"{style} aria-hidden="true"><svg viewBox="0 0 24 24">{paths}</svg></i>'

    # one step strip, with the phone's wording
    swap('<div class="agenda-workflow-guide" aria-label="Agenda workflow">', '<div class="agenda-workflow-guide v724-strip" aria-label="Agenda workflow">', 'strip')
    for old, new in [('<strong>Start meeting</strong><small>Choose an existing meeting or paste its WhatsApp roster.</small>', '<strong>Start</strong><small>Paste or pick</small>'),
                     ('<strong>Review & complete</strong><small>Check essentials, roles, speakers and Pathways.</small>', '<strong>Review</strong><small>Roles & speakers</small>'),
                     ('<strong>Generate</strong><small>Create the agenda or presentation from the saved record.</small>', '<strong>Generate</strong><small>Agenda & slides</small>')]:
        swap(old, new, 'step ' + new)
    swap('paste the WhatsApp roster below. Pasted rosters are parsed automatically.', 'paste the WhatsApp roster. Pasted rosters are parsed automatically.', 'card caption')

    # the card's three subsections
    club = ('<section class="v724-sub v724-club">\n<h4 class="v724-h">' + ic('<path d="M4 21V5l9-2v18M13 8h7v13M3 21h18M7 8h3M7 12h3M7 16h3"/>') + '<strong>Club</strong></h4>\n'
            '<div class="agenda-workspace-selectorbar">\n'
            '<div class="field"><label>Club</label><select class="app-standard-select" id="agendaImportClub" aria-label="Club" onchange="agendaClubChanged(this.value)"></select></div>\n'
            '<div class="field agenda-workspace-meeting-select"><label>Meeting</label><select class="app-standard-select" id="agendaMeetingSelect" onchange="selectCommunityAgendaMeeting(this.value)"></select></div>\n'
            '</div>\n<div class="v690-saved" id="v690Saved"></div>\n</section>\n')
    paste = ('<section class="v724-sub v724-paste">\n<h4 class="v724-h">' + ic('<path d="M4 5h16v11H9l-5 4zM8 9h8M8 12h5"/>', '#4fcc97') + '<strong>Paste WhatsApp roster</strong><span class="v724-pill">★ Recommended</span></h4>\n'
             '<p class="v724-cap">Roles, speakers, theme, WOD, date and venue are read automatically.</p>\n'
             '<textarea id="agendaRosterPaste" class="agenda-roster-paste" spellcheck="false" aria-label="WhatsApp meeting roster" placeholder="Paste the WhatsApp meeting roster here."></textarea>\n'
             '<div class="v724-actions">\n'
             '<button class="btn ghost compact v724-clear" type="button" onclick="clearAgendaPaste()">Clear</button>\n'
             '<button class="v724-link" type="button" onclick="loadAgendaWhatsAppExample()">WhatsApp example</button>\n'
             '<button class="btn primary v724-import" type="button" onclick="hdgV724Import()">Import &amp; review</button>\n'
             '</div>\n<div id="agendaImportStatus" class="agenda-import-status" role="status"></div>\n</section>\n')
    new_from = ('<section class="v724-sub v724-new">\n<h4 class="v724-h">' + ic('<path d="M5 5h14v15H5zM5 10h14M8 3v4M16 3v4M12 13v4M10 15h4"/>', '#6fd3ee') + '<strong>No roster yet?</strong></h4>\n'
                '<p class="v724-cap" id="v724NewCap">Pick a club above, then start from its schedule and fill the meeting in.</p>\n'
                '<button class="btn primary compact" id="v724New" type="button" onclick="createAgendaMeetingFromClub()" disabled>＋ New from club</button>\n</section>\n')
    cut('<div class="agenda-workspace-selectorbar">', '<div id="agendaRecordSummary"', club + paste + new_from + '          ', 'importer markup')

    # saved meetings follow the Club choice; their own club chips are no longer needed
    swap(""" if(!all.length)return '';
 const clubs=[];const seen=new Set();
 all.forEach(r=>{const k=N(r.clubNumber)||r.clubName;if(!seen.has(k)){seen.add(k);clubs.push({key:k,num:r.clubNumber,b:brand(r.clubNumber,r.clubName)});}});
 clubs.sort((a,b)=>a.b.name.localeCompare(b.b.name));
 if(filter!=='all'&&!seen.has(filter))filter='all';
 const list=filter==='all'?all:all.filter(r=>(N(r.clubNumber)||r.clubName)===filter);
""", """ const list=filter==='all'?all:all.filter(r=>N(r.clubNumber)===filter);
 if(!list.length)return `<div class="v690-head"><span class="v690-eyebrow">Saved meetings</span></div><p class="v724-cap">${filter==='all'?'No saved meetings yet.':'No saved meeting for this club yet.'}</p>`;
""", 'v690 list')
    swap("""
 const chip=(key,label,b,on)=>`<button type="button" class="v690-chip${on?' is-on':''}" data-v690-club="${E(key)}"${b?` style="--v690-fill:${E(b.fill)};--v690-ink:${E(b.text)}"`:''} aria-pressed="${on}">${E(label)}</button>`;""", '', 'v690 chip')
    swap("""
  <div class="v690-chips" role="group" aria-label="Club">${chip('all','All clubs',null,filter==='all')}${clubs.map(c=>chip(c.key,c.b.name,c.b,filter===c.key)).join('')}</div>""", '', 'v690 chips')
    swap(""" const all=records(),sig=filter+'|'""", """ filter=N(document.getElementById('agendaImportClub')?.value)||'all';
 const all=records(),sig=filter+'|'""", 'v690 filter')
    swap(""" const chip=e.target.closest&&e.target.closest('[data-v690-club]');
 if(chip){filter=chip.dataset.v690Club;render(true);const c=document.querySelector('#v690Saved .v690-cards');if(c&&!c.querySelector('.is-on'))c.scrollLeft=0;return;}
""", '', 'v690 chip click')
    swap("""window.selectCommunityAgendaMeeting(card.dataset.v690Id);render('keep');""", """const r=store().find(x=>x&&x.id===card.dataset.v690Id),club=document.getElementById('agendaImportClub');
  /* choose the club first, so the hidden meeting list holds this meeting */
  if(r&&club&&N(club.value)!==N(r.clubNumber)){const o=[...club.options].find(x=>N(x.value)===N(r.clubNumber));if(o){club.value=o.value;try{agendaVisualStyleChoice='auto';agendaRefreshMemberDatalist(o.value);}catch(_){}window.renderCommunityAgendaPrototype();}}
  window.selectCommunityAgendaMeeting(card.dataset.v690Id);render(true);""", 'v690 card click')

    # results: one success line and one line per warning
    swap("""      status.className=`agenda-import-status ${missing?'warning':'success'}`;
      const parsedRoles""", """      status.className='agenda-import-status v724-result';
      const parsedRoles""", 'result class')
    a = html.index("      status.textContent=`WhatsApp ${record.source?.formatStyle||'flexible'} format detected")
    b = html.index('\n', a)
    html = html[:a] + """      const found=[record.clubName||'Club',`${record.speakers.length} speaker${record.speakers.length===1?'':'s'}`,parsedRoles].filter(Boolean).join(' · ');
      status.innerHTML=`<span class="v724-ok">✓ ${esc(found)}</span>${missing?`<ul class="v724-warn">${record.warnings.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`:''}`;""" + html[b:]

    # choosing a club needs no message under the paste box: the saved meetings already show it
    swap("""    status.className='agenda-import-status success';
    status.textContent=`${club.name} selected""", """    status.className='agenda-import-status';
    status.textContent=`${club.name} selected""", 'club message')

    # Excel import removed
    swap("""  return agendaParseGridAndSave(agendaParseClipboardGrid(raw),'Excel meeting');
}""", """  if(status){status.className='agenda-import-status warning';status.textContent="This doesn't look like a meeting roster. Paste the whole WhatsApp message, with its roles and speakers.";}
}""", 'grid fallback')
    swap('Paste a WhatsApp roster first, or use the Excel import section below.', 'Paste a WhatsApp roster first.', 'empty warning')
    swap('Paste a WhatsApp roster, or use the secondary Excel import section.', 'Paste a WhatsApp roster, choose a club, or start a meeting manually.', 'clear text')
    cut('function agendaParseGridAndSave(grid', 'function parseAndSaveAgendaRoster(){', '', 'grid save, file and sheet handlers')
    cut('function loadAgendaWorkbookExample(){', 'function clearAgendaPaste(){', '', 'workbook example')
    cut('function agendaParseClipboardGrid(raw){', 'function agendaParseDate(value){', '', 'clipboard grid')
    cut('function agendaRowMapForColumn(grid,col){', 'function agendaValidateMeeting(record){', '', 'column parser')
    a = html.index('const BTC_AGENDA_WORKBOOK_EXAMPLE = ')
    html = html[:a] + html[html.index('\n', a) + 1:]
    swap("agendaExcelSheet:'Excel sheet',", '', 'label map')
    swap('BTC Excel-style agenda', 'BTC-style agenda', 'template wording', 4)
    html, n = re.subn(r'(?m)^[^\n{}]*\.agenda-excel-secondary[^\n]*(\}|,)[ \t]*\n', '', html)
    if n < 10:
        raise SystemExit(f'excel css: only {n} lines')
    return html
