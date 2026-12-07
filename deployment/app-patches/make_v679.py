"""Build v679 from one verified private v678 offline, Community or Member file."""
import argparse
import hashlib
import json
from pathlib import Path

patches = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
source = args.source.read_bytes()
if hashlib.sha256(source).hexdigest() not in {
    'e518a516508e2e43fe6e607a768741ec7529493fffbbab96fdc5b9384a11f5f0',
    '6a6a4f328df3b321b82a285308d6f05b9d70373dc66029cf7c01f9f12a15522b',
    '41e87e8e3ce796f9468074648fd8ff1db4b4e68452841ee4772f894b75010412',
}:
    parser.error('Expected a verified v678 source.')
if args.output.resolve().is_relative_to(patches.parents[1]/'docs') or args.output.resolve()==args.source.resolve():
    parser.error('Use a separate private output file.')
html = source.decode()
assets = patches/'v679'
data = json.loads((patches.parents[1]/'docs/dcp-report.json').read_text())
js = (assets/'dashboard.js').read_text().replace('__DCP_REPORT__',json.dumps(data,separators=(',',':')))
start = html.index(' function build(number){',html.index('<script id="dcp-detail-v602">'))
end = html.index(' function dialog(){', start)
html = html[:start]+js+html[end:]
tile = '<strong>${n(c.dcpGoals)}/10</strong><small>${officialAward?'
assert html.count(tile)==1
html = html.replace(tile, '${window.hdgDcpTile?.(c) ?? `<strong>${esc(c.dcpGoals??"—")}/10</strong>`}<small>${officialAward?')
html = html.replace('const d=dialog();opener=trigger', 'activeClub=number;const d=dialog();opener=trigger')
html = html.replace('<style id="dcp-detail-style-v602">','<style id="dcp-detail-style-v679">'+(assets/'dashboard.css').read_text())
for name in ('Hello Division G! v678','v678-community','v678-member'):
    html = html.replace(name,name.replace('v678','v679'))
args.output.write_text(html)
