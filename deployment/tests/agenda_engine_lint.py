#!/usr/bin/env python3
"""Agenda engine KPIs, measured on a built app. Offline; prints names and sizes, never data.

  python3 -I deployment/tests/agenda_engine_lint.py <built.html> [--base <build before the rebuild>]

Exit code 1 while any KPI fails (on the old build they all do, that is the starting point)."""
import collections
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'app-patches' / 'v778'))
import prune  # noqa: E402  (the v778 tokenizer: blocks, rules, function_end)

MODULE_SCRIPT, MODULE_STYLE = 'agenda-engine', 'agenda-engine-css'

# ---- the removal list (project/briefs/v781-removal-list.md) --------------------------------
REMOVE_SCRIPTS = '''v319-agenda-badge-reset-fix v322-agenda-dictionary-script v324-wod-runtime-fix-script
v326-pathway-badge-dom-script v371-agenda-template-library v374-agenda-club-aware-preference-ui agenda-v406-acting-roles
v415-offline-a4-pdf-export-montserrat-logo v483-roles-at-a-glance v489-agenda-step2-js v490-club-meeting-order
v491-meeting-format v519-exco-short-names v521-ttm-labels v522-edu-time v524-stc-agenda v525-short-role-names
v525-fuzzy-nickname v534-club-project-numbering v536-project-parts-js v537-ttm-typing v539-ttm-idle-save
v585-manual-education-picker v587-custom-education-support v724-importer
v360-shared-agenda-poster-context-script v500-meeting-series-js'''.split()
# blocks without an id, known by a name only they define
REMOVE_MARKERS = ['compactProjectSummaryHTML', 'v297ProjectSummary', 'editorEvaluatorName', 'syncNewFromClubState',
                  'v306MeetingClubNumber', 'formatAgendaDateV308', 'normalizeAgendaPathwayRowsV309']

# ---- not part of the builder: must stay byte-identical -------------------------------------
PARSER = re.compile(r'WhatsApp(?!Example)|^agenda(CleanSmartText|IsUnlabelledVenue|ClubTokens|FindClubFromText|'
                    r'NormalizeSpeechTime|SplitProject|SplitCredential|AddCredential|BareName|CanonName|'
                    r'NormalizePathwayName|QuotedTheme|SaveParsed)|^parseAndSaveAgendaRoster$')
OTHER = re.compile(r'Presentation|SecretSlide|MeetingTool|SmartTimer|MeetingTimer|Ballot|Poster|^igAgenda')
KEEP = re.compile(r'^(agendaMeetingFromWhatsApp|agendaPresentationSlides|agendaMeetingToolData)$|WhatsApp(?!Example)|Poster|'
                  r'Presentation|SecretSlide|MeetingTool|SmartTimer|[Mm]eetingTimer|[Bb]allot|' + PARSER.pattern)
# blocks the rebuild edits or removes; every other script block must come through byte for byte
EDITED = REMOVE_SCRIPTS + '''v329-runtime-isolation-timezone-fix v340-canonical-leadership-compact-wod-script
v344-agenda-slides-topics-script v409-split-tools-live-previews v515-lazy-agenda-tools v518-ttm-numbers-js
v582-education-tracking v593-stc-parser-and-timing-autosave v634-elective-level-parse v725-meeting-workspace'''.split()
# the same for blocks without an id: main script, pathway pickers, slide import, and the ones removed by name
EDITED_MARKERS = REMOVE_MARKERS + ['renderCommunityAgendaRecord', 'openCompactPathwayPicker', 'ttmPresentPageV471']

DECL = re.compile(r'(?<![\w$.])(?:async\s+)?function\s*\*?\s+([A-Za-z_$][\w$]*)\s*\(')
ASSIGN = re.compile(r'(?<![\w$.])(?:window\.)?([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?function\b')
AGENDA_SELECTOR = re.compile(r'agenda|\ba4\b|a4-|stc-|\.stc|bsc-|\.bsc|btc-|\.btc|m26|mbtc|bintulu|v370|v372|\.classic-|\.mks', re.I)
THEMES = {'v622-ti-theme', 'v751-shell'}  # whole-app themes, not the builder's style sheets


def load(path):
    html = pathlib.Path(path).expanduser().read_text(encoding='utf-8')
    html = re.sub(r'data:[^"\'`)\s\\]{200,}', 'data:-', html)          # pictures and fonts are not code
    html = re.sub(r'(["\'])[A-Za-z0-9+/=]{2000,}\1', r'\1-\1', html)
    scripts, styles = [], []
    for number, (kind, attrs, _, start, end, _) in enumerate(prune.blocks(html)):
        name = (re.search(r'\bid="([^"]+)"', attrs) or [None, '#%d' % number])[1]
        if kind == 'style':
            styles.append((name, html[start:end]))
        elif 'application/json' not in attrs:
            scripts.append((name, html[start:end]))
    return scripts, styles


