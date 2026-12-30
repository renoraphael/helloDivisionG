"""Build v758 from the released v757 offline file or the v757 community file before speed_build.py.
AD visit reports become their own screen, #visit-reports, under Area Directors, to the owner-approved mockup: a
Round 1 / Round 2 switch, the visit board, the report list and the report beside it, with adding and editing in the
edit sheet. The email import, report records, merge, visit rules, downloads, slides and AD-visit tasks are today's;
the old import box, form and report list on the Area Directors page are deleted. No database, sync or renderer change.
Area Directors read their own area only. Run speed_build.py on the community output before upload.
Usage: python3 make_v758.py <v757 offline file or v757 community file before speed_build> <private output path>"""
import argparse, re
from hashlib import sha256
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent / 'v758'
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('0dac638ef00a', '609aad6d57f2')  # v757 offline, v757 community before speed_build
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected the v757 offline file or the v757 community file before speed_build')
html = data.decode()
removed = {}
part = lambda name: (here / name).read_text()


def swap(old, new, count=1):
    global html
    assert html.count(old) == count, (html.count(old), old[:90])
    html = html.replace(old, new)


def cut(start, end, label, new='', include_end=False):
    """Delete from start up to end (or through it), both unique from start on."""
    global html
    assert html.count(start) == 1, (html.count(start), start[:90])
    a = html.index(start)
    b = html.index(end, a) + (len(end) if include_end else 0)
    removed[label] = len(html[a:b].encode()) - len(new.encode())
    html = html[:a] + new + html[b:]


def element(text, start):
    """The whole element that opens at text[start:], counting nested elements of the same tag."""
    tag = re.match(r'<(\w+)', text[start:]).group(1)
    depth = 0
    for m in re.finditer(r'<%s\b|</%s>' % (tag, tag), text[start:]):
        depth += -1 if m.group().startswith('</') else 1
        if not depth:
            return text[start:start + m.end()]
    raise AssertionError('unclosed ' + tag)


def replace_element(opening, new, label):
    global html
    assert html.count(opening) == 1, (html.count(opening), opening)
    old = element(html, html.index(opening))
    removed[label] = len(old.encode()) - len(new.encode())
    swap(old, new)


def block(tag, ident):
    found = re.findall(r'<%s id="%s">.*?</%s>\n?' % (tag, ident, tag), html, re.S)
    assert len(found) == 1, (ident, len(found))
    return found[0]


def drop_function(name, new=''):
    """Delete one top-level function, from its first line to the closing brace at the start of a line."""
    global html
    found = list(re.finditer(r'^function %s\(.*?^\}\n' % name, html, re.M | re.S))
    assert len(found) == 1, (name, len(found))
    old = found[0].group()
    assert old.count('\nfunction ') == 0, (name, 'ran into the next function')
    removed['function ' + name] = len(old.encode()) - len(new.encode())
    html = html[:found[0].start()] + new + html[found[0].end():]


# 1. The old import box, by-hand form and report list leave the Area Directors page
cut('      <div class="ad-inbox" id="adVisitInbox">', '      <footer class="note">CSP = ', 'old visit report markup')

# 2. The new screen's markup follows the Area page
opening = '<section id="area-overview"'
assert html.count(opening) == 1
area = element(html, html.index(opening))
swap(area, area + '\n' + part('visits.html').rstrip('\n'))

# 3. Breadcrumb, route and sidebar highlight
swap('<div class="hs-crumb"><span>Division G</span><i aria-hidden="true">/</i><h1 id="pageTitle">',
     '<div class="hs-crumb"><span>Division G</span><i aria-hidden="true">/</i><button type="button" id="vrCrumb" hidden>Area Directors</button>'
     '<i id="vrCrumbSep" aria-hidden="true" hidden>/</i><h1 id="pageTitle">')
swap("links.forEach(x=>x.classList.toggle('active',x.dataset.tab===id));",
     "links.forEach(x=>x.classList.toggle('active',x.dataset.tab===(id==='visit-reports'?taskTargetForArea():id)));")
swap("    if(id==='tasks')window.hdTasksRoute?.(asked);\n",
     "    if(id==='tasks')window.hdTasksRoute?.(asked);\n"
     "    if(id==='visit-reports'){$('pageTitle').textContent='Visit reports';window.hdVisitsRoute?.();}\n")

# 4. The Area page gets a "Visit reports" button with a count
swap("root.querySelector('.hdg-head').innerHTML=`<p class=\"hdg-asof\">Data as of ${esc(source.short)}</p>${hdgStatStrip(all)}`;",
     "root.querySelector('.hdg-head').innerHTML=`<div class=\"vr-headrow\"><p class=\"hdg-asof\">Data as of ${esc(source.short)}</p>"
     "${page==='area'?`<button type=\"button\" class=\"ds-btn ds-m\" onclick=\"openVisitReports()\"><span>Visit reports</span> "
     "<b>${roleScopedReports().filter(r=>r.type==='clubVisit').length}</b></button>`:''}</div>${hdgStatStrip(all)}`;")

