"""Build v737 from a verified v736 file: a dismissed leadership team member stays dismissed (the built-in seed lists skip dismissed people), and team members can have photos (transparent PNGs keep their transparency) shown in the cabinet cards and on the training deck's team slide."""
import re
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

parser = ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
parser.add_argument('--photos', type=Path, help='folder with the starting team photos (reno.png ...); they are embedded in the output only, never in the repository')
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('6e97b87abcc8', 'b393ef033e86', '39aaf225216b')  # offline, community, member (v736)
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v736 build')
html = data.decode()

def swap(old, new):
    global html
    assert html.count(old) == 1, (html.count(old), old[:100])
    html = html.replace(old, new)

# 1. The data lists: dismissed team members and photos, kept wherever the database is rebuilt
NEW = "leadershipDismissed:Array.isArray({s}.leadershipDismissed)?{s}.leadershipDismissed:[],leaderPhotosRemoved:Array.isArray({s}.leaderPhotosRemoved)?{s}.leaderPhotosRemoved:[],leaderPhotos:{s}.leaderPhotos&&typeof {s}.leaderPhotos==='object'&&!Array.isArray({s}.leaderPhotos)?{s}.leaderPhotos:{{}},"
swap("    leadershipTeams:Array.isArray(x.leadershipTeams)?x.leadershipTeams:[],\n", "    leadershipTeams:Array.isArray(x.leadershipTeams)?x.leadershipTeams:[],\n    " + NEW.format(s='x') + "\n")
swap("      leadershipTeams:Array.isArray(data.database.leadershipTeams)?data.database.leadershipTeams:[],\n", "      leadershipTeams:Array.isArray(data.database.leadershipTeams)?data.database.leadershipTeams:[],\n      " + NEW.format(s='data.database') + "\n")
swap("  db.database.meetingAgendaRecords=Array.isArray(db.database.meetingAgendaRecords)?db.database.meetingAgendaRecords:[];\n  db.database.leadershipTeams=Array.isArray(db.database.leadershipTeams)?db.database.leadershipTeams:[];\n",
     "  db.database.meetingAgendaRecords=Array.isArray(db.database.meetingAgendaRecords)?db.database.meetingAgendaRecords:[];\n  db.database.leadershipTeams=Array.isArray(db.database.leadershipTeams)?db.database.leadershipTeams:[];\n  db.database.leadershipDismissed=Array.isArray(db.database.leadershipDismissed)?db.database.leadershipDismissed:[];\n  db.database.leaderPhotosRemoved=Array.isArray(db.database.leaderPhotosRemoved)?db.database.leaderPhotosRemoved:[];\n  db.database.leaderPhotos=db.database.leaderPhotos&&typeof db.database.leaderPhotos==='object'&&!Array.isArray(db.database.leaderPhotos)?db.database.leaderPhotos:{};\n")

# 2. Both built-in seed lists skip dismissed people
if '  const teamSeeds=[\n' in html:  # the member build carries no legacy seed names
    swap("  const teamSeeds=[\n", "  data.database.leadershipDismissed=Array.isArray(data.database.leadershipDismissed)?data.database.leadershipDismissed:[];\n  const teamSeeds=[\n")
    swap("  teamSeeds.forEach(seed=>{\n    if(!data.database.leadershipTeams.some(",
         "  teamSeeds.forEach(seed=>{\n    if(!data.database.leadershipDismissed.some(d=>d.scopeType===seed.scopeType&&d.scope===seed.scope&&d.roleKey===normalized(seed.role)&&d.nameKey===normalized(seed.name))&&!data.database.leadershipTeams.some(")
swap("    seeds.forEach(seed=>{\n      if(!rows.some(",
     "    const gone=(db.database&&db.database.leadershipDismissed)||[];\n    seeds.forEach(seed=>{\n      if(!gone.some(d=>d.scopeType===seed.scopeType&&d.scope===seed.scope&&d.roleKey===normalized(seed.role)&&d.nameKey===normalized(seed.name))&&!rows.some(")

# 3. The training deck's team slide shows the photo in the circle (transparent photos sit on the circle colour)
swap("const card=(role,nm,cls='')=>`<div class=\"v732-oc ${cls}\"><div class=\"v732-avatar\">${E(String(nm||'?').trim().charAt(0).toUpperCase()||'?')}</div>",
     "const card=(role,nm,cls='')=>{const ph=window.hdgLeaderPhoto?hdgLeaderPhoto(nm):null;return `<div class=\"v732-oc ${cls}\"><div class=\"v732-avatar${ph?' has-photo':''}\">${ph?`<img class=\"v737-ph ${ph.alpha?'alpha':'solid'}\" alt=\"\" src=\"${ph.dataUrl}\">`:E(String(nm||'?').trim().charAt(0).toUpperCase()||'?')}</div>")
swap("${E(nm||'Not assigned')}</div></div></div>`;\n const cols=", "${E(nm||'Not assigned')}</div></div></div>`;};\n const cols=")
# PowerPoint: a photo goes in as a picture (transparent ones fitted inside the circle, others as a round picture)
swap("if(node.tagName==='IMG'){if(node.src.startsWith('data:'))try{s.addImage({data:node.src,...box(r)});}catch(e){}return;}",
     "if(node.tagName==='IMG'){if(node.src.startsWith('data:'))try{if(node.classList.contains('v737-ph')){const b=box(r);if(node.classList.contains('alpha')){const nw=node.naturalWidth||1,nh=node.naturalHeight||1,f=Math.min(b.w/nw,b.h/nh),w=nw*f,h=nh*f;s.addImage({data:node.src,x:b.x+(b.w-w)/2,y:b.y+(b.h-h)/2,w,h});}else s.addImage({data:node.src,...b,rounding:true});}else s.addImage({data:node.src,...box(r)});}catch(e){}return;}")

# Starting photos: only when a photo folder is given, and only into the output file (the repository never holds them)
DEFAULTS = ''
if args.photos:
    import base64, sys
    sys.path.insert(0, str(here / 'v737'))
    import photos as small
    NAMES = {'Reno Raphael Yang': 'reno', 'Evans Winata': 'evans', 'Nettie': 'nettie', 'Emy Ermiah': 'emy', 'Minanda Khrisna': 'minanda',
             'Emus Saripudin': 'emus', 'I Gde Dwi Artha Pradnyana': 'igde', 'Dyah Noormila Putri': 'dyah', 'Jeanny Pangalila': 'jeanny',
             'Amelia Ratnata Dewi': 'amelia', 'Myrica Hendarto': 'myrica'}
    found = {}
    for name, stem in NAMES.items():
        f = args.photos / (stem + '.png')
        if not f.exists():
            print('no starting photo for', name)
            continue
        size, colours, png, alpha = small.small_png(f)
        assert len(png) <= 40 * 1024, (name, len(png))
        found[re.sub('[^a-z0-9]', '', name.lower())] = 'data:image/png;base64,' + base64.b64encode(png).decode()
        print("starting photo", name, size, "px", colours, "colours", "alpha" if alpha else "opaque", len(png), "bytes")
    import json
    DEFAULTS = '<script id="v737-default-photos">window.__hdgDefaultPhotos=' + json.dumps(found, separators=(',', ':')) + ';</script>\n'

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = html[:close] + '<style id="v737-team-style">\n' + (here / 'v737' / 'team.css').read_text() + '</style>\n' + DEFAULTS + '<script id="v737-team-script">\n' + (here / 'v737' / 'team.js').read_text() + '</script>\n' + html[close:]

for name in ('Hello Division G! v736', 'v736-community', 'v736-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v736', 'v737'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
