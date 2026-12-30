"""Build v753 from a verified v752 offline or community file.
Clubs, Officers and Members become one Directory screen: three tabs over a list and a details panel, to the
owner-approved mockup, and every add and edit form in it becomes one right-side sheet. The three hash links, the
engine figures, the fields and the saving functions are the app's own; the old list, table and form code is deleted.
No engine data, database or renderer change.
Usage: python3 make_v753.py <verified v752 offline or community file> <private output path>"""
import argparse, re
from hashlib import sha256
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent / 'v753'
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('0bb6c2c62022', '3c7bcc0adbfe')  # offline, community
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v752 offline or community build')
html = data.decode()
removed = {}
part = lambda name: (here / name).read_text()


def swap(old, new, count=1):
    global html
    assert html.count(old) == count, (html.count(old), old[:90])
    html = html.replace(old, new)


def element(text, start):
    """The whole element that opens at text[start:], counting nested elements of the same tag."""
    tag = re.match(r'<(\w+)', text[start:]).group(1)
    depth = 0
    for m in re.finditer(r'<%s\b|</%s>' % (tag, tag), text[start:]):
        depth += -1 if m.group().startswith('</') else 1
        if not depth:
            return text[start:start + m.end()]
    raise AssertionError('unclosed ' + tag)


def one(text, opening):
    assert text.count(opening) == 1, (text.count(opening), opening)
    return element(text, text.index(opening))


def function(name):
    """Match one top-level function: on one line, or closed by a brace at its own indent."""
    for pattern, flags in ((r'^([ \t]*)function %s\([^)\n]*\)[ \t]*\{[^\n]*\}[ \t]*\n', re.M),
                           (r'^([ \t]*)function %s\([^)\n]*\)[ \t]*\{[ \t]*\n.*?\n\1\}[ \t]*\n', re.M | re.S)):
        found = list(re.finditer(pattern % name, html, flags))
        if found:
            assert len(found) == 1 and '\nfunction ' not in found[0].group(0), name
            return found[0]
    raise AssertionError('no function ' + name)


def replace_function(name, new=''):
    global html
    m = function(name)
    removed['function ' + name] = len(m.group(0).encode()) - len(new)
    html = html[:m.start()] + new + html[m.end():]


# 1. The three screens. Their filter values stay, hidden, because the app's own role code reads them. The four forms
# are written anew for the edit sheet (v753/forms.html) with the same field ids, so the app's saving reads them as before
forms = dict(zip(*[iter(re.split(r'<!--form:(\w+)-->\n', part('forms.html'))[1:])] * 2))
assert list(forms) == ['club', 'officer', 'member', 'prospect']


def section(ident, keep):
    global html
    old = one(html, '<section id="%s"' % ident)
    kept = keep(old)
    new = '<section id="%s" class="tab ds-screen" hidden>\n<div class="hd" data-hd="%s"></div>\n<div hidden style="display:none!important">\n%s\n</div>\n</section>' % (ident, ident, kept)
    removed['old %s markup' % ident] = len(old.encode()) - len(new.encode())
    swap(old, new)


section('clubs', lambda s: '\n'.join((forms['club'], one(s, '<div hidden><select id="clubFilterArea'), forms['prospect'])))
section('officers', lambda s: '\n'.join((forms['officer'], '<div hidden>' + one(s, '<div class="filters no-print">') + '</div>')))


def members(s):
    toolbar = one(s, '<div class="member-directory-toolbar no-print">')
    button = one(toolbar, '<button class="btn ghost member-add-button"')
    return '\n'.join((forms['member'], '<div hidden><h2 id="memberDirectoryTitle"></h2>' + toolbar.replace(button, '') + '</div>'))


section('members', members)

# 2. The old list code goes; every place that redrew a list now redraws the Directory
redraw = lambda name, first='': 'function %s(){%swindow.hdDirDraw&&window.hdDirDraw();}\n' % (name, first)
replace_function('renderClubTable', redraw('renderClubTable', "db.ui.activeHealthFilter='';db.ui.activeRiskFilter='';"))
for name in ('renderOfficerDirectory', 'renderMemberDirectory', 'renderProspects'):
    replace_function(name, redraw(name))
for name in ('renderMembershipPaymentSummary', 'memberInlineEditorHTML', 'toggleMemberClub', 'collapseAllMemberClubs',
             'expandAllMemberClubs', 'togglePastMembers', 'toggleExcoClub', 'collapseAllExcoClubs',
             'expandAllExcoClubs', 'togglePastExco', 'tliBadge', 'openMemberEditorForNew',
             'editClub', 'editMemberRecord', 'editOfficerRecord', 'resetOfficerForm'):
    replace_function(name)
swap(" if(page==='clubs'){$('clubTable').innerHTML=shown.length?hdgTable(page,shown):hdgEmpty(all.length?'No clubs match these filters.':'No clubs yet.');return;}\n", '')
# the member pop-up's previous / next walks the list that is on screen
a = html.index('function memberProfileNavigationKeys(){')
b = html.index('source.forEach(row=>{', a)
swap(html[a:b], "function memberProfileNavigationKeys(){\n  const source=[...document.querySelectorAll('#members .hd-row[data-member-key]')];\n  const seen=new Set(),keys=[];\n  ")

