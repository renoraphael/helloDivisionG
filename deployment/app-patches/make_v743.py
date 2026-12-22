"""Build v743 from a verified v742 file: the Situation report's six KPI cards are laid out top-down with even padding, centred, and each has an icon beside its label (the "Renewed until Mar 2027" label is one uppercase label); the area progress table shows one elongated pill per club instead of a thin bar. Run once per build (offline, community; the member build joins when a v742 member build exists)."""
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
KNOWN = ('86895dfa3458', '50bbe7ef25a2', '272df184aa4a')  # offline, community (v742), member (v742, rebuilt from the recovered v741 member)
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v742 build')
html = data.decode()

def swap(old, new):
    global html
    assert html.count(old) == 1, (html.count(old), old[:100])
    html = html.replace(old, new)

# 1. KPI card: label row with icon (a picture, so the PowerPoint export carries it), then number, sub, bar, footnote at fixed heights
swap("const table=(cols,head,rows,cls='')=>",
     """const kpiTile=({label,value,sub,tone='accent',pc,foot,icon})=>{
 const col={green:'#4fcc97',red:'#f06b78',teal:'#67b9d7',gold:'#f2b94b'}[tone]||(getComputedStyle(document.body).getPropertyValue('--v728-accent').trim()||'#76afff');
 const svg=iconSVG(icon).replace('class="icon-svg"','xmlns="http://www.w3.org/2000/svg" width="48" height="48"').replace('stroke="currentColor"',`stroke="${col}"`).replace('stroke-width="1.9"','stroke-width="1.8"').replace(/fill="currentColor"/g,`fill="${col}"`);
 return `<div class="v728-tile b-${tone}"><div class="v743-lab"><img class="v743-ic" data-svg="1" alt="" aria-hidden="true" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}"><div class="v728-label">${E(label)}</div></div><div class="v728-value">${E(value)}</div><div class="v728-sub">${E(sub||'')}</div>${bar(pc,tone)}<div class="v728-foot">${E(foot||'')}</div></div>`;
};
const pills=(a,b,tone)=>`<div class="v728-ratio"><div class="v728-num"><span class="v728-strong">${a}/${b}</span> <span class="v728-dim">${P(a,b)}%</span></div><div class="v743-pills" style="--n:${Math.max(1,b)}">${Array.from({length:b},(_,i)=>`<i class="v743-pill ${i<a?'t-'+(tone||toneMar(P(a,b))):'off'}"></i>`).join('')}</div></div>`;
const table=(cols,head,rows,cls='')=>""")
swap("const body=`<div class=\"v728-tiles v728-3\">${cards.map(c=>tile({label:c.label,value:c.value,sub:c.sub,tone:tones[c.tone]||'accent',pc:c.progress,foot:`${c.progressText} · ${c.progress}%`})).join('')}</div>`;",
     "const body=`<div class=\"v728-tiles v728-3 v743-kpis\">${cards.map(c=>kpiTile({label:c.label,value:c.value,sub:c.sub,tone:tones[c.tone]||'accent',pc:c.progress,foot:`${c.progressText} · ${c.progress}%`,icon:c.icon})).join('')}</div>`;")

# 2. The deck keeps "Renewed until Mar 2027" as one label (the app's two-size caption trick is for the dashboard tiles only)
swap("el.closest('th,h1,h2,h3,h4,svg,.v723-cap')", "el.closest('th,h1,h2,h3,h4,svg,.v723-cap,.v728-canvas')")

# 2b. Recognition table: the line under each area name ("Out of reach: ...") is a smaller italic description
swap("const table=(cols,head,rows,cls='')=>", "const nameD=(a,b)=>`<div class=\"v728-strong\">${E(a)}</div>${b?`<div class=\"v728-dim v743-desc\">${E(b)}</div>`:''}`;\nconst table=(cols,head,rows,cls='')=>")
swap("[name(row.entity.replace(/^Area /,''),", "[nameD(row.entity.replace(/^Area /,''),")

# 2c. The Area Director visits (R1, R2) were explained earlier in the deck, so the requirements row no longer repeats them
swap("  if(!row.isDivision)reqs.push(['Visits R1',d.round1Count,t.visitTarget],['Visits R2',d.round2Count,t.visitTarget]);\n", "")

# 2d. Pipeline slide headline fits one line ("3 possible new clubs and 1 planned takeover"; the stage is on each card)
swap("${moves.length?`, ${plural(moves.length,'planned takeover')}`:''}; ${near} in demo or planning`", "${moves.length?` and ${plural(moves.length,'planned takeover')}`:''}`")

# 2e. Officer training headline: the count is the headline, the split goes in the subtitle
swap("earned TLI credit; ${g.almost.length} almost there, ${g.far.length} still far`,body);", "earned TLI credit`,body,`${g.almost.length} almost there, ${g.far.length} still far`);")

# 2g. Training slide: the online (District 87) session is not shown in the session rounds
swap("function tliRounds(sessions){\n const now=today();", "function tliRounds(sessions){\n sessions=sessions.filter(t=>!(t.mode==='Online'&&!t.city));\n const now=today();")

# 2h. Division deck: the Officer training slide moves to position 8
swap("out.push(tliSlide(''),keyDatesSlide(),", "out.splice(7,0,tliSlide(''));\n out.push(keyDatesSlide(),")

# 2f. Pipeline starting data (new installs) carries the 22 Dec update; existing data is updated by v743/pipeline.js
html = html.replace("stage:'Planning', city:'Sidoarjo', island:'East Java', mode:'TBD', members:0, date:'', lead:'Dyah Noormila Putri', notes:'No meetings started yet. Expected format is in-person or hybrid.'",
                    "stage:'Meeting planned', city:'Sidoarjo', island:'East Java', mode:'TBD', members:0, date:'2027-01-08', lead:'Dyah Noormila Putri', notes:'First meeting on 8 Jan 2027; promotion under way.'")
html = html.replace("stage:'Demo meeting', city:'Pare, Kediri', island:'East Java', mode:'In-person', members:0, date:'', lead:'Dwi Indah Wahyuni (Mam Indah)', notes:'Two demo meetings completed so far.'",
                    "stage:'Building membership', city:'Pare, Kediri', island:'East Java', mode:'In-person', members:11, date:'', lead:'Dwi Indah Wahyuni (Mam Indah)', notes:'11 interested; plans to become a club in January.'")

# 3. Area table: one pill per club (only this table; the renewal table counts members, so it keeps its bar)
i = html.index("table('2.2fr 1.6fr 1.6fr 1.6fr 1.6fr',['Area','Visits")
j = html.index("'v728-tall')", i)
seg = html[i:j]
assert seg.count('ratio(') == 4
html = html[:i] + seg.replace('ratio(', 'pills(') + html[j:]

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = html[:close] + '<style id="v743-kpi-style">\n' + (here / 'v743' / 'kpi.css').read_text() + '</style>\n<script id="v743-pipeline-script">\n' + (here / 'v743' / 'pipeline.js').read_text() + '</script>\n' + html[close:]

for name in ('Hello Division G! v742', 'v742-community', 'v742-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v742', 'v743'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
