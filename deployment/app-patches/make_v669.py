"""Build HelloDivisionG_v669.html from v666: the Community post's Reference date becomes a format-aware
month / week / start-day control, and Post setup is regrouped into Format, Dates, Clubs and Design (deployment/app-patches/v669)."""
import sys, hashlib, pathlib
src, out, want = sys.argv[1], sys.argv[2], sys.argv[3]
here = pathlib.Path(__file__).parent / 'v669'
s = open(src, encoding='utf-8').read()
assert hashlib.sha256(s.encode()).hexdigest() == want, 'unexpected v666 file'
css = (here / 'date-stepper.css').read_text() + (here / 'layout.css').read_text()
js = (here / 'date-stepper.js').read_text() + (here / 'layout.js').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
assert s.count('<title>Hello Division G! v666</title>') == 1 and s.count('id="igScheduleDate"') == 1
s = s.replace('<title>Hello Division G! v666</title>', '<title>Hello Division G! v669</title>')
before, close, after = s.rpartition('</body>')
assert close
s = before + f'<style id="v669-date-stepper-style">\n{css}</style>\n<script id="v669-date-stepper">\n{js}</script>\n' + close + after
open(out, 'w', encoding='utf-8').write(s)
print('v669 written', hashlib.sha256(s.encode()).hexdigest())