def functions(scripts):
    """(block, name, source) of every function declaration and `name = function` assignment."""
    for block, body in scripts:
        for rx in (DECL, ASSIGN):
            for m in rx.finditer(body):
                end = prune.function_end(body, m.start())
                if end:
                    yield block, m.group(1), body[m.start():end], m.start(), end


def builder(name):
    return bool(re.search('agenda', name, re.I)) and not PARSER.search(name) and not OTHER.search(name)


def style_rules(css, a, b):
    for start, end, prelude, body_start, body_end in prune.rules(css, a, b):
        prelude = prelude.strip()
        if prelude.startswith(('@media', '@supports')):
            yield from style_rules(css, body_start, body_end)
        elif not prelude.startswith('@'):
            yield prelude, end - start, css[body_start:body_end].count('!important')


def measure(path):
    scripts, styles = load(path)
    found = list(functions(scripts))
    ids = {name for name, _ in scripts}
    left = [i for i in REMOVE_SCRIPTS if i in ids]
    left += [m for m in REMOVE_MARKERS if any(name == m and block != MODULE_SCRIPT for block, name, *_ in found)]

    count = collections.Counter(name for _, name, *_ in found if builder(name))
    twice = sorted((n, c) for n, c in count.items() if c > 1)
    lazy = sorted({m for _, body in scripts for m in re.findall(r"\[\s*'(renderAgenda\w+)'\s*,", body) if builder(m)})

    # the module, every whole block still on the removal list, and builder functions anywhere else
    whole = {name for name, body in scripts if name == MODULE_SCRIPT or name in REMOVE_SCRIPTS}
    whole |= {block for block, name, *_ in found if name in REMOVE_MARKERS}
    code = sum(len(body) for name, body in scripts if name in whole)
    last = {}
    for block, name, source, start, end in sorted(found, key=lambda f: (f[0], f[3], -f[4])):
        if block not in whole and builder(name) and start >= last.get(block, 0):
            code += end - start
            last[block] = end

    sheets, important, mixed = [], 0, 0
    for name, css in styles:
        if name in THEMES:
            continue
        rules = list(style_rules(css, 0, len(css)))
        mine = [r for r in rules if AGENDA_SELECTOR.search(r[0])]
        if name.startswith(MODULE_STYLE) or sum(r[1] for r in mine) > len(css) / 2:
            sheets.append(name)
            important += sum(r[2] for r in rules)
        else:
            mixed += sum(r[2] for r in mine)
    edited = {block for block, name, *_ in found if name in EDITED_MARKERS}
    release = lambda body: re.sub(r'v\d{3}-community', 'vNNN-community', body)  # the website's release tag moves every version
    others = collections.Counter(release(body) for name, body in scripts if name not in EDITED and name not in edited)
    return {'others': others, 'bodies': collections.Counter(release(body) for _, body in scripts),
            'left': left, 'twice': twice, 'lazy': lazy, 'kb': code / 1024, 'sheets': sheets, 'important': important, 'mixed': mixed,
            'keep': collections.Counter(source for _, name, source, *_ in found if KEEP.search(name))}


def main():
    args = [a for a in sys.argv[1:] if a != '--base']
    if not args:
        sys.exit(__doc__)
    now = measure(args[0])
    failed = []

    def kpi(ok, text):
        print(('PASS ' if ok else 'FAIL ') + text)
        if not ok:
            failed.append(text)

    kpi(not now['left'], 'removal list: %d blocks still present' % len(now['left']))
    kpi(not now['twice'] and not now['lazy'], 'builder functions defined or wrapped more than once: %d%s'
        % (len(now['twice']), ''.join('\n       %s ×%d' % t for t in now['twice'])
           + (('\n       wrapped by name: ' + ', '.join(now['lazy'])) if now['lazy'] else '')))
    kpi(now['kb'] <= 160, 'builder code %.0f KB (limit 160, pictures not counted)' % now['kb'])
    kpi(len(now['sheets']) <= 2, 'builder style blocks %d (limit 2)' % len(now['sheets']))
    kpi(now['important'] <= 300, "!important in the builder's own sheets %d (limit 300)" % now['important'])
    if '--base' in sys.argv:
        base = measure(args[1])
        lost = base['keep'] - now['keep']
        kpi(not lost, 'parser, slides, meeting tools, timer, ballot and poster: every function unchanged '
            '(%d definitions%s)' % (sum(base['keep'].values()), ', %d differ' % sum(lost.values()) if lost else ''))
        kpi(now['mixed'] <= base['mixed'], 'no !important added to the builder rules of mixed blocks (%d, was %d)'
            % (now['mixed'], base['mixed']))
        gone = base['others'] - now['bodies']
        kpi(not gone, 'script blocks the rebuild does not edit are unchanged (%d blocks%s)'
            % (sum(base['others'].values()), ', %d differ' % sum(gone.values()) if gone else ''))
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
