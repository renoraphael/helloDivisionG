"""Step 1 of the slides build that shipped as v687 (it was numbered v686 by mistake: another v686,
the manual project fix in make_v686.py, had been released earlier the same day; see make_v688.py).

Build the intermediate slides file from a verified v685 file.

v686 (owner request 8 December 2026), Bali Speakers Club slides:
- the agenda QR moves to the bottom right at 170px (was 90px top right, under the presenter's
  Fullscreen / Close buttons and the storyboard's Hide button) so it can be scanned;
- speaker slides become a card: speech title, pathway, project, level bar, timing lights, evaluator;
- session title slides, one slide per General Evaluation speaker, next-theme reveal after Club Business,
  Hall of Fame title not secret (app-patches/v686/bsc-sessions.js)."""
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
    'f7cef59c6ff5cad5afa0c52c8142b8cfb3b148c0f63f5c966e93cf81c051c48c',  # offline
    '7c5ba645143519194af84ed95d382be91cf24fd0b1fa515c75de38284e5ab5ba',  # community
    '540c561a42a3fb9c09f3120a4ffb2eec13b9a23c82f92222b1df1feb41297e6e',  # member
}:
    parser.error('Expected a verified v685 build')
html = data.decode()

# The v469 Bali Speakers Club renderer, edited in place.
start = html.index('<script id="v469-bsc-reference-renderer">')
end = html.index('</script>', start)
r = html[start:end]
def swap(old, new):
    global r
    assert r.count(old) == 1, old
    r = r.replace(old, new)
branches = (patches/'v686/bsc-renderer-branches.js').read_text()
assert '</script' not in branches.lower()
swap("}else if(layout==='speaker'){", branches.rstrip('\n'))
swap("if(isBsc&&AGENDA_QR.includes(layout))body+=qr(Q.agenda,1305,40,90,'Agenda');",
     "/* v686: bottom right, 170px: the top right sits under the presenter buttons */\n"
     " if(isBsc&&AGENDA_QR.includes(layout))body+=qr(Q.agenda,1240,600,170,'')+quiet(text('Scan for the agenda',1212,782,18,300,1,500,'end'));")
swap("'speech-eval','ge-report','club-business'];", "'speech-eval','ge-report','club-business','ge-role'];")
# Keep grid values and editorial subtitles clear of the QR corner.
swap("text(clean(c.value),x,y+52,38,colW-40,2,700)", "text(clean(c.value),x,y+52,38,row?Math.min(colW-40,1200-x):colW-40,2,700)")
swap("text(subtitle,110,500+(lines(t)-1)*92,36,1220,3,400)", "text(subtitle,110,500+(lines(t)-1)*92,36,1080,3,400)")
html = html[:start] + r + html[end:]

js = (patches/'v686/bsc-sessions.js').read_text()
assert '</script' not in js.lower()
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<script id="v686-bsc-sessions">\n{js}</script>\n' + html[close:]

for name in ('Hello Division G! v685','v685-community','v685-member'):
    html = html.replace(name, name.replace('v685','v686'))
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