# Area Directors have no Area Directors page, so My Area gets their way in
swap('<div class="small">Membership standing and renewal position by club</div>\n            </div>\n',
     '<div class="small">Membership standing and renewal position by club</div>\n            </div>\n'
     '            <button type="button" class="ds-btn ds-m" onclick="openVisitReports()"><span>Visit reports</span></button>\n')

# 5. The old list's painting functions go; the new screen draws itself
drop_function('renderReports', '/* the screen script draws; data changes keep calling this */\nfunction renderReports(){window.hdVisitsDraw?.();}\n')
drop_function('hdgOpenVisit', 'function hdgOpenVisit(id){window.openVisitReports(id);}\n')
for name in ('hdgShowReport', 'setAllAdReportsOpen', 'v730Scores', 'v730SummaryBadge', 'v730Warning', 'v730Notes',
             'v730Open', 'v730EntryRows', 'formatFutureLeaders', 'openVisitReports', 'v730FormState'):
    drop_function(name)
swap('  v730FormState(false);\n', '')
swap('  v730FormState(true);\n', '')
swap("  const editor=$('adReportEditor'); if(editor) editor.open=true;\n", '')
swap("  $('adReportEditor')?.scrollIntoView({block:'start'});\n", '')
swap("  if($('adReportEditor'))$('adReportEditor').open=false;\n", '')
cut("  const zone=$('adVisitDropZone');", "  const modal=$('reportSourceModal');", 'old drop zone wiring')
swap("const MANUAL_FORM_IDS=['reportForm',", 'const MANUAL_FORM_IDS=[')

# 6. Area Directors read only: the buttons are not drawn for them, and each function refuses too
AD = "if(activeDashboardUser().role==='area-director')return;"
for opening in ('function editVisitReport(id){\n', 'function deleteReport(id) {\n', 'function downloadOriginalVisitEmail(id){\n',
                'function downloadParsedVisitReport(id){\n', 'function downloadVisitReportArchive(){\n', 'function viewReportSource(id){\n'):
    swap(opening, opening + '  ' + AD + '\n')
swap('async function importADVisitEmails(files){\n', "async function importADVisitEmails(files){\n"
     "  if(activeDashboardUser().role==='area-director')return {imported:0,duplicates:0,unmatched:0,failed:0,total:0};\n")
swap("  if(activeUser.role==='area-director' && club.area!==activeUser.area) return;\n  const id=$('reportId').value||uid();",
     "  if(activeUser.role==='area-director') return;\n  const id=$('reportId').value||uid();")

# 7. A task's "Opens" can be a report
swap("community:['Open community','Community']};\nfunction whyBar(",
     "community:['Open community','Community'],'visit-reports':['Open visit reports','Visit reports']};\nfunction whyBar(")
swap("const open=OPENS[t.target==='area'?taskTargetForArea():t.target];",
     "const open=OPENS[t.type==='auto'&&t.category==='AD Visit'?'visit-reports':t.target==='area'?taskTargetForArea():t.target];")
swap("else openTaskTarget(t.target||'tasks',t.clubNumber||'');",
     "else if(t.target==='visit-reports'||(t.type==='auto'&&t.category==='AD Visit'))window.hdOpenVisitTask(t);\n"
     "  else openTaskTarget(t.target||'tasks',t.clubNumber||'');")

# The Area colours become design tokens (DESIGN_LANGUAGE "Area colours"); the Overview card reads them too
swap('--ds-soon:#F2DF74;\n', '--ds-soon:#F2DF74;\n--ds-area-1:#7CC0EA;--ds-area-2:#E58A99;--ds-area-3:#9FD3B8;--ds-area-4:#F2C48D;\n')
swap('#overview{--ag-a1:#7cc0ea;--ag-a2:#e58a99;--ag-a3:#9fd3b8;--ag-a4:#f2c48d}\n', '')
swap('style="--a:var(--ag-a${i%4+1})"', 'style="--a:var(--ds-area-${i%4+1})"')

# 8. Style rules that can only match the removed markup
DEAD = re.compile(r'\.(ad-visit-[\w-]+|ad-report-[\w-]+|ad-inbox|ad-import-drop|ad-source-badge|ad-round-complete|v730-[\w-]+|'
                  r'future-leaders?[\w-]*)(?![\w-])|'
                  r'#(reportTable|hdgReportDialog|adVisitInbox|adVisitDropZone|adReportEditor|v730FormMore|v730FormTitle)(?![\w-])')


def split_top(text, sep=','):
    out, depth, last, quote, i = [], 0, 0, '', 0
    while i < len(text):
        c = text[i]
        if c == '\\':
            i += 2
            continue
        if quote:
            quote = '' if c == quote else quote
        elif c in '"\'':
            quote = c
        elif c in '([':
            depth += 1
        elif c in ')]':
            depth -= 1
        elif c == sep and not depth:
            out.append(text[last:i])
            last = i + 1
        i += 1
    out.append(text[last:])
    return out


