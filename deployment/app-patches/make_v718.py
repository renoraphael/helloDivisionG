"""Build private v718 from a verified v717 file.

v718: TLI credit counts officer roles (two roles count twice), everywhere trained officers are counted."""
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
    '865264edf6141c12e36c8cd4006c0a8e2dd36266d2efd18af0f2f45289dc492e',  # offline
    'a1ace7e174cfdea6525dd49c36cc9446675c71b5633916951ecb0557f4a940ed',  # community
    'e727c7d9c9082aff90ef03931b92a2abc5df4d63ee9989e7daf927391545e0d9',  # member
}:
    parser.error('Expected a verified v717 build')
html = data.decode()

def swap(old, new, label, count=1):
    global html
    assert html.count(old) == count, (label, html.count(old))
    html = html.replace(old, new)

# TLI credit counts officer roles, not people (owner, 10 December 2026). Attendance stays stored per person.
swap('function tliOfficerRoundCredit(o, field){', """/* v718: TLI credit counts officer roles, and only the seven official club offices count (owner, 10 December 2026):
   President, VP Education, VP Membership, VP Public Relations, Secretary, Treasurer, Sergeant at Arms. One person holding
   two of them counts twice once they attend; the same office listed twice counts once. A liaison or any other title does
   not count. Attendance itself is still recorded per person. */
function tliOfficeName(role){
  const r=String(role||'').toLowerCase().replace(/\\([^)]*\\)/g,'').replace(/vice[ -]president/g,'vp').replace(/public relations/g,'pr').replace(/\\bclub\\b/g,'').replace(/[^a-z]/g,'');
  return {cp:'president',vpe:'vpeducation',vpm:'vpmembership',saa:'sergeantatarms'}[r]||r;
}
function tliIsOffice(o){return !o.past&&!!String(o.name||'').trim()&&['president','vpeducation','vpmembership','vppr','secretary','treasurer','sergeantatarms'].includes(tliOfficeName(o.role));}
function tliOfficeKey(o){return tliAttendancePersonKey(o)+'|'+tliOfficeName(o.role);}
/* field: 'tli1', 'tli2', 'any' (either round), or nothing for every current role */
function tliOfficeCount(rows,field){
  const current=rows.filter(tliIsOffice);
  if(!field)return new Set(current.map(tliOfficeKey)).size;
  const rounds=field==='any'?['tli1','tli2']:[field];
  const trained=new Set(rows.filter(o=>!o.past&&rounds.some(f=>tliOfficerRoundCredit(o,f)===true)).map(tliAttendancePersonKey));
  return new Set(current.filter(o=>trained.has(tliAttendancePersonKey(o))).map(tliOfficeKey)).size;
}
function tliOfficerRoundCredit(o, field){""", 'helpers')

# club record "Officers trained"
swap("c.officersTrained=new Set(exco.filter(o=>tliOfficerRoundCredit(o,'tli1')===true||tliOfficerRoundCredit(o,'tli2')===true).map(o=>normalized(o.memberId)||normalized(o.name))).size; /* v617: people, not seats */",
     "c.officersTrained=tliOfficeCount(exco,'any'); /* v718: officer roles */", 'club officersTrained')
# Officer / Exco page club header
start = html.index('function officerAttendanceV617(clubNumber){')
end = html.index('function closeTermV617(', start)
html = html[:start] + """function officerAttendanceV617(clubNumber){
  const rows=(db.officerRecords||[]).filter(o=>normalized(o.clubNumber)===normalized(clubNumber));
  const a=tliOfficeCount(rows,'tli1'),b=tliOfficeCount(rows,'tli2');
  return {tli1:a,tli2:b,trained:tliOfficeCount(rows,'any'),qualify1:a>=TLI_QUALIFY_PEOPLE_V617,qualify2:b>=TLI_QUALIFY_PEOPLE_V617};
}
""" + html[end:]
swap('title="Different people who attended; ${TLI_QUALIFY_PEOPLE_V617} qualify the club"',
     'title="Officer roles trained (someone with two roles counts twice); ${TLI_QUALIFY_PEOPLE_V617} qualify the club"', 'exco tooltip', 2)
# TLI page coverage figures
start = html.index('function coverage(field,areas){')
end = html.index('function tliPick(u){', start)
html = html[:start] + """function coverage(field,areas){
 const rows=(db.officerRecords||[]).filter(o=>!areas||areas.includes(String(o.area||'').toUpperCase()));
 return {total:tliOfficeCount(rows),done:tliOfficeCount(rows,field)};
}
""" + html[end:]
swap("${cov.done} of ${cov.total} current officers in", "${cov.done} of ${cov.total} current officer roles in", 'session card')
swap("% of current officers`", "% of current officer roles`", 'hero', 2)
# v702 club groups and rule text
start = html.index('  const people=new Map();\n  for(const o of byClub.get(noZero(c.number))||[]){')
end = html.index('  const n1=Math.max(0,NEED-t1),n2=Math.max(0,NEED-t2);', start)
html = html[:start] + """  const mine=byClub.get(noZero(c.number))||[];
  const t1=tliOfficeCount(mine,'tli1'),t2=tliOfficeCount(mine,'tli2');
""" + html[end:]
swap('A club earns TLI credit with at least ${NEED} officers trained at TLI 1 and at least ${NEED} at TLI 2.',
     'A club earns TLI credit with at least ${NEED} officer roles trained at TLI 1 and at least ${NEED} at TLI 2. Someone holding two roles counts twice.', 'rule text')
