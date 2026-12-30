"""Build v752 from a verified v751 offline or community file.
The Overview is rebuilt from scratch to the owner-approved mockup and project/DESIGN_LANGUAGE.md ("Overview
components"), with the division health score of project/OVERVIEW_HEALTH.md as its own removable module. The old Overview
markup, its render functions and the layers that only restyled it are deleted. Only figures the app already records are
shown. No engine data, database or renderer change.
Usage: python3 make_v752.py <verified v751 offline or community file> <private output path>"""
import argparse, re
from hashlib import sha256
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent / 'v752'
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('2c2ff35a263f', '773771e5fb43')  # offline, community
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v751 offline or community build')
html = data.decode()
removed = {}
part = lambda name: (here / name).read_text()


def swap(old, new, count=1):
    global html
    assert html.count(old) == count, (html.count(old), old[:90])
    html = html.replace(old, new)


def block(tag, ident):
    found = re.findall(r'<%s id="%s"[^>]*>.*?</%s>\n?' % (tag, ident, tag), html, re.S)
    assert len(found) == 1, (ident, len(found))
    return found[0]


def drop(tag, ident):
    old = block(tag, ident)
    removed[ident] = len(old.encode())
    swap(old, '')


# 1. The page: new markup
a = html.index('<section id="overview"')
b = html.index('</section>', a) + len('</section>')
assert html[a:b].count('<section') == 1
removed['old Overview markup'] = b - a
html = html[:a] + part('overview.html').rstrip('\n') + html[b:]

# 2. Layers that only built or restyled the old Overview
for tag, ident in (('style', 'v708-overview-lower-style'), ('script', 'v708-overview-lower'),
                   ('style', 'v710-renewal-outlook-style'), ('script', 'v710-renewal-outlook'),
                   ('style', 'v711-recognition-compact-style'), ('script', 'v711-recognition-compact')):
    drop(tag, ident)


def cut_function(name):
    """Delete one top-level function, from its line to the closing brace at the same indent."""
    global html
    found = list(re.finditer(r'^([ \t]*)function %s\(\)[ \t]*\{.*?\n\1\}[ \t]*\n' % name, html, re.M | re.S))
    assert len(found) == 1, (name, len(found))
    m = found[0]
    assert m.group(0).count('\nfunction ') == 0, name
    removed['function ' + name] = len(m.group(0).encode())
    html = html[:m.start()] + html[m.end():]


# 3. The old render calls go; the new page renders from the same place
for label, name in (('KPI', 'renderKpis'), ('Renewal Performance', 'renderRenewalPerformance'),
                    ('Area Chart', 'renderAreaChart'), ('Health Donut', 'renderHealthDonut'),
                    ('Area Progress', 'renderAreaProgress'), ('Attention List', 'renderAttentionList'),
                    ('Analysis', 'renderAnalysis')):
    swap("  safeRender('%s',%s);\n" % (label, name), '')
    cut_function(name)
swap("  safeRender('Club Table',renderClubTable);\n",
     "  safeRender('Club Table',renderClubTable);\n  safeRender('Overview',()=>window.hdgRenderOverview&&window.hdgRenderOverview());\n")
# the KPI "Details" layer has no cards to decorate now; its figure sheets stay and the new cells open them
swap('b=wrapKpis();', 'b=true;')
swap("if(document.getElementById('kpiGrid'))annotateKpis();", '')
# the signed-in greeting is painted by the page itself, from the same dashboard user
a = html.index(' let overviewOrig=null;\n')
b = html.index(' function lockIdentity(){', a)
removed['old greeting painter'] = b - a
html = html[:a] + html[b:]
swap('  paintOverview(r);\n', '')
# the slides already gather the season's dates; "Coming up" reads the same list
swap('function keyIcon(x){', 'window.hdgKeyDates=keyDates;\nfunction keyIcon(x){')

# 4. Old Overview rules inside shared style blocks
OLD = (r'dvd-greeting[-\w]*|overview-flow[-\w]*|overview-table-scroll|v708[-\w]*|v710[-\w]*|v711[-\w]*|standing-card|'
       r'standing-action-card|attention-card|area-readiness-card|renewal-overview-card|renewal-term-summary|'
       r'recognition-unified-card')
OLD_IDS = (r'overview|kpiGrid|areaChart\w*|healthDonut\w*|standingActionSummary|attentionList|areaProgress|analysisText|'
           r'renewalTermSummary|renewalPerformanceTable|recognitionUnifiedPlanner|v708|v710')
DEAD = re.compile(r'(?:\.(?:%s)|#(?:%s))(?![-\w])' % (OLD, OLD_IDS))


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
removed['old Overview rules in shared styles'] = before - len(html.encode())

# 5. The new page: the health dial is its own style and script, so it can be removed in one step
close = html.rfind('</body>')
assert close > 0
added = ''.join('<%s id="%s">\n%s</%s>\n' % (tag, ident, part(name), tag) for tag, ident, name in (
    ('style', 'v752-health', 'health.css'), ('script', 'v752-health-js', 'health.js'),
    ('style', 'v752-overview', 'overview.css'), ('script', 'v752-overview-js', 'overview.js')))
html = html[:close] + added + html[close:]
# the health sheet is a modal dialog, which sits above the page: a hover label has to live inside it
swap(" tip.textContent=el.getAttribute('aria-label');\n",
     " (el.closest('dialog[open]')||document.body).appendChild(tip);\n tip.textContent=el.getAttribute('aria-label');\n const long=tip.textContent.length>60;tip.style.whiteSpace=long?'normal':'';tip.style.width=long?'260px':'';\n")

for name in ('Hello Division G! v751', 'v751-community'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v751', 'v752'), html)
args.output.write_text(html)
for name, size in removed.items():
    print(f'removed {size / 1024:6.1f} KB  {name}')
print(args.output, sha256(args.output.read_bytes()).hexdigest())
