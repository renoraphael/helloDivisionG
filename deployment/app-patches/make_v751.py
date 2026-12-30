"""Build v751 from the released v750 offline or community file.
The sidebar and top bar are rebuilt from scratch to project/DESIGN_LANGUAGE.md ("Shell"), and deep navy is added as a
fourth colour theme (Division G blue, Loyal Blue and True Maroon keep their colours). The old shell markup, its style
rules and the layers that only placed or restyled it are deleted. In the deep navy theme, older screens keep their
layout and their hard-coded navy surfaces are pointed at the tokens. On Data, names, records and tool actions become rows
that open (v751/data.*; v750/ stays as released). No engine, database or renderer change.
Usage: python3 make_v751.py <verified v750 offline or community file> <private output path>"""
import argparse, colorsys, re
from hashlib import sha256
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent / 'v751'
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('a175dbeff643', '72254c99136e')  # offline, community (released v750)
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v750 offline or community build')
community = sha256(data).hexdigest().startswith(KNOWN[1])
html = data.decode()
removed = {}
part = lambda name: (here / name).read_text()


def swap(old, new, count=1):
    global html
    assert html.count(old) == count, (html.count(old), old[:90])
    html = html.replace(old, new)


def edit(text, pairs):
    for old, new in pairs:
        assert text.count(old) == 1, (text.count(old), old[:90])
        text = text.replace(old, new)
    return text


def block(tag, ident):
    found = re.findall(r'<%s id="%s"[^>]*>.*?</%s>\n?' % (tag, ident, tag), html, re.S)
    assert len(found) == 1, (ident, len(found))
    return found[0]


def script(ident, change):
    old = block('script', ident)
    swap(old, change(old))


def drop(tag, ident):
    old = block(tag, ident)
    removed[ident] = len(old.encode())
    swap(old, '')


# 0. Data: names and records are rows that open, tool actions are rows
# the released screen is exactly v750/data.html, so swap it whole
swap((here.parent / 'v750' / 'data.html').read_text().rstrip('\n'), part('data.html').rstrip('\n'))
swap(block('style', 'v750-data'), '<style id="v750-data">\n' + part('data.css') + '</style>\n')
swap(block('script', 'v750-data'), part('data.js').rstrip('\n') + '\n')

# 1. Sidebar: new markup. Kept from the old one: the member links (member preview) and the logo image the PowerPoint
# and slide builders read (kept hidden).
assert html.count('<aside class="sidebar">') == 1
a = html.index('<aside class="sidebar">')
b = html.index('</aside>', a) + len('</aside>')
old_side = html[a:b]
member = re.search(r'<div class="member-community-nav".*</button>\s*</div>', old_side, re.S).group(0)
logo = re.search(r'<div class="logo-card">(<img [^>]*/>)</div>', old_side).group(1)
side = edit(part('sidebar.html').rstrip('\n'), [
    ('<!--MEMBER-->', member), ('<!--LOGO-->', '    <div class="logo-card" hidden aria-hidden="true">' + logo + '</div>')])
if community:  # "Tasks & projects" stays hidden until the private-tasks check reveals it (v727)
    side = edit(side, [('<a class="nav-link hs-item" href="#projects"', '<a id="v727ProjectsNav" hidden class="nav-link hs-item" href="#projects"')])
removed['old sidebar markup'] = len(old_side.encode()) - len(member.encode()) - len(logo.encode())
html = html[:a] + side + html[b:]

# 2. Top bar: new markup. The account moved to the sidebar; theme stays in Settings; presentations are in the sidebar.
a = html.index('<div class="topbar app-header">')
b = html.index('</div>', html.index('</div>', html.index('</button>', html.index('id="presBtn"', a))) + 6) + 6
old_top = html[a:b]
assert '<section' not in old_top and old_top.count('id="userSwitcher"') == 1
removed['old top bar markup'] = len(old_top.encode())
html = html[:a] + part('topbar.html') + html[b:]

