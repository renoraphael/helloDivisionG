"""Build HelloDivisionG_v676.html from v675: Recognition Progress cards redrawn around the requirements
(deployment/app-patches/v676). The v675 calculations are unchanged."""
import sys, hashlib, pathlib
src, out, want = sys.argv[1], sys.argv[2], sys.argv[3]
here = pathlib.Path(__file__).parent / 'v676'
s = open(src, encoding='utf-8').read()
assert hashlib.sha256(s.encode()).hexdigest() == want, 'unexpected v675 file'
js = (here / 'recognition-cards.js').read_text(); css = (here / 'recognition-cards.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
assert s.count('<title>Hello Division G! v675</title>') == 1
s = s.replace('<title>Hello Division G! v675</title>', '<title>Hello Division G! v676</title>')
before, close, after = s.rpartition('</body>')
assert close
s = before + f'<style id="v676-recognition-cards-style">\n{css}</style>\n<script id="v676-recognition-cards">\n{js}</script>\n' + close + after
open(out, 'w', encoding='utf-8').write(s)
print('v676 written', hashlib.sha256(s.encode()).hexdigest())
