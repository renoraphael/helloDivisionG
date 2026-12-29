"""Build v749 from a verified v748 offline or community file.
 - Presentation page: a launcher with one card per deck (Situation report, District Officer Training, App promo; Area Directors see their Area deck only), each with a live
   cover thumbnail, a one-line description, slide count and time, the data date, and Present / PPTX (the promo has Show only).
 - The toolbar deck menu shows the same three decks from the same source, with thumbnails; App promo is added.
 - The top-bar Tasks pop-up is wider with larger text, shows every open task soonest first and scrolls.
Text sizes follow project/DESIGN_LANGUAGE.md. Deck contents and PowerPoint exports are unchanged. Offline and community only; members stay on v746.
Usage: python3 make_v749.py <verified v748 offline or community file> <private output path>"""
import argparse, re
from hashlib import sha256
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('03e08d006bbb', '30b9c000de02')  # offline, community
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v748 offline or community build')
html = data.decode()


def swap(old, new):
    global html
    assert html.count(old) == 1, (html.count(old), old[:70])
    html = html.replace(old, new)


start = html.index('<section id="presentation-tab"')
end = html.index('</section>', start) + len('</section>')
old_page = html[start:end]
assert old_page.count('id="presChoice"') == 1 and old_page.count('<section') == 1
swap(old_page, '<section id="presentation-tab" class="tab" hidden>\n'
     '      <h2 id="presentationModeTitle" hidden></h2>\n'
     '      <p id="presentationModeDescription" hidden></p>\n'
     '      <div id="v749Launcher" class="v749-grid"></div>\n'
     '    </section>')

# the v734 deck menu: rows from the shared deck list, wider, and scrolling inside it must not close it
swap("menu.addEventListener('click',e=>{const b=e.target.closest('[data-deck]');if(!b)return;close(false);hdgStartDeck(b.dataset.deck);});",
     "menu.addEventListener('click',e=>{const b=e.target.closest('[data-deck]');if(!b)return;close(false);window.hdgRunDeck?hdgRunDeck(b.dataset.deck):hdgStartDeck(b.dataset.deck);});")
swap("const r=btn.getBoundingClientRect(),w=Math.min(270,innerWidth-16),",
     "const r=btn.getBoundingClientRect(),w=Math.min(380,innerWidth-16),")
swap("['top',(r.bottom+8)+'px'],['right','auto']]",
     "['top',(r.bottom+8)+'px'],['right','auto'],['max-height',(innerHeight-r.bottom-16)+'px']]")
swap("  menu.hidden=false;place();btn.setAttribute('aria-expanded','true');",
     "  if(window.hdgDeckMenuHTML)menu.innerHTML=window.hdgDeckMenuHTML();\n"
     "  menu.hidden=false;place();btn.setAttribute('aria-expanded','true');\n"
     "  if(window.hdgDeckThumbs)window.hdgDeckThumbs(menu);")
swap("window.addEventListener('scroll',()=>{if(menu&&!menu.hidden)close(false);},true);",
     "window.addEventListener('scroll',e=>{if(menu&&!menu.hidden&&!menu.contains(e.target))close(false);},true);")

close = html.rfind('</body>')
assert close > 0
part = lambda name: (here / 'v749' / name).read_text()
html = (html[:close] + '<style id="v749-style">\n' + part('launcher.css') + part('tasks.css') + '</style>\n'
        + part('launcher.js') + part('tasks.js') + html[close:])
for name in ('Hello Division G! v748', 'v748-community'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v748', 'v749'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
