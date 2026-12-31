"""v780: small fixes after v778.

1. A cancelled full data-pack restore now says it was cancelled (it never changed data, but said
   "merged and saved").
2. Website build: the Tasks screen calls the manual-task functions (create, tick, delete, the delete
   check) that the website build leaves out on purpose (personal tasks never go into the shared
   record; on the website tasks come from the private workspace). Each call is now guarded, so
   it can't fail if a manual task ever shows up. The offline build has these functions and is unchanged.

Usage: make_v780.py <v779.html> <out.html>  (v778 accepted for testing)
"""
import re
import sys
from pathlib import Path

source, output = map(Path, sys.argv[1:])
html = source.read_text(encoding='utf-8')


def swap(old, new, count=1):
    global html
    assert html.count(old) == count, f'{html.count(old)}x {old[:90]}'
    html = html.replace(old, new)


title, = re.findall(r'<title>Hello Division G! (v\d+)</title>', html)
assert title in ('v778', 'v779'), title  # goes on top of Codex's v779 posters once it is in; v778 only for testing
swap(f'<title>Hello Division G! {title}</title>', '<title>Hello Division G! v780</title>')
if '__HDG_APP_RELEASE__=' in html:
    for suffix in ('.html', ''):
        name, = re.findall(r"""['"]""" + title + r"""-community""" + re.escape(suffix) + """['"]""", html)
        swap(name, name[0] + 'v780-community' + suffix + name[-1])

# 1. Cancelled full restore.
swap("{ok:'Restore',danger:true}):false;\n    const result=runDataTransaction('Division Data Pack import'",
     "{ok:'Restore',danger:true}):false;\n"
     "    if(allowDestructive&&!sure){const s=$('onboardDataPackStatus');if(s){s.className='onboarding-pack-status';"
     "s.textContent='Restore cancelled. Nothing was changed.';}return false;}\n"
     "    const result=runDataTransaction('Division Data Pack import'")

# 2. Website build only: guard the manual-task calls the website build leaves out.
if 'function deleteManualTask' not in html:
    for name in ('toggleManualTask', 'canDeleteManualTask', 'saveManualTask'):
        assert f'function {name}' not in html, name
    swap("else if(act==='del-task'){deleteManualTask(id);render(true);}",
         "else if(act==='del-task'){if(typeof deleteManualTask==='function'){deleteManualTask(id);render(true);}}")
    swap("t.type==='manual'&&canDeleteManualTask(",
         "t.type==='manual'&&typeof canDeleteManualTask==='function'&&canDeleteManualTask(")
    swap("else{toggleManualTask(id);render(true);}",
         "else if(typeof toggleManualTask==='function'){toggleManualTask(id);render(true);}")
    swap("saveManualTask(e);ui.sel=",
         "if(typeof saveManualTask==='function')saveManualTask(e);ui.sel=")

output.write_text(html, encoding='utf-8')
print(f'v780 written {output}')