# 3. Layers that only served the old top bar
drop('style', 'v734-present')
drop('script', 'v734-present-menu')
style = block('style', 'v742-account-style')
swap(style, '<style id="v742-account-style">' + ''.join(re.findall(r'^\.v742-beta[^\n]*\n', style, re.M)) + '</style>\n')
removed['v742 top-bar account styles'] = len(style.encode()) - len(block('style', 'v742-account-style').encode())


# 4. Scripts that place or label the old shell
def phone_nav(js):
    a = js.index('  const util=[];\n')
    b = js.index('  document.body.append(bar,scrim,sheet);')
    sheet = ("  sheet.innerHTML='<div class=\"grab\"></div>'+(more.length?'<h3>'+(isMember()?'Community':'Menu')+'</h3>'+more.map((i,n)=>`<button type=\"button\" class=\"row\" data-r=\"${n}\">${svg(iconFor[i.key])}<span>${i.label}${i.sub?`<small>${i.sub}</small>`:''}</span><span class=\"chev\">›</span></button>`).join(''):'')+'<div data-account></div>';\n")
    js = js[:a] + sheet + js[b:]
    return edit(js, [
        ("return [...document.querySelectorAll('.sidebar .nav .nav-link')].filter(a=>a.style.display!=='none'&&getComputedStyle(a).display!=='none'&&",
         "return [...document.querySelectorAll('#hdgSide .nav .nav-link')].filter(a=>(a.dataset.tab==='settings'?!document.body.classList.contains('role-area-director'):getComputedStyle(a).display!=='none')&&"),
        ("bar.querySelector('button[data-more]').onclick=()=>open(!sheet.classList.contains('open'));",
         "bar.querySelector('button[data-more]').onclick=()=>{account();open(!sheet.classList.contains('open'));};"),
        ("\n  sheet.querySelectorAll('.row[data-u]').forEach(r=>r.onclick=()=>{open(false);util[+r.dataset.u].f();});", ''),
        (" function isActive(i){", """ /* v751: the account lives under More; each row presses the same item as the sidebar account menu */
 function account(){
  const host=sheet.querySelector('[data-account]');if(!host)return;host.textContent='';
  try{window.renderUserSwitcherChoices&&window.renderUserSwitcherChoices();}catch(_){}
  const text=id=>((document.getElementById(id)||{}).textContent||'').trim();
  const head=document.createElement('h3');head.style.marginTop='14px';head.textContent='Account';host.appendChild(head);
  const who=document.createElement('p');who.className='hs-who-line';who.textContent=[text('userDisplayName'),text('userDisplayRole')].filter(Boolean).join(' · ');host.appendChild(who);
  document.querySelectorAll('#userSwitcher .v742-item').forEach(item=>{
   const act=item.dataset.v742;if(act==='settings')return;
   const b=document.createElement('button');b.type='button';b.className='row';
   b.innerHTML=svg(act==='signout'||act==='switch'?'signout':'members')+'<span></span>';b.lastChild.textContent=item.querySelector('b').textContent;
   b.onclick=()=>{open(false);const el=document.querySelector('#userSwitcher [data-v742="'+act+'"]');if(el)el.click();};
   host.appendChild(b);
  });
 }
 function isActive(i){"""),
    ])


def search(js):
    a = js.index('function addButton(){')
    b = js.index('/* ---------- screen stays awake')
    new = ("/* v751: the search field is in the sidebar and calls openFind; phones keep the round button. */\n"
           "function addButton(){\n"
           " window.hdgOpenFind=openFind;\n"
           " if(!document.getElementById('hdgFindFab')){const f=document.createElement('button');f.type='button';f.id='hdgFindFab';f.className='hdg-find-fab';f.setAttribute('aria-label','Search everything');f.innerHTML='<span aria-hidden=\"true\">⌕</span>';f.addEventListener('click',openFind);document.body.appendChild(f);}\n"
           " return true;\n}\n\n")
    js = js[:a] + new + js[b:]
    a = js.index('/* The member app swaps sidebars')
    b = js.index("if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>start()", a)
    js = js[:a] + js[b:]
    return edit(js, [
        (".filter(a=>a.getClientRects().length||a.closest('.member-community-nav')).map(a=>{",
         ".filter(a=>a.getClientRects().length||a.closest('.member-community-nav')||(a.dataset.tab==='settings'&&!document.body.classList.contains('role-area-director'))).map(a=>{"),
        ("return {type:'Section',title:label,sub:'Go to',go:()=>a.click()};",
         "return {type:'Section',title:label,sub:'Go to',keys:(a.dataset.keys||'').split(',').filter(Boolean),go:()=>a.click()};"),
    ])


