"""Build private v680 from a verified v679 file."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

parser = ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
patches = Path(__file__).resolve().parent
data = args.source.read_bytes()
if args.source.resolve()==args.output.resolve() or args.output.resolve().is_relative_to(patches.parents[1]/'docs'):
    parser.error('Use a separate private output path')
if sha256(data).hexdigest() not in {
    '4ee1fea837a0fd6fff016c4054fd889bf2d4171f1411ab6f096564ce1f6c565d',
    'd1d11d1a4bf0e4ae66acd92b3423f99c3a3c487ed25942bc30fd1c7c106f10a7',
    '616e53c5da5a7833fd3b389edb449ae06721863032a070f6042625105f93e19c',
}:
    parser.error('Expected a verified v679 build')
html = data.decode()
old = """   const response=await fetch(feed,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-cache'});
   if(!response.ok)return;
   const latest=await response.json();"""
assert html.count(old)==1
html = html.replace(old,"   if(!window.HDGCloud?.dcpReport)return;\n   const latest=await window.HDGCloud.dcpReport();")
html = html.replace(" const feed = 'https://raw.githubusercontent.com/renoraphael/helloDivisionG/dcp-feed/docs/dcp-report.json';\n",'')
if 'id="hdg-cloud-adapter"' in html:
    assert html.count('cloud.mySpeeches=')==1
    html = html.replace('cloud.mySpeeches=',"cloud.dcpReport=()=>privacyRpc('hdg_dcp_report');\ncloud.mySpeeches=")
for name in ('Hello Division G! v679','v679-community','v679-member'):
    html = html.replace(name,name.replace('v679','v680'))
args.output.write_text(html)