# 3. Links from other screens land on the right club
a = html.index("  if(tab==='clubs'&&clubNumber){")
b = html.index('\n}\n', a)
swap(html[a:b], "  if(tab==='clubs'&&clubNumber)window.hdDirSelect?.('clubs',clubNumber);")

# 4. The old editors go: the club, member and officer pop-ups, the officer form's handler and the old form styling.
# v753/sheets.js sets the same global names, so every Edit button in the app opens the sheet
def cut(start, end, label):
    global html
    assert html.count(start) == 1, (html.count(start), start)
    a = html.index(start)
    b = html.index(end, a)
    removed[label] = len(html[a:b].encode())
    html = html[:a] + html[b:]


cut('/* ---------- Clubs: the existing club form, shown in the pop-up ---------- */', '/* ---------- TLI page ---------- */', 'v663 club, member and officer editors')
cut("$('officerForm').addEventListener('submit'", "['officerAreaFilter',", 'old officer form handler')
swap(" window.editClub=id=>openClub(id);\n if(typeof saveInlineMemberEdit==='function')window.editMemberRecord=key=>openMember(key);\n"
     " if(typeof deleteOfficerRecord==='function'&&$i('officerForm'))window.editOfficerRecord=id=>openOfficer(id);\n", '')
swap(' window.v663NewOfficer=()=>openOfficer(null,null);\n', '')
a = html.index(" const xa=document.querySelector('#officers .directory-title-actions');")
b = html.index('\n', a)
html = html[:a] + html[b + 1:]
# global search opens a person in the Directory; the old pop-up stays for views without the Members list
swap("go:()=>{if(typeof window.showMemberDetail==='function')return window.showMemberDetail(m.key);if(typeof window.openMember==='function')",
     "go:()=>{if(window.hdDirOpenMember?.(m.key))return;if(typeof window.showMemberDetail==='function')return window.showMemberDetail(m.key);if(typeof window.openMember==='function')")
swap("    if(m&&typeof window.showMemberDetail==='function')return window.showMemberDetail(m.key);\n    const c=",
     "    if(m&&window.hdDirOpenMember?.(m.key))return;\n    if(m&&typeof window.showMemberDetail==='function')return window.showMemberDetail(m.key);\n    const c=")
# an older script wrote its own hint under the name field; the sheet's information button says it now
cut("    const canonical=document.getElementById('memberNameEdit');\n", "  }\n  document.addEventListener('DOMContentLoaded',()=>{\n    simplifyChineseIdentityUI();", 'old name hint')
# a redraw while a sheet is open must not move the chosen club
swap("['memberClubEdit','officerClubEdit'].forEach(id=>$(id).innerHTML=clubOpts);",
     "['memberClubEdit','officerClubEdit'].forEach(id=>{const e=$(id),v=e.value;e.innerHTML=clubOpts;if(v)e.value=v;});")
swap("const MANUAL_FORM_IDS=['memberForm','officerForm','clubForm','prospectForm',", "const MANUAL_FORM_IDS=[")
# one person's memberships and main record are decided by the profile's own rules
swap('  function manageIdentity(rows){',
     '  window.hdMemberRows={identity:identityRowsFromRecordV331,visible:visibleRows,canonical:canonicalRow};\n'
     '  function manageIdentity(rows){')

# 5. Sidebar: one Directory item. The Officers and Members links stay for the phone tab bar, search and old links
link = one(html, '<a class="nav-link hs-item" href="#clubs" data-tab="clubs"')
icon = ('<svg class="hs-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="15" height="18" rx="2"/>'
        '<circle cx="12.5" cy="10" r="2.5"/><path d="M8.5 17c.8-2 2.2-3 4-3s3.2 1 4 3M3 8h2M3 12h2M3 16h2"/></svg>')
swap(link, re.sub(r'<svg.*?</svg>', icon, link, flags=re.S).replace('>Clubs</span>', '>Directory</span>'))
swap("'clubs':['Clubs','Clubs'],", "'clubs':['Directory','Directory'],")
swap("(a.dataset.tab==='settings'&&!document.body.classList.contains('role-area-director'))).map(a=>{",
     "(a.dataset.tab==='settings'&&!document.body.classList.contains('role-area-director'))||(/^(officers|members)$/.test(a.dataset.tab||'')&&!document.body.classList.contains('ad-simple'))).map(a=>{")

# an old #growth link opens the Directory on the growth pipeline
swap("if(id==='growth'){id='clubs';", "if(id==='growth'){id='clubs';window.hdGrowth=true;")

# 6. The new screen
close = html.rfind('</body>')
assert close > 0
html = html[:close] + ''.join('<style id="v753-%s">\n%s</style>\n<script id="v753-%s-js">\n%s</script>\n' % (
    name, part(name + '.css'), name, part(name + '.js')) for name in ('directory', 'sheets')) + html[close:]

for name in ('Hello Division G! v752', 'v752-community'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v752', 'v753'), html)
args.output.write_text(html)
for name, size in removed.items():
    print(f'removed {size / 1024:6.1f} KB  {name}')
print(args.output, sha256(args.output.read_bytes()).hexdigest())