def dead(selector):
    """True when the selector can no longer match anything: it needs an element of the old shell."""
    rest, i = '', 0
    while True:
        m = re.compile(r':(not|is|where|has)\(').search(selector, i)
        if not m:
            rest += selector[i:]
            break
        depth, j = 1, m.end()
        while depth:
            depth += {'(': 1, ')': -1}.get(selector[j], 0)
            j += 1
        if m.group(1) != 'not' and all(dead(s) for s in split_top(selector[m.end():j - 1])):
            return True
        rest += selector[i:m.start()]
        i = j
    return bool(DEAD.search(re.sub(r'"[^"]*"|\'[^\']*\'|\[[^\]]*\]', '', rest)))


def skip(css, i):
    """Index after the comment or string starting at i, or i when there is none."""
    if css.startswith('/*', i):
        end = css.find('*/', i + 2)
        return len(css) if end < 0 else end + 2
    if css[i] in '"\'':
        j = i + 1
        while j < len(css) and css[j] not in (css[i], '\n'):
            j += 2 if css[j] == '\\' else 1
        return j + 1
    return i


def walk(css, rule):
    """Rebuild css, passing every style rule (also inside @media and the like) through rule(prelude, head, body, context)."""
    def run(css, context):
        out, i, start = [], 0, 0
        while i < len(css):
            j = skip(css, i)
            if j != i:
                i = j
                continue
            if css[i] == ';':
                out.append(css[start:i + 1])
                i = start = i + 1
                continue
            if css[i] != '{':
                i += 1
                continue
            depth, k = 1, i + 1
            while k < len(css) and depth:
                n = skip(css, k)
                if n != k:
                    k = n
                    continue
                depth += 1 if css[k] == '{' else -1 if css[k] == '}' else 0
                k += 1
            prelude, body = css[start:i], css[i + 1:k - 1]
            lead = re.match(r'(?:\s|/\*.*?\*/)*', prelude, re.S).group(0)
            head = prelude[len(lead):]
            if head.startswith('@'):
                if re.match(r'@(media|supports|layer|container)\b', head):
                    inner = run(body, context + ' ' + head)
                    out.append(lead if inner != body and not re.sub(r'/\*.*?\*/|\s', '', inner, flags=re.S)
                               else prelude + '{' + inner + css[k - 1:k])
                else:
                    out.append(css[start:k])
            else:
                out.append(rule(css[start:k], lead, head, body, context))
            i = start = k
        out.append(css[start:])
        return ''.join(out)
    return run(css, '')


def prune_rule(whole, lead, head, body, context):
    selectors = split_top(re.sub(r'/\*.*?\*/', '', head, flags=re.S))

    def trim(selector):  # drop dead alternatives from :is() / :where() lists
        def one(m):
            parts = split_top(m.group(2))
            alive = [p for p in parts if not dead(p)]
            return ':%s(%s)' % (m.group(1), ','.join(alive)) if alive and len(alive) < len(parts) else m.group(0)
        return re.sub(r':(is|where)\(((?:[^()]|\([^()]*\))*)\)', one, selector)

    alive = [trim(s) for s in selectors if not dead(s)]
    if alive == selectors:
        return whole
    return lead + ','.join(alive) + '{' + body + '}' if alive else lead


def styles(change, skip_ids=()):
    """Apply change to every <style> block that is not written inside a script."""
    global html
    pieces = re.split(r'(<script\b.*?</script>)', html, flags=re.S)
    for n in range(0, len(pieces), 2):
        pieces[n] = re.sub(r'(<style\b([^>]*)>)(.*?)(</style>)',
                           lambda m: m.group(0) if any('id="%s"' % i in m.group(2) for i in skip_ids)
                           else m.group(1) + change(m.group(3)) + m.group(4), pieces[n], flags=re.S)
    html = ''.join(pieces)

before = len(html.encode())
styles(lambda css: walk(css, prune_rule))
removed['old visit report rules in shared styles'] = before - len(html.encode())
found = re.findall(r'@keyframes v730-found\{.*?\}\}\n?', html)
assert len(found) == 1
swap(found[0], '')

# 9. The new screen's script and styles go at the end
close = html.rfind('</body>')
assert close > 0
html = (html[:close] + '<style id="v758-visits">\n%s.vr-headrow{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}\n'
        '.vr-headrow .hdg-asof{margin:0}\n</style>\n<script id="v758-visits-js">\n%s</script>\n' % (part('visits.css'), part('visits.js')) + html[close:])

for name in ('Hello Division G! v757', 'v757-community'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v757', 'v758'), html)
args.output.write_text(html)
for name, size in removed.items():
    print(f'removed {size / 1024:6.1f} KB  {name}')
print(args.output, sha256(args.output.read_bytes()).hexdigest())
