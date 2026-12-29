"""Build v750 from a verified v749 offline or community file.
The Data screen (nav: Database & Imports) is rebuilt from scratch to project/DESIGN_LANGUAGE.md: three import cards
(Members, Officers, Visit reports), Export & backup, History, and a closed Advanced section. The old section markup and
the layers that only renamed, hid or restyled it are deleted, including their rules inside shared style blocks.
The import, export, backup, sync and storage code and the saved data shape are unchanged, with one approved exception:
a "Paid Status" of "Paid" now counts as active, next to "Yes" and "Active". Offline and community only.
Usage: python3 make_v750.py <verified v749 offline or community file> <private output path>"""
import argparse, re
from hashlib import sha256
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent / 'v750'
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('1e978fdcd062', 'dade4cdb5818')  # offline, community
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v749 offline or community build')
html = data.decode()
removed = {}


def swap(old, new, count=1):
    global html
    assert html.count(old) == count, (html.count(old), old[:90])
    html = html.replace(old, new)


def between(text, start, end):
    """Cut text from start up to (not including) end; both must occur exactly once."""
    assert text.count(start) == 1 and text.count(end) == 1, (text.count(start), text.count(end), start[:60], end[:60])
    a, b = text.index(start), text.index(end)
    assert a < b
    return text[:a] + text[b:]


def block(tag, ident):
    found = re.findall(r'<%s id="%s"[^>]*>.*?</%s>\n?' % (tag, ident, tag), html, re.S)
    assert len(found) == 1, (ident, len(found))
    return found[0]


def script(ident, edit):
    old = block('script', ident)
    swap(old, edit(old))


# 1. The screen: new markup in place of the old section
start = html.index('<section id="data-hub"')
end = html.index('</section>', start) + len('</section>')
old_section = html[start:end]
assert old_section.count('<section') == 1 and old_section.count('id="membershipFile"') == 1
removed['old Data section markup'] = len(old_section.encode())
swap(old_section, (here / 'data.html').read_text().rstrip('\n'))

# 2. Whole layers that only existed for the old screen
for tag, ident in (('style', 'v699-data-hub-style'), ('script', 'v699-data-hub'), ('style', 'v703-importers-style'),
                   ('script', 'v703-importers'), ('style', 'v704-details-style'), ('script', 'v704-data-details'),
                   ('style', 'v748-import-style'), ('script', 'v748-import-tidy')):
    old = block(tag, ident)
    removed[ident] = len(old.encode())
    swap(old, '')

# 3. Relabel code for the old screen (the new labels are in the markup)
before = len(html.encode())
swap("    const managerHelp=document.querySelector('.member-alias-manager-card .member-alias-help');\n", '')
swap(re.search(r"    if\(managerHelp\) managerHelp\.textContent=[^\n]*\n", html).group(0), '')
swap("    const managerIntro=document.querySelector('.member-alias-manager-card .section-title .small');\n", '')
swap(re.search(r"    if\(managerIntro\) managerIntro\.textContent=[^\n]*\n", html).group(0), '')
swap("    const search=document.getElementById('memberAliasSearch');\n"
     "    if(search) search.placeholder='Search registered name, 中文名, nickname, member ID or club…';\n", '')
a = html.index('  // Keep the identity manager aligned with the simplified Chinese-name model.')
b = html.index('  const oldRender=', a)
swap(html[a:b], '')
swap('setTimeout(()=>{cleanupChineseReadingUiV316();renderDatabaseControlCenterV316();},0)',
     'setTimeout(()=>{renderDatabaseControlCenterV316();},0)')
swap('ensureDatabasePreferencesV316();cleanupChineseReadingUiV316();', 'ensureDatabasePreferencesV316();')
removed['relabel code (v290, v316)'] = before - len(html.encode())

# wording the old layers changed at runtime, now written where the engine writes it
swap("backend.textContent=DURABLE_STORAGE.mode==='indexeddb'?'IndexedDB':DURABLE_STORAGE.mode==='localStorage-fallback'?'localStorage fallback':",
     "backend.textContent=DURABLE_STORAGE.mode==='indexeddb'?'This browser':DURABLE_STORAGE.mode==='localStorage-fallback'?'This browser (compatibility mode)':")
swap("$('memberAliasCount').textContent=`${allWithIdentity.length} with identity data · ${chineseCount} 中文名 · ${aliasTotal} aliases`;",
     "$('memberAliasCount').textContent=[allWithIdentity.length&&`${allWithIdentity.length} member${allWithIdentity.length===1?'':'s'}`,"
     "aliasTotal&&`${aliasTotal} nickname${aliasTotal===1?'':'s'}`,chineseCount&&`${chineseCount} 中文名`].filter(Boolean).join(' · ')||'No names yet';")
