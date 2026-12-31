"""Build the Presentations workspace from a private v776 or v778 HTML file."""
import re
import sys
from pathlib import Path

source, output = map(Path, sys.argv[1:])
assets = Path(__file__).with_name('v777')
html = source.read_text(encoding='utf-8')


def swap(old, new):
    global html
    assert old and html.count(old) == 1, old[:90]
    html = html.replace(old, new)


def replace_block(start, stop, new=''):
    at = html.index(start)
    swap(html[at:html.index(stop, at)], new)


title, = re.findall(r'<title>Hello Division G! v77[68]</title>', html)
version = re.search(r'v77[68]', title).group()
swap(title, title.replace(version, 'v777'))
if '__HDG_APP_RELEASE__=' in html:
    for suffix in ('.html', ''):
        name, = re.findall(r"""['"]""" + version + '-community' + re.escape(suffix) + """['"]""", html)
        swap(name, name.replace(version, 'v777'))

# Retire the duplicate pre-v728 dispatchers. Keep all slide artwork, the
# six-page Area file builder, and the unrelated calendar and meeting tools.
replace_block('function buildSlides() {', 'async function exportCommunityCalendarPptx(')
replace_block('async function exportCanvaPptx() {', "$('clubForm').addEventListener('submit'")
replace_block('(function(){\n  var orig=buildSlides;', '/* PowerPoint version of the same slide */')
swap('let slideIndex = 0;', '')
replace_block('/* v732: District Officer Training deck and the deck chooser */',
              '.v732-center{', '/* District Officer Training slide styles */\n')

replace_block('  if($(\'presentationModeTitle\')){', '\n}\nfunction roleClubs()',
              '  window.hdgDeckRefresh?.();')
replace_block('.pres-controls {', 'footer.note {')
swap('.actions,.no-print,.pres-controls {', '.actions,.no-print,.deckControls {')
replace_block('.presentation-counter{', '.pres-growth-grid{')
swap('body.role-area-director #presentation-tab [onclick*="hdgOpenPromo"]{display:none!important}', '')
replace_block('<section id="presentation-tab"', '<section id="settings"',
              '<section id="presentation-tab" class="tab ds-screen" aria-label="Presentations" hidden></section>\n    ')
replace_block('<div id="presentation" class="presentation"', '<script>\nconst KEY =',
              (assets / 'player.html').read_text(encoding='utf-8'))
replace_block('<style id="v749-style">', '<script id="v749-tasks">',
              '<style id="workspace777">'+(assets / 'workspace.css').read_text(encoding='utf-8')+'</style>\n')
replace_block('<script id="v729-dcp-deck">', '<script id="v729-district-tli">')

# The slide wrapper, logo, footer and page numbering travel with the source build.
wrapper, = re.findall(r" el\('slides'\).innerHTML=(deck\.map\(.*?\)\.join\(''\));", html)
replace_block('window.hdgStartDeck=function(kind)', '/* ---------- PowerPoint: copy what is drawn')
# A canvas may return the empty data URL even with valid pixels (WebKit).
# Borrow the existing lossless encoder only when native PNG serialization fails.
swap("img.src=cv.toDataURL('image/png');img.removeAttribute('data-svg');await img.decode();",
     """let image=cv.toDataURL('image/png');
   if(!image.startsWith('data:image/png;base64,')){
    image=await new Promise((resolve,reject)=>{
     const reader=new FileReader();
     reader.onload=()=>resolve(reader.result);
     reader.onerror=()=>reject(reader.error);
     reader.readAsDataURL(igBackupPng762(cv));
    });
   }
   img.src=image;img.removeAttribute('data-svg');await img.decode();""")
engine = (assets / 'engine.js').read_text(encoding='utf-8')
assert engine.count('/* ORIGINAL_SLIDE_WRAPPER */') == 1
engine = engine.replace('/* ORIGINAL_SLIDE_WRAPPER */', wrapper)
replace_block('window.exportCanvaPptx=async function(kind)', '\n})();\n</script>\n<script id="v728-makassar-takeover">', engine)
output.write_text(html, encoding='utf-8')
