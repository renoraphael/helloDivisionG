"""Build private v688 from the verified, released v686 (manual agenda project fix).

Why v688: the Bali Speakers Club slides shipped as v687 were built on v685, so v687 lacked the v686 fix
released earlier the same day by the other assistant. v688 = released v686 + the same slide changes
(make_v687_step1.py and make_v687.py: renderer edits, v686/bsc-sessions.js, v687/bsc-hall.js) + owner
requests of 9 December 2026: the speaker's Pathways badge on the speaker slide, a smaller project title,
and the Group Photo slide drawn after the club's own reference (logo, "Let's Level Up Together", club
number and Toastmasters logo across the top; the middle and the rest empty; "Group Photo" bottom left)."""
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
    '58e1d791431075c3f8e193b70d438975ee4e983616eae78237b449a8100b23a7',  # offline v686
    'e0b4ca5ec6fa9294e8844646c04a90b310e980049918a9d0cf3fd4acc2767e7f',  # community v686
    '5117b4a49953ff68739f434dbed29292f65ebdcb54a653a2bc840fc8d904b4de',  # member v686
}:
    parser.error('Expected the verified, released v686 build')
html = data.decode()

start = html.index('<script id="v469-bsc-reference-renderer">')
end = html.index('</script>', start)
r = html[start:end]
def swap(old, new):
    global r
    assert r.count(old) == 1, old
    r = r.replace(old, new)
def branches(path):
    b = (patches/path).read_text()
    assert '</script' not in b.lower()
    return b.rstrip('\n')

# Same renderer edits as the released v687 (make_v687_step1.py, make_v687.py).
swap("}else if(layout==='speaker'){", branches('v686/bsc-renderer-branches.js'))
swap("if(isBsc&&AGENDA_QR.includes(layout))body+=qr(Q.agenda,1305,40,90,'Agenda');",
     "/* v686: bottom right, 170px: the top right sits under the presenter buttons */\n"
     " if(isBsc&&AGENDA_QR.includes(layout))body+=qr(Q.agenda,1240,600,170,'')+quiet(text('Scan for the agenda',1212,782,18,300,1,500,'end'));")
swap("'speech-eval','ge-report','club-business'];", "'speech-eval','ge-report','club-business','ge-role'];")
swap("text(clean(c.value),x,y+52,38,colW-40,2,700)", "text(clean(c.value),x,y+52,38,row?Math.min(colW-40,1200-x):colW-40,2,700)")
swap("text(subtitle,110,500+(lines(t)-1)*92,36,1220,3,400)", "text(subtitle,110,500+(lines(t)-1)*92,36,1080,3,400)")
swap("}else if(layout==='session-title'){", branches('v687/bsc-renderer-branches.js'))

# v688: Pathways badge beside the path name; smaller project title.
swap("""  if(item.pathway){body+=quiet(text('PATHWAY',110,ly,18,600,1,600))+text(item.pathway,110,ly+42,30,640,1,700);ly+=100;}
  const pname=item.projectName||(item.pathway?'':item.project);
  if(pname)body+=quiet(text('PROJECT',110,ly,18,600,1,600))+text(pname,110,ly+42,28,640,2,600);""",
     (patches/'v688/speaker-pathway.js').read_text().rstrip('\n'))
# v688: Group Photo after the club's reference slide.
swap("""}else if(layout==='group-photo'){
  /* v687: everything at the top; the middle stays empty for people to gather in front of the screen */
  body=text(item.title||'Group Photo',720,150,56,1000,1,800,'middle');""",
     (patches/'v688/group-photo.js').read_text().rstrip('\n'))
swap("${layout==='welcome'?'':mark}", "${layout==='welcome'||layout==='group-photo'?'':mark}")
swap("${body}${layout==='welcome'?'':text(", "${body}${layout==='welcome'||layout==='group-photo'?'':text(")
html = html[:start] + r + html[end:]

block = ''
for ident, path in (('v686-bsc-sessions', 'v686/bsc-sessions.js'), ('v687-bsc-hall', 'v687/bsc-hall.js')):
    js = (patches/path).read_text()
    assert '</script' not in js.lower()
    block += f'<script id="{ident}">\n{js}</script>\n'
close = html.rfind('</body>')
assert close > 0
html = html[:close] + block + html[close:]

for name in ('Hello Division G! v686','v686-community','v686-member'):
    html = html.replace(name, name.replace('v686','v688'))
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
