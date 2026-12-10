"""Build private v720 from a verified v719 file.

v720: club recognition membership thresholds per level (Distinguished +3, Select and President's +5 net growth,
or 20 members; Smedley 25 members)."""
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
    '27ea145101ff28c34ebe095bb31bb402e09b439c00e88caf147d1b307af71c97',  # offline
    'f21b87c41b3bc77fdf1efefe441b59b5c328a32864c18290caabf11fd664ec98',  # community
    '2daee37f7dbc581b9c04855e7847ffa2789dd8cd02211d2229d23a5e83f0e63b',  # member
}:
    parser.error('Expected a verified v719 build')
html = data.decode()

def swap(old, new, label, count=1):
    global html
    assert html.count(old) == count, (label, html.count(old))
    html = html.replace(old, new)

# club recognition engines: President's Distinguished also accepts net growth of 5; Smedley stays 25 members only
swap("""else if (standing && csp && members >= 20 && goals >= 9) level = "President's Distinguished";""",
     """else if (standing && csp && ((members >= 20) || net >= 5) && goals >= 9) level = "President's Distinguished";""", 'club engine')
swap('["President’s Distinguished",9,20,null]', '["President’s Distinguished",9,20,5]', 'recognition level table')

# DCP club detail sheet: one membership test per level
swap("""/* Club recognition, 2026-27: Distinguished 5 goals, Select 7, President's 9, each with 20 members or net growth of 5;
   Smedley 10 goals and 25 members. */""",
     """/* v720 · Club recognition, 2026-27: Distinguished 5 goals with 20 members or net growth of 3; Select 7 and President's 9
   with 20 members or net growth of 5; Smedley 10 goals and 25 members (growth does not count). */
const GROWTH={5:3,7:5,9:5};
function memberOk(need,m,gr){return need===10?m>=25:m>=20||gr>=GROWTH[need];}""", 'sheet comment')
start = html.index("if(goals==null)return '';const g=+goals,m=+members,gr=+growth;const okM=")
end = html.index("const LEVELS=[[5,'Distinguished']", start)
html = html[:start] + """if(goals==null)return '';const g=+goals,m=+members,gr=+growth;
 const L=[['Distinguished',5],['Select Distinguished',7],["President's Distinguished",9]];
 const met=([,need])=>g>=need&&memberOk(need,m,gr);
 const reached=[...L].reverse().find(met);
 const target=L.find(l=>!met(l));
 const short=l=>H(l[0].replace(' Distinguished',''));
 let head='';
 if(target)head=g<target[1]?`<b>${target[1]-g}</b> goal${target[1]-g===1?'':'s'} to ${short(target)}`:`${short(target)} needs members`;
 else if(g>=10&&m<25)head=`<b>${25-m}</b> members to Smedley`;
 else if(g>=10)head='<b class="v697-ok">Smedley</b> in reach';
 if(reached&&head)head=`<b class="v697-ok">${short(reached)}</b> ✓ · `+head;
 else if(reached)head=`<b class="v697-ok">${H(reached[0])}</b>`;
 const chips=!target||memberOk(target[1],m,gr)?'':`<em class="v697-need"><i>+${Math.max(0,20-m)} members</i><u>or</u><i>+${Math.max(0,GROWTH[target[1]]-(gr||0))} growth</i></em>`;
 return (head?`<strong class="v697-head">${head}</strong>`:'')+chips;
}
""" + html[end:]
swap("function track(goals,okM,m){", "function track(goals,m,gr){", 'track signature')
swap("const at=need===10?m>=25:okM;", "const at=memberOk(need,m,gr);", 'track stop')
swap("${track(goals,memN>=20||gr>=5,memN)}", "${track(goals,memN,gr)}", 'track call')

close = html.rfind('</body>')
assert close > 0
html = html[:close] + '<script id="v720-dcp-thresholds">/* v720: Distinguished 20 members or +3; Select and President’s 20 or +5; Smedley 25 members */</script>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v719','v719-community','v719-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v719','v720'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
