"""Build v726 from a verified v725 file: meeting stage buttons say Before / During / After the meeting and what each holds; TLI club lists show each round as a seven-seat meter; Saved meetings are compact date chips."""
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
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
if sha256(data).hexdigest() not in {
    'e61eda8886be4820ac125bb094347cf8ade503f339b48a7185b51ed9adf7ef2f',  # offline
    '8ce3a3a9ddba99e162780ec1f45ba0214458e97d08f770d32ae7c5b2347485bb',  # community
    '683d082c8927dc3e5679652ac3e6352b321a00cb671d7605647dc96b41f288cd',  # member
}:
    parser.error('Expected a verified v725 build')
html = data.decode()

def swap(old, new, count=1):
    global html
    assert html.count(old) == count, (old, html.count(old))
    html = html.replace(old, new)

stages = (
    ('prepare', 'Prepare', 'Before the meeting', 'Agenda · Table Topics · Slides'),
    ('run', 'Run', 'During the meeting', 'Present · Timer · Voting'),
    ('results', 'Results', 'After the meeting', 'Timing report · Vote results'),
)
for action, old, title, hint in stages:
    swap(f'<button type="button" data-v725-action="{action}">{old}</button>',
         f'<button type="button" class="v726-stage" data-v725-action="{action}"><strong>{title.split()[0]}<span class="v726-tail"> {title.partition(chr(32))[2]}</span></strong><small>{hint}</small></button>')
swap('aria-label="Preparation tools"', 'aria-label="Before the meeting tools"')
swap('aria-label="Live meeting tools"', 'aria-label="During the meeting tools"')

# TLI page club lists: each round is a seven-seat meter, ticked when it meets the NEED target. "Almost there" keeps its note under the club name.
swap("const score=r=>`TLI 1: ${r.t1} · TLI 2: ${r.t2}`;",
     "const score=r=>({html:[['TLI 1',r.t1],['TLI 2',r.t2]].map(([k,n])=>{const ok=n>=NEED,say=`${k}: ${n} of 7 officer roles trained${ok?', target met':' (needs '+NEED+')'}`;return `<span class=\"v726-tli${ok?' ok':''}\" role=\"img\" aria-label=\"${say}\" title=\"${say}\"><span class=\"v726-top\" aria-hidden=\"true\"><b>${k}</b><span>${ok?'✓ ':''}${n}/7</span></span><span class=\"v726-seats\" aria-hidden=\"true\">${Array.from({length:7},(_,i)=>`<i${i<n?' class=\"on\"':''}></i>`).join('')}</span></span>`}).join('')});")
swap("const row=(r,txt)=>`<li><span class=\"v702-n\">${esc(r.name)}</span><span class=\"v702-s\">${esc(txt)}</span></li>`;",
     "const row=(r,txt,note)=>`<li><span class=\"v702-n\">${esc(r.name)}</span>${note?`<span class=\"v726-note\">${esc(note)}</span>`:''}<span class=\"v702-s${txt&&txt.html?' v726-tlis':''}\">${txt&&txt.html?txt.html:esc(txt)}</span></li>`;")
swap("list(g.almost,r=>row(r,'Needs '+needs(r)))", "list(g.almost,r=>row(r,score(r),'Needs '+needs(r)))")

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = html[:close] + '<style id="v726-stage-labels">\n' + (patches / 'v726' / 'stages.css').read_text() + (patches / 'v726' / 'tli.css').read_text() + (patches / 'v726' / 'saved.css').read_text() + '</style>\n' + html[close:]

for name in ('Hello Division G! v725', 'v725-community', 'v725-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v725', 'v726'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
