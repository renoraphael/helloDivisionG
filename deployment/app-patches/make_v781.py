#!/usr/bin/env python3
"""v781: the agenda builder becomes one module (v781/agenda-engine.js).

  python3 -I deployment/app-patches/make_v781.py <v780.html> <output.html>   (v778 accepted for testing)

The patch blocks and the builder functions of the main script are taken out, the module goes in before the main script,
and the few pieces of data and the pictures the public module leaves out are copied over from the input.
Every edit must match exactly once, and every main-script function must be the one the module was made from."""
import hashlib
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / 'v778'))
import prune  # noqa: E402

# blocks that go whole: by id, or for blocks without one by a name only they define
WHOLE = '''v319-agenda-badge-reset-fix v322-agenda-dictionary-script v324-wod-runtime-fix-script
v326-pathway-badge-dom-script v371-agenda-template-library v374-agenda-club-aware-preference-ui agenda-v406-acting-roles
v415-offline-a4-pdf-export-montserrat-logo v483-roles-at-a-glance v489-agenda-step2-js v490-club-meeting-order
v491-meeting-format v519-exco-short-names v521-ttm-labels v522-edu-time v524-stc-agenda v525-short-role-names
v525-fuzzy-nickname v534-club-project-numbering v536-project-parts-js v537-ttm-typing v539-ttm-idle-save
v585-manual-education-picker v587-custom-education-support'''.split()
WHOLE_BY_NAME = ['function compactProjectSummaryHTML(', 'function v297ProjectSummary(', 'function editorEvaluatorName(',
                 'function syncNewFromClubState(', 'function v306MeetingClubNumber(', 'function formatAgendaDateV308(',
                 'function normalizeAgendaPathwayRowsV309(']
START = 'v724-importer'  # where the last patch block was: the module is switched on there


def once(text, old, new, label):
    n = text.count(old)
    if n != 1:
        sys.exit('%s: %d matches for %r' % (label, n, old[:80]))
    return text.replace(old, new)


def span(text, start, end, label):
    """[start anchor, end anchor); end None = up to the block's closing })();"""
    if text.count(start) != 1:
        sys.exit('%s: %d matches for start %r' % (label, text.count(start), start[:80]))
    i = text.index(start)
    j = text.rfind('})();') if end is None else text.find(end, i)
    if j < i:
        sys.exit('%s: end not found %r' % (label, end))
    return i, j


def cut(text, start, end, new, label):
    i, j = span(text, start, end, label)
    return text[:i] + new + text[j:]


class Page:
    def __init__(self, html):
        self.html = html

    def block(self, marker):
        """(element start, body start, body end, element end) of the one script with this id or containing this text"""
        hits = []
        for kind, attrs, a, s, e, b in prune.blocks(self.html):
            if kind != 'script' or 'application/json' in attrs:
                continue
            bid = re.search(r'\bid="([^"]+)"', attrs)
            by_id = re.fullmatch(r'(agenda-)?v\d+[\w-]*', marker)
            if (bid and bid.group(1) == marker) if by_id else marker in self.html[s:e]:
                hits.append((a, s, e, b))
        if len(hits) != 1:
            sys.exit('%d script blocks match %r' % (len(hits), marker))
        return hits[0]

    def body(self, marker):
        _, s, e, _ = self.block(marker)
        return self.html[s:e]

    def edit(self, marker, change):
        _, s, e, _ = self.block(marker)
        self.html = self.html[:s] + change(self.html[s:e]) + self.html[e:]

    def replace_element(self, marker, new):
        a, _, _, b = self.block(marker)
        self.html = self.html[:a] + new + self.html[b:]


# ---- the blocks that keep a part of themselves ---------------------------------------------
def pickers(js):
    """the badge art stays (other screens read it); pickers and editor wraps are in the module"""
    i, _ = span(js, '  let activePicker=null;', None, '#230')
    return js[:i] + '})();\n'


