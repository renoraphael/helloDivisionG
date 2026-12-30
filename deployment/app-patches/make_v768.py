"""Add the Club posters tool to a desktop or community build."""
import re
import sys
from pathlib import Path

source, output = map(Path, sys.argv[1:])
assets = Path(__file__).with_name('v768')
html = source.read_text(encoding='utf-8')


def swap(old, new):
    global html
    assert html.count(old) == 1, old[:90]
    html = html.replace(old, new)


title, = re.findall(r'<title>Hello Division G! v76[67]</title>', html)
swap(title, '<title>Hello Division G! v768</title>')
if '__HDG_APP_RELEASE__=' in html:
    for suffix in ('.html', ''):
        name, = re.findall(r"""['"]v76[67]-community""" + re.escape(suffix) + """['"]""", html)
        swap(name, name[0] + 'v768-community' + suffix + name[-1])

ig, = re.findall(r'<a id="leaderIgScheduleNav".*?</a>', html)
swap(ig, ig + """
      <a id="clubPostersNav" class="nav-link hs-item" href="#club-posters" data-tab="club-posters" data-nav-label="Club posters"><svg class="hs-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 9h5M4 18l5-5 4 4 3-3 4 4"/></svg><span>Club posters</span></a>""")
anchor = '<section id="ig-schedule" class="tab ds-screen" hidden>'
swap(anchor, '<section id="club-posters" class="tab ds-screen" hidden></section>\n' + anchor)
# Return only once the existing meeting and timer checks have succeeded.
swap("if(record&&selectCommunityAgendaMeeting(record.id))showCommunityPanel('agenda');",
     """if(record&&selectCommunityAgendaMeeting(record.id)){
        if(location.hash==='#club-posters'){
          history.replaceState(null,'','#community');
          window._activateDashboardFromHash();
        }
        showCommunityPanel('agenda');
      }""")
css = (assets / 'posters.css').read_text(encoding='utf-8')
js = (assets / 'posters.js').read_text(encoding='utf-8')
closing, = re.findall(r'</body>\s*</html>\s*\Z', html)
swap(closing, f'<style id="posters768">{css}</style>\n<script>{js}</script>\n{closing}')
output.write_text(html, encoding='utf-8')
