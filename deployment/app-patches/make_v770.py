"""v770: Community section tabs as the standard pill switch. Run on the v769 desktop or community HTML."""
import re
import sys
from pathlib import Path

source, output = map(Path, sys.argv[1:])
html = source.read_text(encoding='utf-8')


def swap(old, new):
    global html
    assert html.count(old) == 1, old[:90]
    html = html.replace(old, new)


title, = re.findall(r'<title>Hello Division G! v769</title>', html)
swap(title, '<title>Hello Division G! v770</title>')
if '__HDG_APP_RELEASE__=' in html:
    for suffix in ('.html', ''):
        name, = re.findall(r"""['"]v769-community""" + re.escape(suffix) + """['"]""", html)
        swap(name, name[0] + 'v770-community' + suffix + name[-1])
css = Path(__file__).with_name('v770').joinpath('community-tabs.css').read_text(encoding='utf-8')
closing, = re.findall(r'</body>\s*</html>\s*\Z', html)
swap(closing, f'<style id="tabs770">{css}</style>\n{closing}')
output.write_text(html, encoding='utf-8')
print('v770 written', output)
