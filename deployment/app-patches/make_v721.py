"""Build private v721 from a verified v720 file.

v721: President's Distinguished needs 20 members; net growth no longer counts for it (owner correction)."""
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
    '3150b1b5b09176b13ee2ec920026f5b455f720153b65645d11162a09e3b902b2',  # offline
    'd7cdb0af1bcc1391c0560a85e92be6a1f06b153b6fb503f56de8cb96745bdd52',  # community
    'f5f159e4cca75b101762bc2e362880d8c4798840f7264ef7d67f5414ccaaaa2b',  # member
}:
    parser.error('Expected a verified v720 build')
html = data.decode()

def swap(old, new, label, count=1):
    global html
    assert html.count(old) == count, (label, html.count(old))
    html = html.replace(old, new)

# owner correction: President's Distinguished is 20 members only
swap("""((members >= 20) || net >= 5) && goals >= 9) level = "President's Distinguished";""",
     """members >= 20 && goals >= 9) level = "President's Distinguished";""", 'club engine')
swap('["President’s Distinguished",9,20,5]', '["President’s Distinguished",9,20,null]', 'recognition level table')
swap("""/* v720 · Club recognition, 2026-27: Distinguished 5 goals with 20 members or net growth of 3; Select 7 and President's 9
   with 20 members or net growth of 5; Smedley 10 goals and 25 members (growth does not count). */""",
     """/* v721 · Club recognition, 2026-27: Distinguished 5 goals with 20 members or net growth of 3; Select 7 with 20 members or
   net growth of 5; President's 9 with 20 members only; Smedley 10 goals and 25 members only. */""", 'sheet comment')
swap("const GROWTH={5:3,7:5,9:5};", "const GROWTH={5:3,7:5};", 'growth table')
swap("function memberOk(need,m,gr){return need===10?m>=25:m>=20||gr>=GROWTH[need];}",
     "function memberOk(need,m,gr){return need===10?m>=25:m>=20||(need in GROWTH&&gr>=GROWTH[need]);}", 'member test')
swap("""`<em class="v697-need"><i>+${Math.max(0,20-m)} members</i><u>or</u><i>+${Math.max(0,GROWTH[target[1]]-(gr||0))} growth</i></em>`;""",
     """`<em class="v697-need"><i>+${Math.max(0,20-m)} members</i>${target[1] in GROWTH?`<u>or</u><i>+${Math.max(0,GROWTH[target[1]]-(gr||0))} growth</i>`:''}</em>`;""", 'hint chips')
swap('<script id="v720-dcp-thresholds">/* v720: Distinguished 20 members or +3; Select and President’s 20 or +5; Smedley 25 members */</script>',
     '<script id="v720-dcp-thresholds">/* v720, corrected in v721: Distinguished 20 members or +3; Select 20 or +5; President’s 20 members only; Smedley 25 members */</script>\n<script id="v721-presidents-members-only">/* v721: President’s Distinguished needs 20 members; net growth does not count */</script>', 'marker')

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v720','v720-community','v720-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v720','v721'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