swap("let title='Database updated',detail=label||type,kind='Database';", "let title='Database updated',detail=label||type,kind='Data';")
swap("title='Database restored/imported';kind='Database';", "title='Database restored/imported';kind='Data';")
swap("title='Canonical Division G data refreshed';kind='Canonical';", "title='Canonical Division G data refreshed';kind='All data';")
swap("title:'Canonical Division G data refreshed',kind:'Canonical',", "title:'Canonical Division G data refreshed',kind:'All data',")

swap("`${rows.length} record${rows.length===1?'':'s'} · canonical database`", "`${rows.length} record${rows.length===1?'':'s'}`")

# 4. Approved engine fix: "Paid" in Paid Status is an active member too
swap("String(r[map.status]).toLowerCase()==='active' : true,",
     "String(r[map.status]).toLowerCase()==='active' || String(r[map.status]).toLowerCase()==='paid' : true,")


# 5. Settings (v700): drop the code that rewrote the old screen; About this data is now Settings markup
def settings(js):
    js = between(js, '/* ---- small fixes ---- */', 'function wrap(name){')
    js = between(js, '/* "Browse records" (Maintenance)', 'function boot(){')
    for old, new in (('try{if(built)refresh();else build();fixes();}', 'try{if(built)refresh();else build();}'),
                     ('function boot(){try{build();fixes();watch();}', 'function boot(){try{build();}'),
                     ('try{if(!built)build();refresh();fixes();watch();}', 'try{if(!built)build();refresh();}'),
                     ('Also: plain-words Names & Aliases count, plain history tags, a Browse records fix, and a top bar that fits.',
                      'Also: a top bar that fits.')):
        assert js.count(old) == 1, old[:50]
        js = js.replace(old, new)
    return js


before = len(html.encode())
script('v700-settings', settings)
removed['v700 code for the old screen'] = before - len(html.encode())
a = html.index('<section id="settings"')
b = html.index('</section>', a)
assert '<section' not in html[a + 10:b]
html = html[:b] + (here / 'about.html').read_text() + '    ' + html[b:]


# 6. Point the things that stay at the new markup
def drop_anywhere(js):
    pairs = (
        ("members:{label:'Members list',key:'members',input:'membershipFile'}", "members:{label:'Members list',card:'dhMembers',input:'membershipFile'}"),
        ("officers:{label:'Officers list',key:'exco',input:'officerFile'}", "officers:{label:'Officers list',card:'dhOfficers',input:'officerFile'}"),
        ("dashboard:{label:'Daily dashboard',key:'sync',input:'hubDashboardCsv'}", "dashboard:{label:'District dashboard',card:'dhDashboard',input:'hubDashboardCsv'}"),
        ("visits:{label:'Visit reports',key:'visits',input:'adVisitEmailInput'}", "visits:{label:'Visit reports',card:'dhVisits',input:'adVisitEmailInput'}"),
        ("document.querySelector('#v699Tiles .v699-tile')", "document.querySelector('#data-hub .dh-cards')"),
        ("const tile=document.querySelector(`#v699Tiles .v699-tile[data-key=\"${L.key}\"]`),panel=$('v699p-'+L.key),input=$(L.input);",
         "const card=$(L.card),input=$(L.input);"),
        ("if(panel&&panel.hidden&&tile)tile.click();", "if(type==='dashboard'){$('dhAdvanced').open=true;$('dhDashboard').open=true;$('tiSyncImportPanel').classList.add('show');}"),
        ("const target=panel||input;", "const target=card||input;"),
        ("const b=$('v699Backup');", "window.hdgDataOpen&&window.hdgDataOpen('dhBackup');const b=$('dhBackup');"),
        ("document.querySelector('label.btn:has(#importFile)')", "document.querySelector('#data-hub [data-restore]')"),
        ('Use “Choose JSON Backup” under Backup & Restore.', 'Use “Choose file” under Export & backup.'),
        ("e.target.closest('.v703-dz')", "e.target.closest('.ds-drop')"),
        ('Members list, Officers list, Daily dashboard or visit reports', 'Members list, Officers list, District dashboard or visit reports'),
    )
    for old, new in pairs:
        assert js.count(old) == 1, old[:60]
        js = js.replace(old, new)
    return js


def change_report(js):
    pairs = (("p=$('v699p-'+key);if(!p)return;", "p=$('dhReport_'+type);if(!p)return;"),
             ("if(!l){l=mk(type);p.prepend(l);}", "if(!l){l=mk(type);p.append(l);}"),
             ("b.textContent='Last change report'+(rep.date?' · '+prettyDate(rep.date):'');return b;",
              "b.textContent=cls==='v705-hist'?'What changed':'Last change report'+(rep.date?' · '+prettyDate(rep.date):'');return b;"),
             ("[['members','members'],['officers','exco']].forEach(([type,key])=>{", "['members','officers'].forEach(type=>{"))
    for old, new in pairs:
        assert js.count(old) == 1, old[:60]
        js = js.replace(old, new)
    return js


