"""Build private v715 from a verified v714 file.

v715: guided contest editor (pickers, suggested name and numbers, member search, next steps); Area and Division contests are in person."""
import re
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

parser = ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
patches = Path(__file__).resolve().parent
root = patches.parents[1]
data = args.source.read_bytes()
if args.source.resolve()==args.output.resolve() or args.output.resolve().is_relative_to(root/'docs'):
    parser.error('Use a separate private output path')
if sha256(data).hexdigest() not in {
    '69406603912c98ddb9344b1f816d88491deee9de078fcef2deb1de163f679afb',  # offline
    'bf3e184f65c6e6c488bfe3b0f673bee758f8b33df7d440f71ab3092e76bde67c',  # community
    '5ec31295be5d1438c2ae9cc0a803b089363ce99b1645b1c7a8b1eb84362bdfa1',  # member
}:
    parser.error('Expected a verified v714 build')
html = data.decode()

js = (patches/'v715/contest-editor.js').read_text()
css = (patches/'v715/editor.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()

def swap(old, new, label):
    global html
    assert html.count(old) == 1, (label, html.count(old))
    html = html.replace(old, new)

# inside the v663 editor script: the contest functions are replaced (not wrapped), so they keep using its helpers
start = html.index('\nfunction openContest(id,tab){') + 1
end = html.index('/* ---------- Clubs:', start)
html = html[:start] + js + html[end:]
swap("d.querySelector('.v663-save').textContent=saveLabel||'Save';",
     "d.querySelector('.v663-save').textContent=saveLabel||'Save';d.querySelector('.v663-save').disabled=false;d.classList.remove('v715','v715-dirty');",
     'reset save button')
swap("<div class=\"v663-team\"><div><span>Contest Chair</span><b>${H(c.chair||'Not assigned')}</b></div><div><span>Chief Judge</span><b>${H(c.chiefJudge||'Not assigned')}</b></div></div>",
     "<div class=\"v663-team\"><div><span>Contest Chair</span><b>${cardPerson715(c,'chair')}</b></div><div><span>Chief Judge</span><b>${cardPerson715(c,'chiefJudge')}</b></div></div>",
     'card people')
# TLI Lead / PIC uses the same member search
swap("F.text('v663TLead','Lead / PIC',s.lead,{wide:1,list:'v663People',ph:'Search a member or type a name'})",
     "personField('v663TLead','Lead / PIC',s.lead,linkOf715(s,'lead'))", 'tli lead field')
start = html.index('\nfunction openTli(')
end = html.index('openDlg(d);armDirty(d);', start)
html = html[:end] + "wirePerson(d,'v663TLead');" + html[end:]
start = html.index('\nfunction saveTli(')
old = "const item={...existing,...draft,id};"
at = html.index(old, start) + len(old)
assert at - start < 6000
html = html[:at] + "\n {const l=readLink715('v663TLead');if(l&&l.name===item.lead)item.leadLink=l;else delete item.leadLink;}" + html[at:]
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v715-contest-editor-style">\n{css}</style>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v714','v714-community','v714-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v714','v715'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
