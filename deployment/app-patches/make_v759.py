"""Build v759 from the released v757 offline file or the v757 community file before speed_build.py.

v759 is v758 (AD visit reports screen) plus the polish that came after v758 was released: Area colours
as --ds-area-1..4 tokens, a 13px floor for small text on the visit screen. The screen's parts stay in
v758/; this script runs make_v758.py and then only renames the version.

Usage: python3 make_v759.py <v757 offline file or v757 community file before speed_build> <private output path>"""
import re, subprocess, sys
from pathlib import Path

if len(sys.argv) != 3:
    sys.exit(__doc__)
src, out = sys.argv[1], Path(sys.argv[2])
subprocess.run([sys.executable, str(Path(__file__).resolve().parent / 'make_v758.py'), src, str(out)], check=True)
html = out.read_text(encoding='utf-8')
for name in ('Hello Division G! v758', 'v758-community'):
    html, n = re.subn(re.escape(name) + r'(?![-\w])', name.replace('v758', 'v759'), html)
    print(f'renamed {n:3d}  {name}')
out.write_text(html, encoding='utf-8')
