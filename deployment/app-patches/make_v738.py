"""Build v738 from a verified v737 file: a smaller cover wordmark, a Division G logo at the top right of every slide (and in the PowerPoint export),
a portrait team slide, a stage that always fits the window (letterbox), and the toolbar Export menu moved into Database & Imports."""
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
KNOWN = ('d196011af28d', 'c7b6137bf819', '0115509cdde1')  # offline, community, member (v737, with the starting photos)
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v737 build')
html = data.decode()

def swap(old, new):
    global html
    assert html.count(old) == 1, (html.count(old), old[:100])
    html = html.replace(old, new)

# 1. Every slide except the cover and the thank-you page gets the logo at the top right; the footer logo goes (the corner logo replaces it)
swap('<div class="v728-canvas">${d.html}<div class="v728-footer">${d.kind===\'page\'||d.footer?`<img class="v732-corner" data-svg="1" alt="Division G · District 87" src="${WORDMARK}"><span>',
     '<div class="v728-canvas">${d.html}${d.kind===\'title\'||d.kind===\'thanks\'?\'\':`<img class="v738-logo" data-svg="1" alt="Division G · District 87" src="${WORDMARK}">`}<div class="v728-footer">${d.kind===\'page\'||d.footer?`<span>')
# the PowerPoint picture of the logo is drawn sharper (it is small on the slide)
swap('const r=img.getBoundingClientRect(),k=2,cv=document.createElement(\'canvas\')',
     'const r=img.getBoundingClientRect(),k=Math.max(2,Math.min(6,Math.ceil(640/Math.max(1,r.width)))),cv=document.createElement(\'canvas\')')

# 2. The stage always fits the window, both ways (letterbox, never crop): measured from the presentation itself and re-fitted on every size change
swap("function fit(){const p=el('presentation');if(p)p.style.setProperty('--v728k',String(Math.min(window.innerWidth/1280,window.innerHeight/720)));}\nwindow.addEventListener('resize',fit);",
     "function fit(){const p=el('presentation');if(!p)return;const vv=window.visualViewport,w=p.clientWidth||(vv&&vv.width)||window.innerWidth,h=p.clientHeight||(vv&&vv.height)||window.innerHeight;p.style.setProperty('--v728k',String(Math.min(Math.max(1,w)/1280,Math.max(1,h)/720)));}\n"
     "window.addEventListener('resize',fit);window.addEventListener('orientationchange',()=>setTimeout(fit,200));document.addEventListener('fullscreenchange',()=>setTimeout(fit,100));\n"
     "if(window.visualViewport)window.visualViewport.addEventListener('resize',fit);\n"
     "{const p0=el('presentation');if(p0&&window.ResizeObserver)new ResizeObserver(fit).observe(p0);}")

# 3. Slide 7: portrait cards (Director large, appointees and Area Directors in one row each)
a = html.index(" const card=(role,nm,cls='')=>{const ph=window.hdgLeaderPhoto?")
b = html.index("\n /* 8. Situation report, short */")
assert html.count(" const card=(role,nm,cls='')=>{const ph=window.hdgLeaderPhoto?") == 1 and a < b and b - a < 3500
html = html[:a] + r""" const tone={d:'#f2b94b',a:'var(--v728-accent)',g:'#4fcc97'};
 const pc=(rl,nm,tn,d,cls='')=>{const ph=window.hdgLeaderPhoto?hdgLeaderPhoto(nm):null;return `<div class="v738-p ${cls}" style="--tone:${tn};--d:${d}px"><div class="v732-avatar${ph?' has-photo':''}">${ph?`<img class="v737-ph ${ph.alpha?'alpha':'solid'}" alt="" src="${ph.dataUrl}">`:E(String(nm||'?').trim().charAt(0).toUpperCase()||'?')}</div><div class="v728-label">${E(rl)}</div><div class="v728-strong v732-nm">${E(nm||'Not assigned')}</div></div>`;};
 const nA=divTeam.length,dA=nA<=5?118:nA===6?104:nA===7?92:82;
 const team=slide('Leadership team','The Division G team',
  `<div class="v738-team"><div class="v738-tier v738-t1">${pc(role,director,tone.d,156,'lg')}</div>
  ${nA?`<div class="v738-div v728-label">Appointed by the Division Director</div><div class="v738-tier v738-t2" style="--n:${nA}">${divTeam.map(x=>pc(x.role,x.name,tone.a,dA)).join('')}</div>`:''}
  <div class="v738-div v728-label">Area Directors</div><div class="v738-tier v738-t3" style="--n:${Math.max(1,areas.length)}">${areas.map(a=>pc(`Area ${a.code} Director`,a.director||'Area Director',tone.g,118)).join('')}</div></div>`);
 out.push({...team,html:team.html.replace('<div class="v728-body">','<div class="v728-body v738-bodytop">')});
""" + html[b:]
# PowerPoint: the portrait goes in as a round picture
swap("s.addImage({data:node.src,x:b.x+(b.w-w)/2,y:b.y+(b.h-h)/2,w,h});", "s.addImage({data:node.src,x:b.x+(b.w-w)/2,y:b.y+(b.h-h)/2,w,h,rounding:true});")

