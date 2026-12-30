"""v771: database plan stage 2. The Toastmasters logos are built into the app, so the shared record stops
keeping a second copy of them (about 1.6 MB of the 2.8 MB every leader downloads at sign-in).

Run on the v770 desktop or community HTML. Only the save step changes: before a save, any logo identical to the
app's own copy is left out of `database.assets` (the `assets` key itself stays, so the server's "would discard
existing database fields" guard still passes). Every app version already puts the built-in logos back when it
opens the data, so older and newer versions read the smaller record the same way. A logo that differs from the
app's copy would still be saved. The record shrinks at the next real save; opening the app alone saves nothing.
"""
import re
import sys
from pathlib import Path

source, output = map(Path, sys.argv[1:])
html = source.read_text(encoding='utf-8')


def swap(old, new):
    global html
    assert html.count(old) == 1, old[:90]
    html = html.replace(old, new)


title, = re.findall(r'<title>Hello Division G! v770</title>', html)
swap(title, '<title>Hello Division G! v771</title>')
if '__HDG_APP_RELEASE__=' in html:
    for suffix in ('.html', ''):
        name, = re.findall(r"""['"]v770-community""" + re.escape(suffix) + """['"]""", html)
        swap(name, name[0] + 'v771-community' + suffix + name[-1])
# The cloud adapter exists only in builds that sync (the offline file has none).
old = " if(out.database){delete out.database.workspaceV614;out.database.tasks=[];}\n"
if old in html:
    swap(old, old + (
        " // v771 (database plan stage 2): built-in logos are not saved again in the shared record.\n"
        " try{const a=out.database&&out.database.assets,c=typeof CANONICAL_BRAND_ASSETS==='object'?CANONICAL_BRAND_ASSETS:null;\n"
        "  if(a&&c&&typeof a==='object')for(const k of Object.keys(a))if(c[k]&&a[k]&&c[k].dataUri&&a[k].dataUri===c[k].dataUri)delete a[k];}catch(_){}\n"))
output.write_text(html, encoding='utf-8')
print('v771 written', output)
