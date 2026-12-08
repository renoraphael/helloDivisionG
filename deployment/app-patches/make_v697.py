"""Build private v697 from a verified v696 file.

v697 (owner request 9 December 2026): the DCP detail becomes a goals ring with a recognition path
(Distinguished, Select, President's, Smedley), ten goal medallions, and per-category goal lists with one pip per
award or member needed (app-patches/v697 adds a script and a style)."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

parser = ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
patches = Path(__file__).resolve().parent
root = patches.parents[1]
data = args.source.read_bytes()
if args.source.resolve()==args.output.resolve() or args.output.resolve().is_relative_to(root/'docs'):
    parser.error('Use a separate private output path')
if sha256(data).hexdigest() not in {
    'cff97904b8439395bbc3b72c5b3cf26a325c22e492f46143d5fb1c9698e57af9',  # offline
    '1284428a7026509bf3ee4a9e81b15e0e3b4fa8a99768af8be724f9feea0364a8',  # community
    '4d9cd8f8a593da47165d4840aa74871fde6ca8a44496a841ae069b7ea35972cd',  # member
}:
    parser.error('Expected a verified v696 build')
html = data.decode()

js = (patches/'v697/dcp-sheet.js').read_text()
css = (patches/'v697/dcp-sheet.css').read_text()
assert '</script' not in js.lower() and '</style' not in css.lower()
close = html.rfind('</body>')
assert close > 0
html = html[:close] + f'<style id="v697-dcp-sheet-style">\n{css}</style>\n<script id="v697-dcp-sheet">\n{js}</script>\n' + html[close:]

for name in ('Hello Division G! v696','v696-community','v696-member'):
    html = html.replace(name, name.replace('v696','v697'))
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