def theme(js):
    a = js.index("  const shell=document.querySelector('.toolbar-shell');")
    b = js.index("  const settings=document.getElementById('settings');", a)
    js = js[:a] + js[b:]
    return edit(js, [
        ("maroon:'Toastmasters True Maroon'},ORDER=(window.HDG_THEMES_ALLOWED||['classic','ti','maroon'])",
         "maroon:'Toastmasters True Maroon',navy:'Deep navy'},ORDER=(window.HDG_THEMES_ALLOWED||['classic','ti','maroon','navy'])"),
        ("const current=()=>root.classList.contains('theme-maroon')?",
         "const current=()=>root.classList.contains('theme-navy')?'navy':root.classList.contains('theme-maroon')?"),
        ("root.classList.toggle('theme-maroon',t==='maroon');",
         "root.classList.toggle('theme-maroon',t==='maroon');root.classList.toggle('theme-navy',t==='navy');"),
        ("<small>Official True Maroon with Cool Gray and Happy Yellow.</small></label>",
         """<small>Official True Maroon with Cool Gray and Happy Yellow.</small></label>
     <label class="v622-choice"><input type="radio" name="v622Theme" value="navy"><span class="v622-sw">${sw(['#0D1B2E','#14263D','#3D8BBD','#7CC0EA'])}</span><strong>Deep navy</strong><small>A darker, calmer navy.</small></label>"""),
    ])


def account(js):
    return edit(js, [
        ("""  items.push('<button type="button" role="menuitem" class="v742-item" data-v742="profile">""",
         """  if(signOutBtn())items.push('<button type="button" role="menuitem" class="v742-item" data-v742="profile">"""),
        ("""  const tail=out?'<div class="v742-sep" role="separator"></div><button""",
         """  const tail=out?'<div class="v742-sep" role="separator"></div><button type="button" role="menuitem" class="v742-item" data-v742="switch"><span class="v742-ic" aria-hidden="true">'+IC.user+'</span><span><b>Switch account</b><small>Back to the sign-in page</small></span></button><button"""),
        ("else if(a==='signout'){", "else if(a==='signout'||a==='switch'){"),
        ("if($('userDisplayName'))$('userDisplayName').textContent=r.name;", "if($('userDisplayName'))$('userDisplayName').textContent=r.first||r.name;"),
    ])


script('v642-mobile-nav', phone_nav)
script('v681-iphone-upgrades', search)
script('v622-theme-boot', lambda js: edit(js, [
    ("window.HDG_THEMES_ALLOWED||['classic','ti','maroon']", "window.HDG_THEMES_ALLOWED||['classic','ti','maroon','navy']"),
    ("if(t==='ti')", "if(t==='navy')document.documentElement.classList.add('theme-navy');else if(t==='ti')")]))
script('v622-theme-ui', theme)
script('v712-settings-wide', lambda js: edit(js, [("maroon:['True Maroon','Official Toastmasters maroon']};",
    "maroon:['True Maroon','Official Toastmasters maroon'],navy:['Deep navy','A darker, calmer navy']};")]))
script('v742-account-script', account)
script('v750-data', lambda js: edit(js, [('function stats(){', """/* v751: the sidebar dot reads the same rule as the tiles */
window.hdgDataWorst=()=>['membershipImports','officerImports'].map(k=>(imports(k)[0]||{}).date).concat(lastVisitImport())
 .map(w=>{const d=dayOf(w);return level(d?days(d):null);}).reduce((a,b)=>RANK[b]>RANK[a]?b:a,'good');
function stats(){""")]))

