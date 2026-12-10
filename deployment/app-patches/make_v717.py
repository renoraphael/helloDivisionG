"""Build private v717 from a verified v716 file.

v717: contest deadlines halved (venue 30 days, Chief Judge 21, registration 14); contestants read from Contest Progression."""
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
    'a90785012a2a98ae9064a9159ea1d360ced3e4833cf926fc0f0bd69ad8c8d0ad',  # offline
    'bccad6c1785c70f1bc785d45206c5ba20a126150e11bb6518253ce3c1d47fef2',  # community
    '7676e7a1f8f2173b0edd2f7e931d6ad19c412123f7e9c786c2844fb2c870c005',  # member
}:
    parser.error('Expected a verified v716 build')
html = data.decode()

entry_js = (patches/'v717/entry.js').read_text()
assert '</script' not in entry_js.lower()

def swap(old, new, label):
    global html
    assert html.count(old) == 1, (label, html.count(old))
    html = html.replace(old, new)

# contest "next steps" deadlines, in days before the contest (owner, 10 December 2026: half of the v715 values).
# This table is the only place they are set.
swap('const AUTO_DAYS={venue:60,judge:42,registration:28};', 'const AUTO_DAYS={venue:30,judge:21,registration:14};', 'deadlines')

# contestants come from the Contest Progression tracker
swap('\nfunction openContest(id,tab){', '\n' + entry_js + 'function openContest(id,tab){', 'entry helpers')
swap("F.sec('Expected numbers',numField715('v663CContestants','Contestants',s.contestants)+",
     "F.sec('Expected numbers','<div class=\"v663-f full\" id=\"v717Entry\"></div><div class=\"v715-wrap full\" id=\"v717Manual\">'+numField715('v663CContestants','Contestants',s.contestants)+'</div>'+",
     'numbers section')
start = html.index(' const expected=()=>{\n')
end = html.index(" const ready=['v663CVenueOk'", start)
html = html[:start] + " const entry=()=>entry717(lv(),areas());\n let manualOk=!!s.contestantsConfirmed;\n" + html[end:]
start = html.index('  /* numbers */\n')
end = html.index('  /* readiness follows the fields */', start)
html = html[:start] + """  /* contestants: read from the tracker */
  const x=entry();
  $i('v717Manual').hidden=!!x;
  $i('v717Entry').hidden=!x;
  $i('v717Entry').innerHTML=x?`<span><b>Contestants: ${x.have} of ${x.total} selected</b> · ${H(x.what)} from Contest Progression</span><button type="button" class="v715-link" onclick="hdgV717Tracker()">Open the tracker</button>`:'';
""" + html[end:]
swap("gate('v663CContestantsOk',true,'',x?`${have} of ${x.n} expected`:have?`${have} entered`:'Every winner has replied');",
     """{const b=$i('v663CContestantsOk'),auto=!!(x&&x.data);b.disabled=auto;b.setAttribute('aria-pressed',String(auto?x.ready:manualOk));
   b.querySelector('small').textContent=auto?`Set by Contest Progression: ${x.have} of ${x.total} selected`:x?'Tracker has nothing yet, so tick by hand':'Every winner has replied';}""",
     'contestants tick')
swap("  if(el?.id==='v663CTitle')autoName=el.value.trim()===suggested();",
     "  if(el?.id==='v663CContestantsOk')manualOk=el.getAttribute('aria-pressed')==='true';\n  if(el?.id==='v663CTitle')autoName=el.value.trim()===suggested();",
     'manual tick')
swap("d.__onSave=()=>saveContest(d,c,{level:lv(),areas:areas(),mode:mode(),coverage0:s.coverage||''});",
     "d.__onSave=()=>saveContest(d,c,{level:lv(),areas:areas(),mode:mode(),coverage0:s.coverage||'',entry:entry()});",
     'save state')
swap("contestants:num(val('v663CContestants')),attendance:num(val('v663CAttendance')),\n  venueConfirmed",
     "contestants:st.entry&&st.entry.data?st.entry.have:num(val('v663CContestants')),attendance:num(val('v663CAttendance')),\n  venueConfirmed",
     'saved contestants')
swap("['Contestants',c.contestantsConfirmed],['Promotion',c.promoReady]];",
     "['Contestants',contestantsReady717(c)],['Promotion',c.promoReady]];", 'card chip')
close = html.rfind('</body>')
assert close > 0
html = html[:close] + '<style id="v717-contest-entry-style">\n#v663Editor #v717Entry{display:flex!important;flex-direction:row!important;flex-wrap:wrap;align-items:center;gap:4px 12px;font-size:13.5px}\n</style>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v716','v716-community','v716-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v716','v717'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
