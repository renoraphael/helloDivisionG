"""Build v757 from the released v756 offline file or the v756 community file before speed_build.py.
The Tasks & projects rebuild Sonnet wrote as v755 (files in v755/), moved onto v756 by Opus; v755 was never released.
Run deployment/app-patches/speed_build.py on the community output before upload.
Tasks and Projects & Meetings become one screen, "Tasks & projects", with three tabs (Tasks, Projects, Meetings) to
the owner-approved mockup. The task rules, the bell, dismissals and the private workspace data are today's; the old
screens' markup, scripts and styles are deleted. No database, sync or renderer change.
Usage: python3 make_v757.py <v756 offline file or v756 community file before speed_build> <private output path>"""
import argparse, re
from hashlib import sha256
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent / 'v755'
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('b9fefa92d95e', 'e13532280e4d')  # v756 offline, v756 community before speed_build
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected the v756 offline file or the v756 community file before speed_build')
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


def drop_function(name, new=''):
    """Delete one top-level function, from its first line to the closing brace at the start of a line."""
    global html
    found = list(re.finditer(r'^function %s\(.*?^\}\n' % name, html, re.M | re.S))
    assert len(found) == 1, (name, len(found))
    old = found[0].group()
    assert old.count('\nfunction ') == 0, (name, 'ran into the next function')
    removed['function ' + name] = len(old.encode()) - len(new.encode())
    html = html[:found[0].start()] + new + html[found[0].end():]


# 1. The two old screens' scripts. Read what has to be carried over before they go
if community:
    engine = block('script', 'v727-projects-editor')
    seed = 'function seed(){}'
    swap(engine, '<script id="v755-tasks-js">\n@@TASKS@@</script>\n')
    for ident in ('v727-projects-style', 'v614-projects-style'):
        old = block('style', ident)
        removed[ident] = len(old.encode())
        swap(old, '')
else:
    engine = block('script', 'v614-projects-workspace')
    # the example projects a new offline copy starts with stay as they are, without being copied into this folder
    seed = engine[engine.index(" const TLI2_NAME="):engine.index(' window.pwWorkspaceV614=')].rstrip()
    swap(engine, '<script id="v755-tasks-js">\n@@TASKS@@</script>\n')
    old = block('style', 'v614-projects-style')
    removed['v614-projects-style'] = len(old.encode())
    swap(old, '')
removed['old Projects script'] = len(engine.encode())

# 2. One screen in the page
replace_element('<section id="projects"', '', 'old Projects markup')
replace_element('<section id="tasks"',
                '<section id="tasks" class="tab ds-screen" hidden aria-label="Tasks and projects">\n<div class="tk" id="tkRoot"></div>\n</section>',
                'old Tasks markup')

# 3. One sidebar item. It opens Tasks; #projects and #meetings open the other two tabs
m = re.findall(r'^ *<a class="nav-link hs-item task-route-link" data-menu-only href="#tasks".*?</a>\n', html, re.M)
assert len(m) == 1
swap(m[0], '')
old = ('<a id="v727ProjectsNav" hidden class="nav-link hs-item" href="#projects" data-tab="projects"' if community
       else '<a class="nav-link hs-item" href="#projects" data-tab="projects"')
swap(old, '<a class="nav-link hs-item" href="#tasks" data-tab="tasks"')
swap('data-keys="projects,meetings"', 'data-keys="tasks,projects,meetings"')
swap(',[data-tab="projects"]){display:none!important}', '){display:none!important}')
if community:
    swap("    if(id==='projects') return document.body.classList.contains('hdg-authorized') && window.hdgPersonalWorkspace.snapshot().loaded;\n", '')
else:
    swap("    if(id==='projects' && u.role!=='division-director') return false; /* v614: private to the Division Director */\n", '')
swap("    let id=(location.hash||'#overview').slice(1);\n",
     "    let id=(location.hash||'#overview').slice(1);\n    const asked=id;if(id==='projects'||id==='meetings')id='tasks';\n")
swap("    $('pageTitle').textContent = u.role==='member' ? 'Community' : (label || 'Overview');\n",
     "    $('pageTitle').textContent = u.role==='member' ? 'Community' : (label || 'Overview');\n"
     "    if(id==='tasks')window.hdTasksRoute?.(asked);\n")

# the phone's More menu left the old private page out; the one screen belongs in it
swap("&&a.dataset.tab!=='projects')", ")")
swap("const iconFor={ 'overview':'overview',", "const iconFor={ 'tasks':'agenda','overview':'overview',")

# 4. The task engine stays; the functions that only painted the old screen go
default = re.findall(r"const reason=prompt\('Optional reason for dismissing this task:',(.*?)\) \?\? '';", html)
assert len(default) == 1
cut("  const ok=confirm(`Dismiss \"${task.title}\" from your task list?", '  ensureCentralDatabase(db);',
    'old dismiss prompts', "  const reason=arguments[1]||'';\n")
swap('function dismissAutoTask(id){',
     '/* the reason a dismiss sheet starts with */\nwindow.hdgDismissDefault=task=>%s;\nfunction dismissAutoTask(id){' % default[0])
drop_function('taskMatchesFilters')
for name in ('taskDisplayTitleHTML', 'taskCardHTML'):
    drop_function(name)
for name in ('setTaskListView', 'taskGroupKey', 'taskGroupedEntries', 'taskGroupCardHTML', 'taskCompactSummary'):
    if re.search(r'^function %s\(' % name, html, re.M):
        drop_function(name)
swap("let taskListView='grouped';\n", '')
drop_function('renderTasks', '/* the screen script draws; data changes keep calling this */\nfunction renderTasks(){window.hdTasksDraw?.();}\n')
if not community:
    for name in ('manualTaskOriginMeta', 'taskAssigneeLabel', 'clearManualTaskForm'):
        drop_function(name)
    swap('  clearManualTaskForm();\n', '')
    swap("  $('taskEditorDisclosure')?.removeAttribute('open');\n", '')



# 5. Style rules that can only match the removed markup
DEAD = re.compile(r'\.(tasks-[\w-]+|task-(?:item|title|detail|meta|priority|chip|due|status-control|auto-icon|actions|group|view-toggle|'
                  r'restore|dismiss|delete|check|contest|empty-positive|fixed-assignee)[\w-]*|pw-[\w-]+|v727-projects[\w-]*)(?![\w-])|'
                  r'#(taskFilter\w+|taskKpi\w+|taskEditorDisclosure|manualTask\w*|tasksFocusList|tasksList\w*|tasksPage\w+|'
                  r'tasksHeroEyebrow|taskViewGrouped|taskViewIndividual|projects|pwRoot)(?![\w-])')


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
removed['old Tasks and Projects rules in shared styles'] = before - len(html.encode())

# 6. The new screen: its script sits where the old Projects script was, its styles at the end
swap('@@TASKS@@', part('tasks.js').replace('/*__SEED__*/', seed))
close = html.rfind('</body>')
assert close > 0
html = html[:close] + '<style id="v755-tasks">\n%s</style>\n' % part('tasks.css') + html[close:]

for name in ('Hello Division G! v756', 'v756-community'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v756', 'v757'), html)
args.output.write_text(html)
for name, size in removed.items():
    print(f'removed {size / 1024:6.1f} KB  {name}')
print(args.output, sha256(args.output.read_bytes()).hexdigest())