# engine: the breadcrumb shows the page's sidebar name, and the simplified view renames the label, not the whole link
start = "$('pageTitle').textContent = u.role==='area-director'"
end = "'Hello Division G!' : label);"
assert html.count(start) == 1 and html.count(end) == 1
a = html.index(start)
html = html[:a] + "$('pageTitle').textContent = u.role==='member' ? 'Community' : (label || 'Overview');" + html[html.index(end) + len(end):]
swap('const el=document.querySelector(`.nav-link[data-tab="${tab}"]`);\n    if(el)el.textContent=simple?pair[0]:pair[1];',
     'const el=document.querySelector(`.nav-link[data-tab="${tab}"] .hs-t`);\n    if(el)el.textContent=simple?pair[0]:pair[1];')
swap("'officers':['Officers','Officer / Exco'],", "'officers':['Officers','Officers'],")
if community:  # the sign-out button the account menu presses now sits out of sight in the sidebar
    swap("const shell=document.querySelector('.toolbar-shell');if(!shell)return false;\n",
         "const shell=document.getElementById('hsSignOut');if(!shell)return false;\n")
    swap("shell.insertBefore(b,shell.querySelector('#v622ThemeBtn')||shell.querySelector('.toolbar-present')||null);", "shell.appendChild(b);")
swap("closest('.agenda-a4-page,.presentation,svg,.ds-screen')", "closest('.agenda-a4-page,.presentation,svg,.ds-screen,.hs-side,.hs-top')", 3)

# 5. Rules for the old shell inside shared style blocks
SHELL = (r'sidebar|sidebar-shell|sidebar-brand-block|logo-card|subbrand|nav|nav-divider|nav-primary|nav-link|nav-present|'
         r'nav-utility-icon|nav-data-hub|leader-ig-schedule-link|task-route-link|task-nav-badge|topbar|app-header|titlebox|'
         r'app-title-block|toolbar-shell|toolbar-icon-btn|toolbar-present|toolbar-dropdown|task-bell-[-\w]*|user-switcher[-\w]*|'
         r'user-choice[-\w]*|user-avatar|hdg-find-btn[-\w]*|present-menu|v622-theme-btn|emy-view-toggle')
SHELL_IDS = (r'v622ThemeBtn|presBtn|presMenu|hdgFindBtn|hdgFindBar|taskBell\w+|userSwitcher|userAvatar|userDisplay\w+|'
             r'emyView\w+|pageTitle|lastUpdated|leaderIgScheduleNav|hdgToolbarSignOut|hdgMemberSignOut')
DEAD = re.compile(r'(?:\.(?:%s)|#(?:%s))(?![-\w])' % (SHELL, SHELL_IDS))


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
removed['old shell rules in shared styles'] = before - len(html.encode())

# 6. Older screens follow the deep navy theme: hard-coded navy surfaces and borders read a variable that only that theme
# sets, with the old colour as the fallback, so the other three themes look exactly as before.
RENDERER = re.compile(r'theme-|agenda|a4|presentation|deck|slide|poster|print|v728|v732', re.I)
LEGACY = {'--bg': 'canvas', '--bg2': 'canvas', '--dg-bg': 'canvas', '--flat-bg': 'canvas', '--panel': 'panel',
          '--dg-panel': 'panel', '--panel2': 'panel2', '--dg-panel-2': 'panel2', '--panel3': 'pressed', '--dg-border': 'border'}
COLOUR = re.compile(r'#([0-9a-fA-F]{6})\b|rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)')
restore, changed = {}, [0]


def level(r, g, b, prop):
    h, light, sat = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    if not (195 <= h * 360 <= 235 and 0.05 < light < 0.45 and sat > 0.35):
        return None
    if prop in LEGACY:
        return LEGACY[prop]
    if prop.startswith(('border', 'outline')):
        return 'border'
    if light >= 0.36 and sat >= 0.7:
        return 'primary'
    return 'canvas' if light <= 0.22 else 'panel' if light <= 0.255 else 'panel2' if light <= 0.275 else 'pressed'


