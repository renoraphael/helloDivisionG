"""Build v747 from a verified v746 offline or community file: a signed-in Division or Area support-team member (database.leadershipTeams) is matched by e-mail
and greeted as themselves, not as the Division Director. An approved officer with no match is greeted by the first word of their sign-in name (else the e-mail's
local part, else "Hello!") with the role "Leader". Views and permissions are unchanged (the server still decides what can be saved); only the display fields of the
dashboard user (name, short name, role label, avatar) and the static Division greeting are the signed-in person's. Live community build only: the offline file
(beta switcher) and the member build behave as before (the member build stays on v746).
Usage: python3 make_v747.py <verified v746 offline or community file> <private output path>"""
import argparse, re
from hashlib import sha256
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('8234af3f981e', 'ff3ff7534c13')  # offline, community (v746); the member build (e2f3f116a0e4) is not built and stays on v746
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v746 offline or community build')
html = data.decode()

def swap(old, new):
    global html
    assert html.count(old) == 1, (html.count(old), old[:100])
    html = html.replace(old, new)

# the original catalog, so matching e-mails never sees the display override
swap("const norm=x=>String(x||'').trim().toLowerCase();",
     "const norm=x=>String(x||'').trim().toLowerCase();\n const baseCatalog=window.dashboardUserCatalog;")
swap("const e=norm(email),users=dashboardUserCatalog();", "const e=norm(email),users=baseCatalog();")
TEAM = r"""
  if(e){
   const teamMails=t=>{const s=emailsOf({name:t.name});Object.entries(t||{}).forEach(([k,v])=>{if(/mail/i.test(k))mails(v).forEach(x=>s.add(x));});return s;};
   const rows=(db.database&&db.database.leadershipTeams||[]).filter(t=>t&&t.name&&(t.scopeType==='division'||t.scopeType==='area'));
   for(const t of rows){
    if(!teamMails(t).has(e))continue;
    const area=t.scopeType==='area'?String(t.scope||''):'',ad=area?Object.values(users).find(x=>x.role==='area-director'&&x.area===area):null;
    return {name:t.name,first:firstWord(t.name),role:String(t.role||'Team member'),area,id:ad?ad.id:'division',matched:true,team:true};
   }
  }"""
swap("if(emailsOf(u).has(e))return {name:u.name,role:u.label,area:u.area||'',id:u.id,matched:true};}",
     "if(emailsOf(u).has(e))return {name:u.name,first:firstWord(u.name),role:u.label,area:u.area||'',id:u.id,matched:true};}" + TEAM)
swap("return {name:(fallbackName||'').trim()||local||'Leader',role:'Leader',area:'',id:'division',matched:false};",
     "const who=(fallbackName||'').trim()||local;\n  return {name:who||'Leader',first:firstWord(who),role:'Leader',area:'',id:'division',matched:false};")
swap("window.__hdgResolveLeader=function(email){const r=resolveLeader(email,'');return {name:r.name,role:r.role,area:r.area};};",
     "window.__hdgResolveLeader=function(email,displayName){const r=resolveLeader(email,displayName||'');"
     "const u=r.matched&&!r.team?baseCatalog()[r.id]:null;"
     "return {name:r.name,role:r.role,area:r.area,matched:r.matched,team:!!r.team,greeting:'Hello'+((u&&u.role==='area-director'?u.shortName:r.first)?' '+(u&&u.role==='area-director'?u.shortName:r.first):'')+'!'};};")
swap(" function lockIdentity(){", (here / 'v747' / 'identity.js').read_text() + " function lockIdentity(){")
swap("const id=liveIdentity().id;", "const changed=refreshViewer();const id=liveIdentity().id;")
swap("if(db.ui.activeDashboardUser!==id&&dashboardUserCatalog()[id]){try{realSwitch(id);}catch(_){}}",
     "if(db.ui.activeDashboardUser!==id&&dashboardUserCatalog()[id]){try{realSwitch(id);}catch(_){}}else if(changed){try{window.applyDashboardUser();}catch(_){}}")
swap("if(!isMemberBuild()&&typeof db!=='undefined'&&db&&db.ui)db.ui.activeDashboardUser=liveIdentity().id;",
     "if(!isMemberBuild()&&typeof db!=='undefined'&&db&&db.ui){refreshViewer();db.ui.activeDashboardUser=liveIdentity().id;}")
swap("if($('userDisplayRole'))$('userDisplayRole').textContent=r.role;",
     "if($('userDisplayRole'))$('userDisplayRole').textContent=r.role;\n  paintOverview(r);")
swap("$('adHomeGreeting').textContent=`Hello ${u.shortName}!`;", "$('adHomeGreeting').textContent=`Hello${u.shortName?' '+u.shortName:''}!`;")
swap("`Hello ${u.shortName}! · ${u.area}`", "`Hello${u.shortName?' '+u.shortName:''}! · ${u.area}`")
for name in ('Hello Division G! v746', 'v746-community'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v746', 'v747'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
