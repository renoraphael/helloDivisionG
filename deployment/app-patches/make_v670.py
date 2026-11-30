"""Build HelloDivisionG_v670.html from v669: WhatsApp parser fixes (deployment/app-patches/v670/parser-fixes.js),
added as the last layer and checked with deployment/tests/whatsapp_parser.py."""
import sys, hashlib, pathlib
src, out, want = sys.argv[1], sys.argv[2], sys.argv[3]
here = pathlib.Path(__file__).parent / 'v670'
s = open(src, encoding='utf-8').read()
assert hashlib.sha256(s.encode()).hexdigest() == want, 'unexpected v669 file'
js = (here / 'parser-fixes.js').read_text()
assert '</script' not in js.lower()
assert s.count('<title>Hello Division G! v669</title>') == 1
s = s.replace('<title>Hello Division G! v669</title>', '<title>Hello Division G! v670</title>')
before, close, after = s.rpartition('</body>')
assert close
s = before + f'<script id="v670-whatsapp-parser-fixes">\n{js}</script>\n' + close + after
open(out, 'w', encoding='utf-8').write(s)
print('v670 written', hashlib.sha256(s.encode()).hexdigest())
