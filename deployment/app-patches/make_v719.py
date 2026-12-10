"""Build private v719 from a verified v718 file.

v719: only the 7 official officer roles count; other roles are marked, more spellings, clearer rule text."""
import re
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
    '77685a8be20948bef2547bed97bbf628c1bbd5a0ec96433d312cbb666b528d5b',  # offline
    '07dc09b7a54b39661edfc3eb1203d80fc5beddeb75edeec74663ac4336fe1bbf',  # community
    'dc330e25d080b0154b92f2a9365a9e4f8dee3ec88f6b442e97c2cec5566a7b46',  # member
}:
    parser.error('Expected a verified v718 build')
html = data.decode()

def swap(old, new, label, count=1):
    global html
    assert html.count(old) == count, (label, html.count(old))
    html = html.replace(old, new)

# role names: abbreviations, hyphens, "of", and Indonesian titles all map onto the seven official offices
start = html.index('function tliOfficeName(role){')
end = html.index('function tliIsOffice(o){', start)
html = html[:start] + r"""function tliOfficeName(role){
  const r=String(role||'').toLowerCase().replace(/\([^)]*\)/g,'').replace(/vice[ -]?president|wakil[ -]?presiden/g,'vp').replace(/public relations?|hubungan masyarakat|humas/g,'pr').replace(/\b(club|klub|of)\b/g,'').replace(/[^a-z]/g,'');
  return {cp:'president',presiden:'president',vpe:'vpeducation',vppendidikan:'vpeducation',vpm:'vpmembership',vpkeanggotaan:'vpmembership',sekretaris:'secretary',bendahara:'treasurer',saa:'sergeantatarms',sergeantatarm:'sergeantatarms'}[r]||r;
}
""" + html[end:]

swap('A club earns TLI credit with at least ${NEED} officer roles trained at TLI 1 and at least ${NEED} at TLI 2. Someone holding two roles counts twice.',
     "A club earns TLI credit with at least ${NEED} of the 7 club officer roles trained at TLI 1 and at TLI 2. Someone holding two roles counts twice; liaison and other roles don't count.", 'rule text')

# attendance rows: every role the person currently holds, with the ones that earn nothing marked
start = html.index('function roles718(p){')
end = html.index('function countAttendance(d){', start)
html = html[:start] + """function roles718(p){
 const official=offices718(p);
 const other=[...new Set(p.recs.filter(o=>!o.past&&!tliIsOffice(o)).map(o=>String(o.role||'Officer').trim()||'Officer'))];
 if(!official.length&&!other.length)return H(p.roles.join(', ')||'Officer')+(p.past?' · Past Exco':'');
 return official.map(r=>`<span class="v718-role">${H(r)}</span>`).join('')+(official.length>1?`<span class="v718-twice">counts as ${official.length}</span>`:'')+
  other.map(r=>`<span class="v718-role v719-none">${H(r)} · doesn't count for TLI</span>`).join('');
}
""" + html[end:]
close = html.rfind('</body>')
assert close > 0
html = html[:close] + '<style id="v719-tli-roles-style">\n#v663Editor .v719-none{border-style:dashed;border-radius:10px;opacity:.85}\n</style>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v718','v718-community','v718-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v718','v719'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