def colour_value(value, prop):
    def one(m):
        if m.group(1):
            rgb, alpha, original = [int(m.group(1)[i:i + 2], 16) for i in (0, 2, 4)], None, m.group(0)
        else:
            rgb, alpha = [int(m.group(i)) for i in (2, 3, 4)], m.group(5)
            original = 'rgb(%d,%d,%d)' % tuple(rgb)
        name = level(*rgb, prop)
        if not name:
            return m.group(0)
        changed[0] += 1
        if alpha is None or float(alpha) >= 1:
            return 'var(--n-%s,%s)' % (name, original)
        # a see-through colour keeps its own alpha and swaps only the triplet, so it computes exactly as before
        return 'rgba(var(--n-%s-rgb,%d,%d,%d),%s)' % ((name,) + tuple(rgb) + (alpha,))
    return COLOUR.sub(one, value)


def navy_rule(whole, lead, head, body, context):
    bare = re.sub(r':not\((?:[^()]|\([^()]*\))*\)', '', head)
    # A list such as ".card, .slide-card" styles app screens too, so it is left alone only when every selector is a
    # renderer's. Slides inside the presentation overlay get their old colours back through the bridge below.
    if 'print' in context or all(RENDERER.search(s) for s in split_top(bare, ',')):
        return whole
    parts = []
    for decl in split_top(body, ';'):
        prop, colon, value = decl.partition(':')
        key = prop.split('*/')[-1].strip()
        if colon and (re.match(r'(background|border|outline)', key) or
                      (key.startswith('--') and not re.search(r'logo|ink|text|muted|accent|gold|blue', key))):
            new = colour_value(value, key)
            if new != value and key.startswith('--') and re.match(r'\s*(:root|html)\s*$', head):
                restore[key] = value.replace('!important', '').strip()
            decl = prop + colon + new
        parts.append(decl)
    return lead + head + '{' + ';'.join(parts) + '}'


styles(lambda css: walk(css, navy_rule), skip_ids=('ds-tokens', 'v750-data'))
NAVY = 'html.theme-navy'
names = ('canvas', 'panel', 'panel2', 'pressed', 'border', 'primary')
tokens = dict(zip(names, ('canvas', 'panel', 'panel-2', 'panel-pressed', 'border', 'primary')))
triplets = dict(zip(names, ('13,27,46', '20,38,61', '23,43,68', '28,51,80', '34,56,90', '61,139,189')))  # as tokens.css
bridge = (NAVY + '{' + ';'.join('--n-%s:var(--ds-%s);--n-%s-rgb:%s' % (n, tokens[n], n, triplets[n]) for n in names) + '}\n'
          # printed agendas and slides keep their colours
          + NAVY + ' :is(.agenda-a4-page,.presentation,#presentation,#clubPresentationOverlay){'
          + ';'.join(['--n-%s:initial;--n-%s-rgb:initial' % (n, n) for n in names] + ['%s:%s' % kv for kv in restore.items()]) + '}\n')

# 7. New tokens, styles and behaviour
swap(block('style', 'ds-tokens'), '<style id="ds-tokens">\n' + part('tokens.css') + '</style>\n')
close = html.rfind('</body>')
assert close > 0
html = (html[:close] + '<style id="v751-shell">\n' + bridge + part('shell.css') + '</style>\n'
        + '<script id="v751-shell-js">\n' + part('shell.js') + '</script>\n' + html[close:])
for name in ('Hello Division G! v750', 'v750-community'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v750', 'v751'), html)
args.output.write_text(html)
for name, size in removed.items():
    print(f'removed {size / 1024:6.1f} KB  {name}')
print(f'{changed[0]} navy colours pointed at the tokens; kept for agendas and slides: {sorted(restore)}')
print(args.output, sha256(args.output.read_bytes()).hexdigest())
