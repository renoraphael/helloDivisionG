"""v776: the three old pop-ups in the v769 sheet frame.

Usage: make_v776.py <v773-or-later.html> <out.html>
Guided import, Erase all data and the original TI email viewer get new markup and styles.
Every engine function and element ID stays; v776/popups.js only paints on top of them.
Touches only these three pop-ups, so it also applies on top of v774 and v775.
"""
import re
import sys
from pathlib import Path

source, output = map(Path, sys.argv[1:])
html = source.read_text(encoding='utf-8')
here = Path(__file__).parent / 'v776'


def swap(old, new, count=1):
    global html
    assert html.count(old) == count, f'{html.count(old)}x {old[:90]}'
    html = html.replace(old, new)


def block(start, end_after, end, new):
    """Replace from `start` to the first `end` that follows `end_after`."""
    global html
    assert html.count(start) == 1, f'{html.count(start)}x {start[:60]}'
    i = html.index(start)
    j = html.index(end, html.index(end_after, i)) + len(end)
    html = html[:i] + new.strip() + html[j:]


title, = re.findall(r'<title>Hello Division G! (v\d+)</title>', html)
swap(f'<title>Hello Division G! {title}</title>', '<title>Hello Division G! v776</title>')
if '__HDG_APP_RELEASE__=' in html:
    for suffix in ('.html', ''):
        name, = re.findall(r"""['"]""" + title + '-community' + re.escape(suffix) + """['"]""", html)
        swap(name, name[0] + 'v776-community' + suffix + name[-1])

block('<div id="onboardingOverlay" class="onboarding-overlay" aria-hidden="true">',
      'onclick="onboardingNext()">Continue</button>', '\n</div>',
      (here / 'onboarding.html').read_text(encoding='utf-8'))
block('<div id="resetConfirmOverlay" class="reset-confirm-overlay" aria-hidden="true">',
      'onclick="confirmResetAllData()" disabled>Erase all data</button>', '\n</div>',
      (here / 'erase.html').read_text(encoding='utf-8'))
block('<div class="report-source-modal" id="reportSourceModal" aria-hidden="true">',
      '<pre id="reportSourceText"></pre>', '\n</div>',
      (here / 'email.html').read_text(encoding='utf-8'))

css = (here / 'popups.css').read_text(encoding='utf-8')
js = (here / 'popups.js').read_text(encoding='utf-8')
assert '</script' not in js.lower() and '</style' not in css.lower()
closing, = re.findall(r'</body>\s*</html>\s*\Z', html)
swap(closing, f'<style id="v776">\n{css}</style>\n<script id="v776-js">\n{js}</script>\n{closing}')
output.write_text(html, encoding='utf-8')
print('v776 written', output)
