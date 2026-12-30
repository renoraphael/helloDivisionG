"""Build v754 from a verified v753 offline or community file.
Settings becomes one screen of cards to the owner-approved mockup: no side menu on desktop, a list of sections first
on a phone, a search box and a summary line. Every setting keeps its saved key and the function that did the work;
the old Settings markup, the layers that regrouped it and their styles are deleted.
No engine data, database, sync or renderer change.
Usage: python3 make_v754.py <verified v753 offline or community file> <private output path>"""
import argparse, re
from hashlib import sha256
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent / 'v754'
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('b90a820806b0', '5b0d78cd6e16')  # offline, community
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v753 offline or community build')
community = sha256(data).hexdigest().startswith(KNOWN[1])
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




# 1. The screen and the erase question are written anew. The question keeps its ids and functions
replace_element('<section id="settings"',
                '<section id="settings" class="tab ds-screen" hidden>\n<div class="st" id="stRoot" data-open=""></div>\n</section>',
                'old Settings markup')
replace_element('<div id="resetConfirmOverlay"', part('erase.html').rstrip('\n'), 'old erase question markup')

# 2. The layers that regrouped the old screen go. v700 also held one width rule for the whole app, which stays
old = block('style', 'v700-settings-style')
width = old[old.index('/* top bar: the page was forced'):old.index('/* the user switcher shows')]
removed['v700 style'] = len(old.encode()) - len(width.encode())
swap(old, '<style id="v754-width">\n' + width.rstrip() + '\n</style>\n')
for tag, ident in (('script', 'v700-settings'), ('script', 'v704-settings-account'),
                   ('style', 'v712-settings-wide-style'), ('script', 'v712-settings-wide')):
    old = block(tag, ident)
    removed[ident] = len(old.encode())
    swap(old, '')

# 3. The old theme card, beta card, database form handlers and file picker
cut("  const settings=document.getElementById('settings');\n  if(settings&&!settings.querySelector('.v622-appearance')){",
    "  sync();\n }\n if(document.readyState", 'old theme card')
cut(' /* ---- offline file only: Settings > Beta testing > Preview dashboard as', ' function start(){',
    'old beta card', ' window.hdBeta=BETA; /* Settings offers "Preview dashboard as" in the offline file */\n')
swap('  init();betaCard();\n', '  init();\n')
swap("  const st=$('settings');if(BETA&&st)new MutationObserver(()=>{if(!$('v742Beta'))betaCard();}).observe(st,{childList:true});\n", '')
m = list(re.finditer(r'^  function renderDatabaseSettingsV316\(\)\{\n.*?\n  \}\n', html, re.M | re.S))
assert len(m) == 1
new = '  function renderDatabaseSettingsV316(){window.hdSettingsDraw&&window.hdSettingsDraw();}\n'
removed['old database settings painter'] = len(m[0].group().encode()) - len(new)
html = html[:m[0].start()] + new + html[m[0].end():]
cut('  window.saveDatabasePreferencesV316=function(){', '  window.runDatabaseIntegrityCheckV316=', 'old database settings save')
cut("const settingsPortableImport=$('settingsPortableImport');", 'function createEmptyDashboardData(){', 'old file picker')
cut('.reset-confirm-overlay{position:fixed', '#resetConfirmButton:disabled{opacity:.4;cursor:not-allowed}',
    'old erase question style', include_end=True)
if community:
    swap("card.innerHTML='<h3>Sync &amp; account</h3><p class=\"small\">Shows whether your changes are saved to the shared version, with sign-out and recovery options.</p>';",
         "card.innerHTML='';")
    cut(""" const link=document.querySelector('.nav-link[data-tab="settings"]');""", '\n}\nfunction updateSyncAlert(){', 'sync pill route',
        " if(!(global.hdSettingsOpen&&global.hdSettingsOpen('account')))card.classList.add('float');")

# 4. Style rules that can only match the removed markup
DEAD = re.compile(r'\.(database-settings-card|database-settings-head|settings-db-[\w-]+|database-sources-card|database-source-list|'
                  r'database-source-row|database-backup-reminder|portable-data-card|portable-data-actions|reset-confirm-shell|'
                  r'reset-confirm-note|reset-confirm-actions|reset-warning-icon|v622-appearance|v622-choices|v622-choice|v622-sw|'
                  r'v742-beta|v700-[\w-]+|v704-[\w-]+)(?![\w-])|#(v700|v704|v700DataRow|v742Beta|aboutData|settingsDb\w+)(?![\w-])')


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
removed['old Settings rules in shared styles'] = before - len(html.encode())

# 5. The new screen
close = html.rfind('</body>')
assert close > 0
html = html[:close] + '<style id="v754-settings">\n%s</style>\n<script id="v754-settings-js">\n%s</script>\n' % (
    part('settings.css'), part('settings.js')) + html[close:]

for name in ('Hello Division G! v753', 'v753-community'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v753', 'v754'), html)
args.output.write_text(html)
for name, size in removed.items():
    print(f'removed {size / 1024:6.1f} KB  {name}')
print(args.output, sha256(args.output.read_bytes()).hexdigest())
