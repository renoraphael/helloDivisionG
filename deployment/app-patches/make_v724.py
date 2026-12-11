"""v724: the Agenda "Start the meeting" importer matches the iPhone app; Excel roster import is removed."""
import re, sys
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
    'dd54810be931a795d5761f06ed7c03a5275d8db335170ea432902042fae70493',  # offline
    'b695598df40751716b50a3ad71b0f710c6a0dc3f1b06a0828bfb621165f6b9f7',  # community
    '659bf8f2f64db1d49d1a70fbbce1a63c8fd48e44eaf4bf55abaf83aaead7fa94',  # member
}:
    parser.error('Expected a verified v723 build')
html = data.decode()

sys.path.insert(0, str(patches / 'v724'))
sys.dont_write_bytecode = True
from patch import apply
html = apply(html)
close = html.rfind('</body>')
html = (html[:close] + '<style id="v724-importer-style">\n' + (patches/'v724'/'importer.css').read_text() + '</style>\n'
        + '<script id="v724-importer">\n' + (patches/'v724'/'importer.js').read_text() + '</script>\n' + html[close:])

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v723','v723-community','v723-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v723','v724'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