# 4. The toolbar Export menu is gone; its items live in Database & Imports
start = html.index('<details class="toolbar-dropdown export-dropdown">')
end = html.index('</details>', start) + len('</details>')
block = html[start:end]
assert html.count('<details class="toolbar-dropdown export-dropdown">') == 1 and 'export-menu' in block and block.count('<details') == 1 and len(block) < 4000
for h in ('exportCanvaPptx()', 'exportCommunityCalendarPptx()', 'exportPortableData()', 'downloadDivisionDataWorkbook(false)', "hdgStartDeck('situation')", "hdgStartDeck('training')", 'hdgOpenPromo()', 'openPresentation()'):
    assert h in block, h
html = html[:start] + html[end:]
swap("const BAR_ORDER=[['#hdgFindBtn'],['.export-dropdown','.toolbar-present']", "const BAR_ORDER=[['#hdgFindBtn'],['.toolbar-present']")
swap("[s1,s2,s3,s4,s5,s6,ab7].forEach(n=>root.appendChild(n));", r"""/* v738: export and presentations (moved here from the toolbar Export menu; same handlers and descriptions) */
 const sx=section('v738Export','save','blue','Export & presentations','Slides, PowerPoint files and backups');
 {const isAD=typeof activeDashboardUser==='function'&&activeDashboardUser().role==='area-director';
  const ex=(ic,tn,title,desc,call,cls,tag)=>`<button type="button" class="v738-ex${cls?' '+cls:''}"${cls==='pres-ad'?(isAD?'':' hidden'):cls==='pres-lead'?(isAD?' hidden':''):''} onclick="${call}">${chip(ic,tn)}<span class="v738-ex-t"><strong>${title}${tag||''}</strong><small>${desc}</small></span></button>`;
  const card=document.createElement('div');card.className='v699-card v738-ex-card';
  card.innerHTML=`<div class="v738-ex-grp"><h4>Presentations</h4><div class="v738-ex-grid">`
   +ex('chart','blue','Presentation preview','Open the council presentation',"openPresentation()",'pres-ad')
   +ex('chart','blue','Presentation: Situation report','Renewals, clubs and what needs attention',"hdgStartDeck('situation')",'pres-lead')
   +ex('people','green','Presentation: District Officer Training','Map, clubs, team and key dates',"hdgStartDeck('training')",'pres-lead')
   +ex('tag','gold','App promo slide','Show Hello Division G on desktop and iPhone',"hdgOpenPromo()",'')
   +`</div></div><div class="v738-ex-grp"><h4>Editable PPTX</h4><div class="v738-ex-grid">`
   +ex('upload','violet','Canva / Editable PPTX','Export slides for Canva or PowerPoint',"exportCanvaPptx()",'')
   +ex('clock','cyan','Calendar · Editable PPTX','Current month, filters and display timezone for Canva',"exportCommunityCalendarPptx()",'')
   +`</div></div><div class="v738-ex-grp"><h4>Data</h4><div class="v738-ex-grid">`
   +ex('save','green','Full JSON Backup','Verified full database, Agenda/media and settings backup',"exportPortableData()",'',' <span class="product-tag product-tag-complete">COMPLETE</span>')
   +ex('table','cyan','Division Data Pack','Editable Excel workbook for operational data round-trip',"downloadDivisionDataWorkbook(false)",'',' <span class="product-tag product-tag-editable">EDITABLE</span>')
   +`</div></div>`;
  sx.appendChild(card);}
 [s1,s2,sx,s3,s4,s5,s6,ab7].forEach(n=>root.appendChild(n));""")