def guard(js):
    return cut(js, '  /* Give Generate Agenda its own error boundary', None, '', 'v329')


def leadership(js):
    return cut(js, '  function compactWordDetailsV340(){', '  const priorCouncil=',
               '  function applyV340(){migrateLeadershipNamesV340();}\n', 'v340')


def topics(js):
    js = cut(js, '  function saveAndRefresh(record){', '  /* Replace the old manual Table Topics placeholder', '', 'v344')
    return cut(js, '  /* Keep editor and visual tool in sync', None, '', 'v344 wraps')


def previews(js):
    js = cut(js, '  const escV409=', "  if(typeof window.showCommunityPanel==='function'){",
             '  const updateMeetingContext=()=>window.agendaMeetingContextV409?.();\n', 'v409')
    return cut(js, "  if(typeof window.renderCommunityAgendaRecord==='function'){", None, '', 'v409 wraps')


def lazy(js):
    js = once(js, "['renderAgendaTableTopicsTool','agendaTableTopicsGrid'],", '', 'v515 list')
    return once(js, ' const sp=window.showCommunityPanel;',
                " window.deferHiddenV515=(n,id,draw,self,args)=>{if(!LAZY.some(x=>x[0]===n))LAZY.push([n,id]);orig[n]=draw;"
                "if(!visible(id)){pending[n]={self,args};return true;}delete pending[n];return false;};\n"
                ' const sp=window.showCommunityPanel;', 'v515 defer')


def numbers(js):
    return cut(js, ' /* tool UI */', ' /* slides: numbered board', '', 'v518')


def education(js):
    return once(js, ' const agenda=window.agendaBtcEducationRows;\n window.agendaBtcEducationRows=function(record){annotate(record);'
                    'return agenda.apply(this,arguments);};', ' window.agendaAnnotateEducationV582=annotate;', 'v582')


def timing(js):
    return cut(js, ' // Persist the whole visible speaker row', None, '', 'v593')


def elective(js):
    return cut(js, ' /* the save / form step must not', None, '', 'v634')


def workspace(js):
    js = once(js, 'const renderAgenda=window.renderCommunityAgendaRecord;\nwindow.renderCommunityAgendaRecord=function(){\n'
                  '  const result=renderAgenda.apply(this,arguments);\n  refreshBar();\n  return result;\n};\n', '', 'v725 wrap')
    return once(js, 'window.hdgV725={confirmTimer,reviewPosterUpdates};',
                'window.hdgV725={confirmTimer,reviewPosterUpdates,refreshBar};', 'v725 export')


def slide_import(js):
    return once(js, 'const oldTool=window.renderAgendaTableTopicsTool;window.renderAgendaTableTopicsTool=function(){'
                    'const result=oldTool.apply(this,arguments);refresh();return result;};',
                'window.refreshTtmImportV471=refresh;', 'slide import')


PARTIAL = [('CUSTOM_PATH_BADGES', pickers), ('v329-runtime-isolation-timezone-fix', guard),
           ('v340-canonical-leadership-compact-wod-script', leadership), ('v344-agenda-slides-topics-script', topics),
           ('v409-split-tools-live-previews', previews), ('v515-lazy-agenda-tools', lazy),
           ('v518-ttm-numbers-js', numbers), ('v582-education-tracking', education),
           ('v593-stc-parser-and-timing-autosave', timing), ('v634-elective-level-parse', elective),
           ('v725-meeting-workspace', workspace), ('window.ttmPresentPageV471', slide_import)]


