"""v775 My Area and Club posters. Apply to a private v773 or v774 build."""
import re
import sys
from pathlib import Path

source, output = map(Path, sys.argv[1:])
assets = Path(__file__).with_name('v775')
html = source.read_text(encoding='utf-8')


def swap(old, new):
    global html
    assert html.count(old) == 1, old[:90]
    html = html.replace(old, new)


title, = re.findall(r'<title>Hello Division G! v77[34]</title>', html)
version = re.search(r'v77[34]', title).group()
swap(title, title.replace(version, 'v775'))
if '__HDG_APP_RELEASE__=' in html:
    for suffix in ('.html', ''):
        name, = re.findall(r"""['"]""" + version + '-community' + re.escape(suffix) + """['"]""", html)
        swap(name, name.replace(version, 'v775'))


def editor(folder):
    css = (folder / 'posters.css').read_text(encoding='utf-8')
    js = (folder / 'posters.js').read_text(encoding='utf-8')
    return f'<style id="posters768">{css}</style>\n<script>{js}</script>'


swap(editor(assets.with_name('v768')), editor(assets))

def section(start, end, replacement=''):
    at = html.index(start)
    swap(html[at:html.index(end, at)], replacement)


# Remove both mode selectors and the old home. Leave stored preferences inert.
section('<div class="emy-view-toggle hs-seg ds-seg"', '<details class="hs-bell"')
section('function adViewMode(', 'function switchDashboardUser(')
section("  if(id==='g3-emy'&&!db.ui.emyViewMode)", "\n  ", '')
swap("  if(id==='g1-evans'&&!db.ui.evansViewMode)db.ui.evansViewMode='simple';", '')
swap('  applyEmyViewMode();', '')
section("  ${row('Area Director home'", '  <div data-st="preview"')
section(' const modes=[db.ui?.emyViewMode', "\n ", '')
swap(" press('home',modes[0]===modes[1]?modes[0]:'');", '')
section("  if(set==='home'){db.ui=", '  return;', '  store(set,Number(v));\n')
section('<section id="ad-home"', '<section id="area-overview"',
        '<section id="ad-home" class="tab ds-screen" aria-label="My Area" hidden></section>\n    ')
section('function renderAreaDirectorHome(){', 'function initToolbarInteractions(',
        'function renderAreaDirectorHome(){window.drawMyArea775?.();}\n\n')

# Area Directors get the existing read-only v765 detail view. No changes to member routes.
swap("    if(u.role==='division-director' && id==='ad-home') return false;", '')
swap("['overview','area-overview','settings','data-hub'].includes(id)",
     "['overview','settings','data-hub'].includes(id)")
section('    // Belt-and-suspenders: My Area', '    const link=links.find')
section("/* v99 — My Area exists only", "</style>")
swap('[data-tab="overview"],[data-tab="area-overview"],[data-tab="settings"],[data-tab="data-hub"]',
     '[data-tab="overview"],[data-tab="settings"],[data-tab="data-hub"]')
swap('body:not(.role-area-director) #hdgSide .nav-link[data-tab="ad-home"]', 'body.role-member #hdgSide .nav-link[data-tab="ad-home"]')
swap("['overview|ad-home','clubs','members','community']", """document.body.classList.contains('role-area-director')?
 ['ad-home','tasks','community','club-meetings']:['overview','clubs','members','community']""")
swap("'ad-home':'My Area','area-overview':'Area'", "'ad-home':'My Area','club-meetings':'Meetings','tasks':'Tasks','area-overview':'Area'")
swap("'ad-home':'overview','area-overview':'area'", "'ad-home':'overview','club-meetings':'events','area-overview':'area'")

# Share role-scoped facts, icon set, goals and detail selection with Area Directors.
anchor = 'window.hdAreaDraw=render;'
swap(anchor, anchor+'\n'+(assets / 'home.js').read_text(encoding='utf-8'))
style = (assets / 'home.css').read_text(encoding='utf-8')
swap('<style id="posters768">', '<style id="home775">'+style+'</style>\n<style id="posters768">')
output.write_text(html, encoding='utf-8')
