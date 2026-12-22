"""Build v742 from a verified v741 file: the top-bar name chip opens a standard account menu (profile, settings, sign out) and the separate sign-out icon is removed. 'Preview dashboard as...' leaves the menu: live builds (community, member) cannot show it at all, and the offline file keeps it under Settings > Beta testing. Run once per build (offline, community, member)."""
import re
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

parser = ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('dfb28c560d05', '26a769db51e3', '1aaf70eaf124')  # offline, community, member (v741)
digest = sha256(data).hexdigest()
if not digest.startswith(KNOWN):
    parser.error('Expected a verified v741 build')
beta = digest.startswith(KNOWN[0])  # only the offline file keeps the role preview
html = data.decode()

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
js = (here / 'v742' / 'account.js').read_text()
assert js.count('/*V742_BETA*/false') == 1
js = js.replace('/*V742_BETA*/false', 'true' if beta else 'false')
html = (html[:close] + '<style id="v742-account-style">\n' + (here / 'v742' / 'account.css').read_text() + '</style>\n'
        + '<script id="v742-account-script">\n' + js + '</script>\n' + html[close:])

for name in ('Hello Division G! v741', 'v741-community', 'v741-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v741', 'v742'), html)
args.output.write_text(html)
print(args.output, 'offline (beta tools on)' if beta else 'live build (no role preview)', sha256(args.output.read_bytes()).hexdigest())