def merge_styles(html, pictures):
    """Take out the builder-only style blocks and put their rules back as two sheets, each before the style block
    where no rule it passes can meet one of theirs on the same element with the same weight."""
    plan = json.loads((HERE / 'v781' / 'styles.json').read_text())
    css = (HERE / 'v781' / 'agenda-engine.css').read_text(encoding='utf-8')
    css = re.sub(r'__HDG_DATA_([0-9a-f]{12})__', lambda m: pictures[m.group(1)], css)
    css = once(css, '/*@@second sheet@@*/\n', '\0', 'sheet split')
    first, second = css.split('\0')
    found = {}
    for kind, _, a, s, e, b in prune.blocks(html):
        if kind == 'style':
            found.setdefault(hashlib.sha256(html[s:e].encode()).hexdigest()[:16], []).append((a, b))
    for offline, web in WEB_STYLES.items():
        if offline not in found and web in found:
            # the website build colours the preview background by app theme; keep that in the sheet
            found[offline] = found.pop(web)
            first = once(first, 'background:#062E5D}\n.agenda-a4-page{',
                         'background:#062E5D}\n@media screen {\n'
                         ' html.theme-ti #agendaGeneratedView{background:#004165;border-color:rgba(169,178,177,.48)}\n'
                         ' html.theme-maroon #agendaGeneratedView{background:#772432;border-color:rgba(169,178,177,.48)}\n'
                         '}\n.agenda-a4-page{', 'web preview theme')
    wanted = plan['blocks']['head'] + plan['blocks']['body'] + list(plan['before'].values())
    for h in wanted:
        if len(found.get(h, [])) != 1:
            sys.exit('style block %s: %d matches (changed since the sheets were made?)' % (h, len(found.get(h, []))))
    edits = [(*found[h][0], '') for h in plan['blocks']['head'] + plan['blocks']['body']]
    for part, ident, sheet in (('head', 'agenda-engine-css', first), ('body', 'agenda-engine-css-body', second)):
        at = found[plan['before'][part]][0][0]
        edits.append((at, at, '<style id="%s">\n%s</style>\n' % (ident, sheet)))
    for a, b, new in sorted(edits, reverse=True):
        html = html[:a] + new + html[b:]
    return html


# style blocks that differ on the website: offline fingerprint -> website fingerprint
WEB_STYLES = {'1efbbe24f6c38c5b': '4bcfe14b21e49755'}

# the same functions as the website build has them (see website())
WEB_FUNCTIONS = {'agendaClubDefaults': 'bd8fb2a086cf8827', 'agendaRefreshRecordClubData': '31d6d6bc80229083', 'renderAgendaRecordEditor': '421e8dc90dd36a4d', 'saveAgendaRecordEditor': 'c6730c9015a9b6b6'}


