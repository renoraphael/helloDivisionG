"""Build v732 from a verified v731 file: the Presentation tab offers two Division G decks, the situation report (unchanged) and a District Officer Training deck."""
import re
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

parser = ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
if sha256(data).hexdigest() not in {
    'be46ee30a42b45c5923b29af372ef4cf46ea827ffe2905530b7a16abca43230a',  # offline
    'c00865b4c14aed66c925dd03c83898490c20e5872925ca4725820d97e1f5bec8',  # community
    '53e33d140610a0e990be6ae06d1a07d87d7663ed4df6f6b25ffbc19f5ede2e92',  # member
}:
    parser.error('Expected a verified v731 build')
html = data.decode()
here = Path(__file__).resolve().parent / 'v732'

def swap(old, new):
    global html
    assert html.count(old) == 1, (old[:80], html.count(old))
    html = html.replace(old, new)

# 1. The Presentation tab: a choice of two decks (Area Directors keep their single deck).
swap('''        <button class="btn primary" onclick="openPresentation()" type="button">Start Presentation</button>
        <button class="btn ghost" onclick="hdgOpenPromo()" type="button">App promo slide</button>
        <button class="btn ghost" onclick="exportCanvaPptx()" type="button">Download editable PPTX for Canva</button>
''', '''        <div id="presSingle">
          <button class="btn primary" onclick="hdgStartDeck('situation')" type="button">Start Presentation</button>
          <button class="btn ghost" onclick="hdgOpenPromo()" type="button">App promo slide</button>
          <button class="btn ghost" onclick="exportCanvaPptx('situation')" type="button">Download editable PPTX for Canva</button>
        </div>
        <div id="presChoice" class="pres-choice" hidden>
          <div class="pres-deck"><h3>Situation report</h3><p>The Division G update: at a glance, Area readiness, visits and Success Plans, renewals, clubs needing attention, recognition, new clubs, officer training and key dates.</p><div class="pres-actions"><button class="btn primary" onclick="hdgStartDeck('situation')" type="button">Start situation report</button><button class="btn ghost" onclick="exportCanvaPptx('situation')" type="button">Download PPTX</button></div></div>
          <div class="pres-deck"><h3>District Officer Training</h3><p>Division G introduced to District 87 officers: the map and how much of it is ours, who we are, our clubs and islands, challenges and opportunities, our leaders, a short situation report and the Hello Division G! app.</p><div class="pres-actions"><button class="btn primary" onclick="hdgStartDeck('training')" type="button">Start District Officer Training</button><button class="btn ghost" onclick="exportCanvaPptx('training')" type="button">Download PPTX</button></div></div>
          <div class="pres-actions"><button class="btn ghost" onclick="hdgOpenPromo()" type="button">App promo slide</button></div>
        </div>
''')
swap('''      : 'Full-screen Division G situation report based on the live dashboard.';
  }
''', '''      : 'Choose a deck. Both are full-screen and drawn from the live dashboard.';
  }
  if($('presSingle'))$('presSingle').hidden=u.role!=='area-director';
  if($('presChoice'))$('presChoice').hidden=u.role==='area-director';
''')

# 2. The deck code (inside the v728 closure, so it can use its slide builders).
from urllib.parse import quote
mark = quote((here / 'division-g-logo-white.svg').read_text().strip(), safe="/:=,;'()!*~-_.")
swap('/* ---------- screen ---------- */', (here / 'deckb.js').read_text().replace('__WORDMARK_WHITE__', mark) + '/* ---------- screen ---------- */')
# the wordmark replaces the square logo on every deck cover, and sits small in each page's footer
swap('${logo?`<img class="v728-logo" src="${logo}" alt="Division G">`:\'\'}', '<img class="v732-wordmark" data-svg="1" alt="Division G · District 87" src="${WORDMARK}">')
swap("${d.kind==='page'?`<span>Dashboard updated", "${d.kind==='page'?`<img class=\"v732-corner\" data-svg=\"1\" alt=\"Division G · District 87\" src=\"${WORDMARK}\"><span>Dashboard updated")
swap("deck=u.role==='area-director'?areaDeck(u):divisionDeck(u)", "deck=u.role==='area-director'?areaDeck(u):window.__hdgDeck==='training'?trainingDeck(u):divisionDeck(u)")
swap("window.exportCanvaPptx=async function(){", "window.exportCanvaPptx=async function(kind){\n const deckKind=kind||window.__hdgDeck||'situation',prevDeck=window.__hdgDeck,training=deckKind==='training'&&activeDashboardUser().role!=='area-director';")
swap("pptx.title=isArea?`Area ${u.area} Situation Report`:'Division G Situation Report'", "pptx.title=isArea?`Area ${u.area} Situation Report`:training?'Division G · District Officer Training':'Division G Situation Report'")
swap("buildSlides();overlay.classList.add('active','v728-exporting');fit();", "window.__hdgDeck=training?'training':'situation';buildSlides();overlay.classList.add('active','v728-exporting');fit();")
swap("all.forEach(slideEl=>{all.forEach(x=>x.classList.toggle('active',x===slideEl));const s=pptx.addSlide();s.background={color:bg.color};draw(pptx,s,slideEl.querySelector('.v728-canvas'));});",
     "for(const slideEl of all){all.forEach(x=>x.classList.toggle('active',x===slideEl));await rasterMaps(slideEl);const s=pptx.addSlide();s.background={color:bg.color};draw(pptx,s,slideEl.querySelector('.v728-canvas'));}")
swap("  overlay.classList.remove('v728-exporting');\n", "  overlay.classList.remove('v728-exporting');\n  window.__hdgDeck=prevDeck;\n")
swap("await pptx.writeFile({fileName:isArea?`Hello-Division-G-Area-${u.area}-${date}.pptx`:`Hello-Division-G-Council-Update-${date}.pptx`});",
     "await pptx.writeFile({fileName:isArea?`Hello-Division-G-Area-${u.area}-${date}.pptx`:training?`Hello-Division-G-District-Officer-Training-${date}.pptx`:`Hello-Division-G-Council-Update-${date}.pptx`});")

# 3. The PowerPoint export skips anything whose computed visibility is hidden, and the export hid the overlay with
#    visibility:hidden, so panels, bars and pictures were dropped and only text came through. Hide it with opacity instead.
swap('#presentation.v728-exporting {visibility: hidden;}', '#presentation.v728-exporting {opacity: 0; pointer-events: none;}')

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = html[:close] + '<style id="v732-deck">\n' + (here / 'deckb.css').read_text() + '</style>\n' + html[close:]

for name in ('Hello Division G! v731', 'v731-community', 'v731-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v731', 'v732'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
