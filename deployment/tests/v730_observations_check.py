#!/usr/bin/env python3
"""Check the v730 visit-note parser on synthetic strings only. Uses macOS JavaScriptCore (osascript); no Node needed."""
import re
import subprocess
from pathlib import Path

patches = Path(__file__).resolve().parents[1] / 'app-patches' / 'v730'
rating = re.search(r'^const V730_RATING=.*$', (patches / 'reports.js').read_text(), re.M).group(0)
short = re.search(r'^const V730_SHORT=.*$', (patches / 'clubs.js').read_text(), re.M).group(0)
cases = r"""
const failures=[];let count=0;
const check=(name,ok)=>{count++;if(!ok)failures.push(name);};
const flat=s=>s.replace(/\s+/g,' ').trim();
const rebuilt=e=>flat(e.map(x=>(x.label?x.label+': ':'')+x.ratingText+x.separator+x.comment).join(' '));
const example='First Impressions: Exceeds Expectations — warm welcome. Guest orientation was present. Program Planning and Meeting Organization: Exceeds Expectations. Membership Strength: Far Exceeds Expectations. Training goals: Meets Expectations — officers are in different cities. Administration goals: Far Exceeds Expectations — always on time.';
let e=v730Entries(example);
check('example: five entries',e&&e.length===5);
check('example: labels',e&&e[1].label==='Program Planning and Meeting Organization');
check('example: words',e&&e.map(x=>x.word).join()==='Exceeds,Exceeds,Far exceeds,Meets,Far exceeds');
check('unlabelled sentence stays with the previous entry',e&&e[0].comment==='warm welcome. Guest orientation was present.');
check('no-comment entry',e&&e[2].comment===''&&e[2].level===4);
check('example: nothing lost',e&&rebuilt(e)===flat(example));
e=v730Entries('Venue: meets expectations - small room. Guests: NEEDS SUPPORT.');
check('lowercase and capital ratings, hyphen separator',e&&e[0].word==='Meets'&&e[0].comment==='small room.'&&e[1].level===1);
let text='Venue: Exceeds Expectation. Timing: Outstanding — always early. Roles: Great.';
e=v730Entries(text);
check('unknown rating stays plain text',e&&e[1].level===0&&e[1].comment==='Outstanding — always early.');
check('singular "Expectation"',e&&e[0].word==='Exceeds');
check('unknown: nothing lost',e&&rebuilt(e)===flat(text));
check('plain paragraph falls back',v730Entries('The club meets every week. Members are keen and the room is warm.')===null);
check('one rated entry falls back',v730Entries('Venue: Great. The rest of the evening went well.')===null);
check('longer word is not a rating',v730Entries('Turnout: Greatly improved. Roles: Greater than before.')===null);
text='Venue: Exceeds Expectations — the new room — near the lift — works. Roles: Meets Expectations–short of timers.';
e=v730Entries(text);
check('em dash inside a comment is kept',e&&e[0].comment==='the new room — near the lift — works.');
check('en dash separator',e&&e[1].comment==='short of timers.');
check('dashes: nothing lost',e&&rebuilt(e)===flat(text));
text='Overall a good visit. Venue: Great. Roles: Exceptional.';
e=v730Entries(text);
check('opening sentence is kept first',e&&e[0].label===''&&e[0].comment==='Overall a good visit.'&&rebuilt(e)===flat(text));
failures.length?'FAILED: '+failures.join('; '):count+' checks passed';
"""
script = '\n'.join([rating, short, (patches / 'observations.js').read_text(), cases])
result = subprocess.run(['osascript', '-l', 'JavaScript', '-e', script], capture_output=True, text=True)
print((result.stdout or result.stderr).strip())
raise SystemExit(0 if result.stdout.strip().endswith('passed') else 1)