swap('(current officer records, one per person, round credit', '(v718: current officer roles, round credit', 'v702 comment')

# attendance editor: one row per person with their role chips; ticking adds every role they hold
swap("const present=g.people.filter(p=>d.__att.get(p.key+'|'+round)===true).length;\n  marked+=present;",
     "const present=g.people.filter(p=>d.__att.get(p.key+'|'+round)===true).reduce((n,p)=>n+offices718(p).length,0);\n  const total=g.people.reduce((n,p)=>n+offices718(p).length,0);\n  marked+=g.people.filter(p=>d.__att.get(p.key+'|'+round)===true).length;roles+=present;",
     'present')
swap(" let marked=0,reach=0;", " let marked=0,reach=0,roles=0;", 'summary vars')
start = html.index("  const count=field=>current.filter(p=>{")
end = html.index("  const t1=count('tli1'),t2=count('tli2');", start)
block = html[start:end]
block = block.replace("const count=field=>current.filter(p=>{", "const count=field=>g.people.filter(p=>{", 1)
block = block.replace("p.recs.some(o=>o[field]===true)", "p.recs.some(o=>!o.past&&o[field]===true)", 1)
assert block.rstrip().endswith('}).length;')
block = block.rstrip()[:-len('.length;')] + ".reduce((n,p)=>n+offices718(p).length,0);\n"
html = html[:start] + block + html[end:]
swap("  const current=g.people.filter(p=>!p.past);\n", "", 'current')
swap("`Area ${g.area} · ${present} of ${g.people.length} present · TLI 1: ${t1} · TLI 2: ${t2}`",
     "`Area ${g.area} · ${present} of ${total} roles present · TLI 1: ${t1} · TLI 2: ${t2}`", 'club line')
swap("all.textContent=g.people.length&&present===g.people.length?'Clear all':'Mark all';",
     "all.textContent=g.people.length&&g.people.every(p=>d.__att.get(p.key+'|'+round)===true)?'Clear all':'Mark all';", 'mark all label')
swap("el.textContent=round?`${marked} officer${marked===1?'':'s'} marked · ",
     "el.textContent=round?`${marked} officer${marked===1?'':'s'} marked${roles!==marked?` (${roles} roles)`:''} · ", 'summary')
swap("<span class=\"v715-who\"><b>${H(p.name)}</b><small>${H(p.roles.join(', ')||'Officer')}${p.past?' · Past Exco':''}</small></span>",
     "<span class=\"v715-who\"><b>${H(p.name)}</b><small>${roles718(p)}</small></span>", 'row')
swap('function countAttendance(d){', """const offices718=p=>{const m=new Map();for(const o of p.recs)if(tliIsOffice(o))m.set(tliOfficeKey(o),String(o.role||'Officer').trim()||'Officer');return [...m.values()];};
function roles718(p){
 const roles=offices718(p);
 if(!roles.length)return H(p.roles.join(', ')||'Officer')+(p.past?' · Past Exco':' · not one of the 7 offices, does not count');
 return roles.map(r=>`<span class="v718-role">${H(r)}</span>`).join('')+(roles.length>1?`<span class="v718-twice">counts as ${roles.length}</span>`:'');
}
function countAttendance(d){""", 'role helpers')
# the session's own "officers trained" figure counts roles as well
swap("const count=values=>Object.entries(values).filter(([key,value])=>value===true&&key.endsWith('|'+selectedRound)).length;\n  if(draft.officers===count(d.__sessionAttendance))draft.officers=count(officerAttendance);",
     "const heads=values=>Object.entries(values).filter(([key,value])=>value===true&&key.endsWith('|'+selectedRound)).length;\n  const count=values=>(d.__all||[]).filter(p=>values[p.key+'|'+selectedRound]===true).reduce((n,p)=>n+offices718(p).length,0);\n  if(draft.officers===count(d.__sessionAttendance)||draft.officers===heads(d.__sessionAttendance))draft.officers=count(officerAttendance);",
     'supplementary session figure')
swap("if(fr&&changed)draft.officers=officerPeople(areasOf(draft.areas),fr).filter(p=>p.value===true).length;",
     "if(fr&&changed)draft.officers=officerPeople(areasOf(draft.areas),fr).filter(p=>p.value===true).reduce((n,p)=>n+offices718(p).length,0);",
     'main session figure')
close = html.rfind('</body>')
assert close > 0
html = html[:close] + """<style id="v718-tli-roles-style">
#v663Editor .v716-tick small{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center}
#v663Editor .v718-role{display:inline-block;padding:1px 8px;border-radius:999px;border:1px solid color-mix(in srgb,currentColor 30%,transparent)}
#v663Editor .v718-twice{font-weight:800}
</style>
""" + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v717','v717-community','v717-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v717','v718'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