# the search palette (Cmd/Ctrl+K) finds the new section
swap("}).filter(Boolean).concat(installItems());\n}",
     "}).filter(Boolean).concat(installItems(),exportItems());\n}\n"
     "function exportItems(){\n const a=document.querySelector('.nav .nav-link[data-tab=\"data-hub\"]');\n if(!a||!a.getClientRects().length)return [];\n"
     " return [{type:'Section',title:'Export & presentations',sub:'Presentations, PowerPoint, backup · Database & Imports',go:()=>{a.click();setTimeout(()=>{const s=document.getElementById('v738Export');if(s)s.scrollIntoView({behavior:'smooth',block:'start'});},120);}}];\n}")

# 5. Situation report (and the Area Director's update): no introduction of the Hello Division G app (no promo slide, no "provided by" lines)
swap("'Provided by Hello Division G!'),glance('')];", "''),glance('')];")
swap("tliSlide(''),keyDatesSlide(),promo(),cover('thanks','Toastmasters · District 87 · Region 9','Thank you',`${director} · ${u.label||'Division G Director'}`,'Situation report provided by Hello Division G!'));",
     "tliSlide(''),keyDatesSlide(),cover('thanks','Toastmasters · District 87 · Region 9','Thank you',`${director} · ${u.label||'Division G Director'}`,''));")
swap("`${director} · Area Director · 2026–2027`,'Provided by Hello Division G!'),glance(code)];", "`${director} · Area Director · 2026–2027`,''),glance(code)];")
swap("distinguishedSlide(code),tliSlide(code),promo(),cover('thanks',`Area ${code} · Division G · District 87`,'Thank you',`${director} · Area Director`,'Area update provided by Hello Division G!'));",
     "distinguishedSlide(code),tliSlide(code),cover('thanks',`Area ${code} · Division G · District 87`,'Thank you',`${director} · Area Director`,''));")
# the app promo slide lives in the training deck now, so "App promo slide" opens that deck
swap("window.hdgOpenPromo=function(){\n openPresentation();", "window.hdgOpenPromo=function(){\n window.__hdgDeck='training';openPresentation();")

# 6. A Presentation page in the sidebar (and so in the phone More menu), also reachable as #presentation
PRES_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/><path d="m10 8 5 3-5 3z"/></svg>'
swap('<a class="nav-link nav-primary" href="#community" data-tab="community">Community</a>',
     '<a class="nav-link nav-primary" href="#community" data-tab="community">Community</a>\n        <a class="nav-link nav-primary nav-present" href="#presentation-tab" data-tab="presentation-tab" data-nav-label="Presentation">' + PRES_ICON + '<span>Presentation</span></a>')
swap("    if(id==='growth'){id='clubs';history.replaceState(null,'','#clubs');}\n",
     "    if(id==='growth'){id='clubs';history.replaceState(null,'','#clubs');}\n    if(id==='presentation'){id='presentation-tab';history.replaceState(null,'','#presentation-tab');}\n")
swap("  generic:'<path d=\"M5 12h14M12 5l7 7-7 7\"/>'", "  present:'<rect x=\"3\" y=\"4\" width=\"18\" height=\"13\" rx=\"2\"/><path d=\"M8 21h8M12 17v4\"/><path d=\"m10 8 5 3-5 3z\"/>',\n  generic:'<path d=\"M5 12h14M12 5l7 7-7 7\"/>'")
swap("'data-hub':'data',", "'data-hub':'data','presentation-tab':'present',")
# Database & Imports: a link to the page, first in the Presentations group
swap("""+ex('chart','blue','Presentation preview',""", """+ex('chart','blue','Presentation page','Choose a deck, the app promo slide and the PowerPoint download',"location.hash='presentation-tab'",'pres-lead')
   +ex('chart','blue','Presentation preview',""")

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = html[:close] + '<style id="v738-deck-style">\n' + (here / 'v738' / 'deck.css').read_text() + '</style>\n' + html[close:]

for name in ('Hello Division G! v737', 'v737-community', 'v737-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v737', 'v738'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