def website(module):
    """The website build has a "meeting mode" the offline build lacks, and keeps table-backed templates. Its lines go
    into the module at the same places, only when the input is the website build."""
    def after(text, line, extra, label):
        return once(text, line, line + extra, label)
    module = once(module, "venue:p.locationTitle||p.publicLocation||[", "venue:p.publicLocation||p.locationTitle||[", 'web venue')
    i = module.index('function agendaRefreshRecordClubData(')
    j = prune.function_end(module, i)
    refresh = after(module[i:j], "record.clubName=club.name;\n  ",
                    "record.mode=record.attendanceOverride||agendaDefaultAttendance(record,club);\n  ", 'web mode')
    refresh = once(refresh, "record.venue=record.venue||defaults.venue;",
                   "const formerVenueDefault=[club.city,club.island].filter(Boolean).join(' · ');\n"
                   "  if(!record.venue||record.venue===formerVenueDefault)record.venue=defaults.venue;", 'web venue default')
    module = module[:i] + refresh + module[j:]
    module = after(module, "set('agendaEditVenue',record.venue);",
                   "\n  set('agendaEditMeetingMode',record.attendanceOverride||'');\n"
                   "  const attendanceDefault=$('agendaEditMeetingMode')?.options[0];\n"
                   "  if(attendanceDefault){\n"
                   "    const effective=agendaDefaultAttendance(record,(db.clubs||[]).find(c=>c.number===record.clubNumber));\n"
                   "    attendanceDefault.textContent=effective?'Club default · '+effective:'Use club default';\n"
                   "  }", 'web mode field')
    module = after(module, "record.venue=get('agendaEditVenue');",
                   "\n  if($('agendaEditMeetingMode'))record.attendanceOverride=get('agendaEditMeetingMode');\n"
                   "  record.mode=record.attendanceOverride||agendaDefaultAttendance(record,club);", 'web mode save')
    module = once(module, "if(row.kind==='built-in'||!row.kind){", "if((row.kind==='built-in'||!row.kind)&&!row.fromTable){",
                  'web templates')
    module = once(module, "const [date,template,theme,wod,venue]=fields;",
                  "const [date,template,theme,wod,venue,attendance]=fields;", 'web setup fields')
    return once(module, "secondaryGrid.append(template,venue);", "secondaryGrid.append(template,venue,attendance);",
                'web setup row')


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    source_path, out_path = map(pathlib.Path, sys.argv[1:])
    original = source_path.read_text(encoding='utf-8')
    page = Page(original)
    module = (HERE / 'v781' / 'agenda-engine.js').read_text(encoding='utf-8')
    manifest = json.loads((HERE / 'v781' / 'main-functions.json').read_text())

    # 1. what the public module leaves out, read from the input before anything moves
    stc = page.body('v524-stc-agenda')
    i, j = span(stc, ' /* seed:', ' function clubContacts(num)', 'contacts seed')
    module = once(module, '/*@@lift:stcSeed@@*/\n', stc[i:j], 'seed place')
    # the example roster names real members: the public module leaves it out, so it comes from the input
    example = re.search(r'const example=`[^`]*`;', original)
    if not example or original.count('const example=`') != 1:
        sys.exit('example roster: not found once in the input')
    module = once(module, '/*@@lift:exampleRoster@@*/', example.group(0), 'example roster place')
    # the v306 evaluator nickname rule is dropped: remember its helper's name, read from the input, to check it is gone
    old_rule = re.search(r'function (v306\w+Record)\(\)', page.body('function v306MeetingClubNumber('))
    if not old_rule:
        sys.exit('evaluator rule: not found in the input')
    # meeting series: its built-in contacts and its WhatsApp parser step come from the input, unchanged
    series = page.body('v500-meeting-series-js')
    i, j = span(series, ' /* v502: built-in defaults', ' const dname=', 'series defaults')
    module = once(module, '/*@@lift:seriesDefaults@@*/\n', series[i:j], 'series defaults place')
    i, j = span(series, ' /* ---------- WhatsApp parser:', None, 'series parser step')
    series_parser = series[i:j]
    # "Clear" on the website must not delete imported records: the reset part always comes from the input
    rs = page.body('v319-agenda-badge-reset-fix')
    a, b = span(rs, '  function resetAgendaWorkspaceFromImport(', None, 'reset part')
    i, j = span(module, '  function resetAgendaWorkspaceFromImport(', '})();', 'reset place')
    module = module[:i] + rs[a:b] + module[j:]
    if 'function agendaDefaultAttendance' in original:
        module = website(module)
    pictures = {}
    for rx in (r'data:[^"\'`)\s\\]{200,}', r'(?<=["\'])[A-Za-z0-9+/=]{2000,}(?=["\'])'):
        for m in re.finditer(rx, original):
            pictures[hashlib.sha256(m.group(0).encode()).hexdigest()[:12]] = m.group(0)

    def picture(m):
        if m.group(1) not in pictures:
            sys.exit('the input has no picture ' + m.group(1))
        return pictures[m.group(1)]
    module = re.sub(r'__HDG_DATA_([0-9a-f]{12})__', picture, module)
    if '</script' in module.lower():
        sys.exit('the module would end its own script element')

    # 2. the builder functions of the main script
    _, s, e, _ = page.block('function renderCommunityAgendaRecord(')
    body, spans, last = page.html[s:e], {}, 0
    for m in re.finditer(r'(?m)^(?:async\s+)?function\s*\*?\s+([A-Za-z_$][\w$]*)\s*\(', body):
        if m.start() < last:
            continue
        end = prune.function_end(body, m.start())
        last = end
        if m.group(1) in manifest:
            digest = hashlib.sha256(body[m.start():end].encode()).hexdigest()[:16]
            if digest not in (manifest[m.group(1)], WEB_FUNCTIONS.get(m.group(1))):
                sys.exit('main-script function changed since the module was made: ' + m.group(1))
            spans[m.group(1)] = (m.start(), end)
    if set(manifest) - set(spans):
        sys.exit('main-script functions not found: ' + ', '.join(sorted(set(manifest) - set(spans))))
    for a, b in sorted(spans.values(), reverse=True):
        body = body[:a] + body[b:].lstrip('\n')
    page.html = page.html[:s] + body + page.html[e:]

    # 3. the blocks that keep a part, then the blocks that go whole (by-name ones first: ids do not move)
    for marker, change in PARTIAL:
        page.edit(marker, change)
    for marker in WHOLE_BY_NAME + WHOLE:
        page.replace_element(marker, '')
    page.replace_element(START, '<script id="agenda-engine-start">agendaEngineStart();</script>')
    # the parser step keeps its place among the other parser steps; what it calls is read from the module when it runs
    page.replace_element('v500-meeting-series-js', '<script id="agenda-series-parser">\n(function(){\n'
        " const lazy=name=>(...a)=>window.hdgMeetingSeries[name](...a);\n"
        " const seriesOf=lazy('seriesOf'),clubByNo=lazy('clubByNo'),SV=lazy('SV'),splitLoc=lazy('splitLoc'),prof=lazy('prof');\n"
        + series_parser + '})();\n</script>')
    page.replace_element('v360-shared-agenda-poster-context-script', '')

    # 4. the data field behind the "Club support" line, next to the other exco fields
    anchor = 'id="agendaEditSaa" list="agendaMemberNames" autocomplete="off" placeholder="Unassigned"></div>'
    page.html = once(page.html, anchor, anchor + '\n       <div class="field" hidden><label for="agendaEditClubSupport">Club support</label>'
                     '<input id="agendaEditClubSupport" list="agendaMemberNames" autocomplete="off"></div>', 'exco field')

    # 5. the builder's style blocks become two sheets
    page.html = merge_styles(page.html, pictures)

    # 6. the module, before the main script
    a = page.block('function agendaMeetingFromWhatsApp(')[0]
    page.html = page.html[:a] + '<script id="agenda-engine">\n' + module + '</script>\n' + page.html[a:]

    # 7. the version number (v778 accepted for testing)
    titles = re.findall(r'<title>Hello Division G! (v\d+)</title>', page.html)
    if len(titles) != 1 or titles[0] not in ('v778', 'v780'):
        sys.exit('expected the v780 build (or v778 for testing), got %s' % titles)
    title = titles[0]
    page.html = page.html.replace('<title>Hello Division G! %s</title>' % title, '<title>Hello Division G! v781</title>')
    if '__HDG_APP_RELEASE__=' in page.html:
        for suffix in ('.html', ''):
            names = re.findall(r'''['"]''' + title + r'''-community''' + re.escape(suffix) + r'''['"]''', page.html)
            if len(names) != 1:
                sys.exit('release name: %d matches' % len(names))
            page.html = page.html.replace(names[0], names[0][0] + 'v781-community' + suffix + names[0][-1])

    shown = page.html[page.html.index('function v306EvaluatorDisplay('):]
    if old_rule.group(1) in page.html or 'normalized(' in shown[:shown.index('\n  }')]:
        sys.exit('evaluator rule: still in the output')

    out_path.write_text(page.html, encoding='utf-8')
    print('v781 written: %.1f MB (input %.1f MB), module %.0f KB' % (len(page.html) / 1e6, len(original) / 1e6, len(module) / 1024))


if __name__ == '__main__':
    main()