script('v706-drop-import', drop_anywhere)
script('v705-change-report', change_report)
swap("return [{type:'Section',title:'Export & presentations',sub:'Presentations, PowerPoint, backup · Database & Imports',go:()=>{a.click();setTimeout(()=>{const s=document.getElementById('v738Export');",
     "return [{type:'Section',title:'Export & backup',sub:'Backup, spreadsheet, PowerPoint · Data',go:()=>{a.click();setTimeout(()=>{window.hdgDataOpen&&window.hdgDataOpen('dhBackup');const s=document.getElementById('dhBackup');")
# the small-text normaliser must leave rebuilt screens alone (they are already at guide sizes)
swap("closest('.agenda-a4-page,.presentation,svg')", "closest('.agenda-a4-page,.presentation,svg,.ds-screen')", 3)

# 7. Rules for the old screen inside shared style blocks
HUB_ONLY = (r'data-hub[-\w]*|data-update[-\w]*|database-explorer[-\w]*|central-db[-\w]*|ti-sync[-\w]*|durable-storage[-\w]*|'
            r'member-alias-(?:manager|editor|toolbar|search|table|inline|actions)[-\w]*|cov-mini|'
            r'data-utility[-\w]*|danger-utility|onboard-center[-\w]*|onboard-coverage-mini|database-control-(?:card|head|stats)|'
            r'database-source-strip|v699[-\w]*|v703[-\w]*|v748[-\w]*|v738-ex[-\w]*')
HUB_IDS = (r'data-hub|v699[-\w]*|v738Export|v748\w+|dataUpdateHistory|databaseControlCenter|dataPortabilityAudit\w+|dbControl\w+|'
           r'tiSync\w+|memberAlias\w+|storageHealth\w+|databaseExplorer\w+|centralDb\w+|dataHub\w+|(?:membership|officer)Mapping\w+')
DEAD = re.compile(r'(?:\.(?:%s)|#(?:%s))(?![-\w])' % (HUB_ONLY, HUB_IDS))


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
    """True when the selector can no longer match anything: it needs an element of the old screen."""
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


def trim(selector):
    """Drop dead alternatives from :is() / :where() lists, so older all-pages rules stop reaching the rebuilt screen."""
    def one(m):
        parts = split_top(m.group(2))
        alive = [p for p in parts if not dead(p)]
        return ':%s(%s)' % (m.group(1), ','.join(alive)) if alive and len(alive) < len(parts) else m.group(0)
    return re.sub(r':(is|where)\(((?:[^()]|\([^()]*\))*)\)', one, selector)


def prune(css):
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
                inner = prune(body)
                out.append(lead if inner != body and not re.sub(r'/\*.*?\*/|\s', '', inner, flags=re.S)
                           else prelude + '{' + inner + css[k - 1:k])
            else:
                out.append(css[start:k])
        else:
            selectors = split_top(re.sub(r'/\*.*?\*/', '', head, flags=re.S))
            alive = [trim(s) for s in selectors if not dead(s)]
            if alive == selectors:
                out.append(css[start:k])
            elif alive:
                out.append(lead + ','.join(alive) + '{' + body + css[k - 1:k])
            else:
                out.append(lead)
        i = start = k
    out.append(css[start:])
    return ''.join(out)


# the sidebar entry (and the Cmd+K section read from it) carries the screen's own name
swap('data-tab="data-hub" data-nav-label="Database & Imports">', 'data-tab="data-hub" data-nav-label="Data">')
swap('<span class="nav-utility-icon" aria-hidden="true">⇧</span>\n          <span>Database & Imports</span>',
     '<span class="nav-utility-icon" aria-hidden="true">⇧</span>\n          <span>Data</span>')

# the one all-pages heading size would override the rebuilt screen's own title
swap('body .main section.tab:not(#overview) h2', 'body .main section.tab:not(#overview):not(:where(.ds-screen)) h2')
before = len(html.encode())
pieces = re.split(r'(<script\b.*?</script>)', html, flags=re.S)   # never touch CSS written inside scripts
for n in range(0, len(pieces), 2):
    pieces[n] = re.sub(r'(<style\b[^>]*>)(.*?)(</style>)', lambda m: m.group(1) + prune(m.group(2)) + m.group(3), pieces[n], flags=re.S)
html = ''.join(pieces)
removed['old-screen rules in shared styles'] = before - len(html.encode())

close = html.rfind('</body>')
assert close > 0
part = lambda name: (here / name).read_text()
html = (html[:close] + '<style id="ds-tokens">\n' + part('tokens.css') + '</style>\n'
        + '<style id="v750-data">\n' + part('data.css') + '</style>\n' + part('data.js') + html[close:])
for name in ('Hello Division G! v749', 'v749-community'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v749', 'v750'), html)
args.output.write_text(html)
for name, size in removed.items():
    print(f'removed {size / 1024:6.1f} KB  {name}')
print(f'removed {sum(removed.values()) / 1024:6.1f} KB  total; added {sum(len((here / n).read_bytes()) for n in ("data.html", "tokens.css", "data.css", "data.js", "about.html")) / 1024:.1f} KB')
print(args.output, sha256(args.output.read_bytes()).hexdigest())