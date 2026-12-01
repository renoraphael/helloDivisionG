"""Build HelloDivisionG_v672.html from v670: the official Pathways badges.

(v671 is the hosted Leader-only short ballot-code build, made from v670 by build_connected_app.py with
deployment/hosted-ballot.js; v672 keeps that by building its Leader file the same way.)

The owner supplied the 13 official badge SVGs (1 Dec 2026). They are kept once in the repo at
docs/pathways/<slug>.svg with docs/pathways/pathways.json, published with GitHub Pages and used by the
iPhone app. v670 embedded partial PNG crops (current paths) and drawn placeholder SVGs (legacy paths) in
PATHWAY_BADGE_URIS (a frozen constant) and in a later layer's CUSTOM_PATH_BADGES, which pathwayBadgeURI
checks first; this build replaces both objects' contents with the official files (same names, so every caller
is unchanged).

Usage: python3 make_v672.py HelloDivisionG_v670.html HelloDivisionG_v672.html <sha256 of v670>
"""
import sys, json, base64, hashlib, pathlib
src, out, want = sys.argv[1], sys.argv[2], sys.argv[3]
docs = pathlib.Path(__file__).resolve().parents[2] / 'docs'
s = open(src, encoding='utf-8').read()
assert hashlib.sha256(s.encode()).hexdigest() == want, 'unexpected v670 file'

manifest = json.loads((docs / 'pathways' / 'pathways.json').read_text())
uris = {}
for row in manifest['paths']:
    svg = (docs / row['file']).read_text(encoding='utf-8')
    assert '<script' not in svg.lower() and '</script' not in svg.lower()
    uris[row['pathway']] = 'data:image/svg+xml;base64,' + base64.b64encode(svg.encode()).decode()

# Two tables hold badges: the base PATHWAY_BADGE_URIS (frozen) and a later layer's CUSTOM_PATH_BADGES,
# which pathwayBadgeURI checks first. Both get the official files, same 13 names.
def swap(s, head, close):
    assert s.count(head) == 1, head
    start = s.index(head) + len(head)
    end = s.index(close, start) + 1
    old = json.loads(s[start:end])
    assert set(old) == set(uris), f'badge names differ in {head}: {set(old) ^ set(uris)}'
    return s[:start] + json.dumps(uris, ensure_ascii=False, separators=(',', ':')) + s[end:]

s = swap(s, 'PATHWAY_BADGE_URIS=Object.freeze(', '})')
s = swap(s, 'const CUSTOM_PATH_BADGES=', '};')
assert 'data:image/png' not in s[s.index('const CUSTOM_PATH_BADGES='):s.index('const basePathwayBadgeURI')]

assert s.count('<title>Hello Division G! v670</title>') == 1
s = s.replace('<title>Hello Division G! v670</title>', '<title>Hello Division G! v672</title>')
open(out, 'w', encoding='utf-8').write(s)
print('v672 written', hashlib.sha256(s.encode()).hexdigest())
