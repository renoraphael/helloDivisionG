"""Build v739 from a verified v738 file (which already contains the starting team photos): the attention cards lead with the count and list the clubs as whole-name chips."""
import re
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

parser = ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('576dd621eb7f', '0f34d4efb771', '5da2fa514695')  # offline, community, member (v738)
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v738 build')
html = data.decode()

def swap(old, new):
    global html
    assert html.count(old) == 1, (html.count(old), old[:100])
    html = html.replace(old, new)

# 1. Training slide 9: count on the left, smaller title, clubs as chips (four at most, then "+N more")
a = html.index("${KINDS.map(([kind,label,tone])=>{const l=att.filter(r=>r.kind===kind);return `<div class=\"v732-att b-${tone}\">")
end_marker = "}).join('')}</div></div>`));\n out.push(keyDatesSlide());"
b = html.index(end_marker, a)
assert html.count("<div class=\"v732-att b-${tone}\">") == 1 and b - a < 800
html = html[:a] + r"""${KINDS.map(([kind,label,tone])=>{const l=att.filter(r=>r.kind===kind);return `<div class="v732-att v739-att b-${tone}"><div class="v739-n t-${tone}-text">${l.length}</div><div class="v739-main"><div class="v728-strong v739-t">${label}</div>${l.length?`<div class="v739-chips">${l.slice(0,4).map(r=>`<span class="v739-chip">${E(r.name)}</span>`).join('')}${l.length>4?`<span class="v739-chip v739-more">+${l.length-4} more</span>`:''}</div>`:'<div class="v728-dim v739-none">None</div>'}</div></div>`;""" + html[b:]

# 2. Situation report, Needs attention: the same count-first heading
swap('<div class="v728-kind-t"><span>${label}</span> <span class="t-${tone}-text">${l.length}</span></div>',
     '<div class="v728-kind-t v739-kt"><span class="v739-kn t-${tone}-text">${l.length}</span><span class="v739-kl">${label}</span></div>')

# 3. Timor-Leste (Dili) as the next target: a dashed orange ring, labelled "Dili · Next", not counted as an active club
DILI = (-8.556, 125.578)
swap(" const rows=regionOrder.map(r=>[r,places.pinned.filter(g=>g.region===r).flatMap(g=>g.clubs)]).filter(([,l])=>l.length);\n",
     " const rows=regionOrder.map(r=>[r,places.pinned.filter(g=>g.region===r).flatMap(g=>g.clubs)]).filter(([,l])=>l.length);\n"
     " const noTL=!places.pinned.some(g=>g.region==='Timor-Leste'),dili=framePct(-8.556,125.578,G);\n"
     " const nextPin=noTL?`<div class=\"v732-pt v739-next\" style=\"left:${dili.x.toFixed(2)}%;top:${dili.y.toFixed(2)}%\"><i class=\"v739-ring\"></i><span class=\"v732-pl d-t\">Dili · Next</span></div>`:'';\n"
     " const nextRow=noTL?`<div class=\"v732-island v739-island-next\"><div class=\"v732-island-h\"><span class=\"v728-strong\">Timor-Leste · Next: Dili</span></div></div>`:'';\n")
swap("${mapImg('g',G,W5,'Division G with club cities')}${pins}</div>", "${mapImg('g',G,W5,'Division G with club cities')}${pins}${nextPin}</div>")
swap("</div></div>`).join('')}</div></div>`));\n\n /* 6. Challenges and opportunities */",
     "</div></div>`).join('')}${nextRow}</div></div>`));\n\n /* 6. Challenges and opportunities */")
# the same marker on Community > Division G map (not in the island views, not counted)
swap("  const online=groups.get('online')?.clubs||[];\n  const other=groups.get('other')?.clubs||[];\n",
     "  const online=groups.get('online')?.clubs||[];\n  const other=groups.get('other')?.clubs||[];\n"
     "  const noTL=!mapped.some(g=>g.region==='Timor-Leste'),dl=dmapXY(-8.556,125.578),dlf=d87Frame(-8.556,125.578);\n"
     "  const nextPin=(noTL&&!selected)?`<div class=\"dmap-next\" data-fx=\"${dlf.x.toFixed(2)}\" data-fy=\"${dlf.y.toFixed(2)}\" style=\"left:${dl.x.toFixed(2)}%;top:${dl.y.toFixed(2)}%\" role=\"img\" aria-label=\"Dili, Timor-Leste: next target, not an active club\"><i></i><span>Dili · Next</span></div>`:'';\n"
     "  const nextRow=(noTL&&!selected)?'<div class=\"dmap-row dmap-row-next\"><span>Timor-Leste · Next: Dili</span></div>':'';\n")
swap("      ${pins}\n    </div>\n    <aside class=\"dmap-side\">", "      ${pins}${nextPin}\n    </div>\n    <aside class=\"dmap-side\">")
swap("<strong class=\"dmap-big\">${clubs.length} clubs</strong>${regionRows}", "<strong class=\"dmap-big\">${clubs.length} clubs</strong>${regionRows}${nextRow}")

# 4. PPTX: keep dashed borders dashed (the Timor-Leste "next" ring and row)
swap("line:line&&even?{...line,width:bw*.75}:{color:'000000',transparency:100}", "line:line&&even?{...line,width:bw*.75,...(cs.borderTopStyle==='dashed'?{dashType:'dash'}:{})}:{color:'000000',transparency:100}")

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = html[:close] + '<style id="v739-attention-style">\n' + (here / 'v739' / 'attention.css').read_text() + '</style>\n' + html[close:]

for name in ('Hello Division G! v738', 'v738-community', 'v738-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v738', 'v739'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
