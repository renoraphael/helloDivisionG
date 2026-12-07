#!/usr/bin/env python3
"""Build a private connected app from an offline HTML release. Never publish its output."""
import argparse
from pathlib import Path

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('source',type=Path)
parser.add_argument('output',type=Path)
parser.add_argument('--version',required=True)
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
if args.source.resolve()==args.output.resolve():parser.error('Keep the supplied original unchanged; choose a separate output.')
if args.output.resolve().is_relative_to((root/'docs').resolve()):parser.error('Connected HTML contains private records and cannot be built into the public Pages folder.')
source=args.source.read_text()
if 'hdg-cloud-adapter' in source:parser.error('Use the unmodified offline HTML, not an already connected build.')
if args.version=='v671-community':
 title='<title>Hello Division G! v670</title>'
 if source.count(title)!=1:parser.error('The v671 ballot build requires the original v670 offline release.')
 source=source.replace(title,'<title>Hello Division G! v671</title>',1)

changes={
 "const KEY = 'tm_division_g_dashboard_v56';":"const KEY = 'tm_division_g_dashboard_cloud_v1';",
 "const DURABLE_DB_NAME = 'hello_division_g_durable_v1';":"const DURABLE_DB_NAME = 'hello_division_g_cloud_v1';",
 'const DURABLE_INIT_PROMISE=initializeDurableStorage();':'const DURABLE_INIT_PROMISE=HDGCloud.boot();'
}
for old,new in changes.items():
 if source.count(old)!=1:parser.error('Missing or ambiguous integration point: '+old)
 source=source.replace(old,new,1)
# Hosted clients load the shared database. Do not silently replay offline roster,
# nickname, or attendance seeds against an approved officer's shared records.
if args.version in ('v632', 'v632-community', 'v633', 'v633-community', 'v634', 'v634-community', 'v637', 'v637-community', 'v638', 'v638-community', 'v639', 'v639-community', 'v640', 'v640-community', 'v641', 'v641-community', 'v642', 'v642-community', 'v643', 'v643-community', 'v644', 'v644-community', 'v645', 'v645-community', 'v646', 'v646-community', 'v647', 'v647-community', 'v648', 'v648-community', 'v649', 'v649-community', 'v650', 'v650-community', 'v651', 'v651-community', 'v652', 'v652-community', 'v655-community', 'v656-community', 'v657', 'v657-community', 'v658', 'v658-community', 'v659', 'v659-community', 'v660', 'v660-community', 'v661', 'v661-community', 'v662', 'v662-community', 'v663', 'v663-community', 'v664', 'v664-community', 'v665', 'v665-community', 'v666', 'v666-community', 'v669', 'v669-community', 'v670', 'v670-community', 'v671-community', 'v672', 'v672-community', 'v673', 'v673-community', 'v675', 'v675-community', 'v676', 'v676-community', 'v677', 'v677-community', 'v678', 'v678-community'):
 for migration in ('migrateNov09OfficialRosterV445','migrateNov16OfficialRosterV603'):
  line=f'  candidate={migration}(candidate);\n'
  if source.count(line)!=1:parser.error('Missing or ambiguous embedded roster migration: '+migration)
  source=source.replace(line,'',1)
 # Projects & Meetings contains director-only notes. Hosted authorization
 # currently operates on an officer-readable snapshot, not individual fields.
 hosted_route="    if(id==='projects' && u.role!=='division-director') return false; /* v614: private to the Division Director */"
 if source.count(hosted_route)!=1:parser.error('Missing or ambiguous director workspace route.')
 source=source.replace(hosted_route,"    if(id==='projects') return false; /* Hosted workspace requires server-side authorization. */",1)
 workspace_link=next((line for line in source.splitlines(keepends=True) if 'href="#projects" data-tab="projects"' in line),None)
 if not workspace_link or source.count(workspace_link)!=1:parser.error('Missing or ambiguous director workspace navigation.')
 source=source.replace(workspace_link,'',1)
 blocks=('v526-nickname-seed','v527-nickname-update','v614-projects-workspace','v615-tli2-surabaya','v617-past-exco')
 for block in blocks:
  tag=f'<script id="{block}">'
  if source.count(tag)!=1:parser.error('Missing or ambiguous hosted exclusion: '+block)
  start=source.index(tag)
  end=source.index('</script>',start)+len('</script>')
  source=source[:start]+source[end:]
# From v640 the Leader build gets the same Community-tab behaviour as the Member build (Agenda parser and Poster start empty,
# Open in Agenda, Resume last poster, Agenda attendance default and selector, venue default, themed Agenda stage).
if args.version in ('v640-community', 'v641-community', 'v642-community', 'v643-community', 'v644-community', 'v645', 'v645-community', 'v646', 'v646-community', 'v647', 'v647-community', 'v648', 'v648-community', 'v649', 'v649-community', 'v650', 'v650-community', 'v651', 'v651-community', 'v652', 'v652-community', 'v655-community', 'v656-community', 'v657', 'v657-community', 'v658', 'v658-community', 'v659', 'v659-community', 'v660', 'v660-community', 'v661', 'v661-community', 'v662', 'v662-community', 'v663', 'v663-community', 'v664', 'v664-community', 'v665', 'v665-community', 'v666', 'v666-community', 'v669', 'v669-community', 'v670', 'v670-community', 'v671-community', 'v672', 'v672-community', 'v673', 'v673-community', 'v675', 'v675-community', 'v676', 'v676-community', 'v677', 'v677-community', 'v678', 'v678-community'):
 import sys
 sys.path.insert(0,str(root/'deployment'))
 import community_parity
 source=community_parity.apply(source)
js=(root/'docs/cloud-sync.js').read_text();css=(root/'docs/cloud-sync.css').read_text()
# The adapter's Member loader names the closing tag inside a JS string; '<\/script>' is the same string but cannot end the inline script early.
js=js.replace('</script','<\\/script')
if '</script' in js.lower():parser.error('Adapter contains an unsafe closing script delimiter.')
if '<head>' not in source[:1000]:parser.error('Expected a document head near the start of the HTML.')
import json
injection='<style id="hdg-cloud-styles">'+css+'</style>\n<script id="hdg-cloud-adapter">'+js+'</script>\n<script id="hdg-release">window.__HDG_APP_RELEASE__='+json.dumps(args.version)+';</script>'
source=source.replace('<head>','<head>\n'+injection,1)
if args.version in ('v632-community', 'v633-community', 'v634-community', 'v637-community', 'v638-community', 'v639-community', 'v640-community', 'v641-community', 'v642-community', 'v643-community', 'v644-community', 'v645', 'v645-community', 'v646', 'v646-community', 'v647', 'v647-community', 'v648', 'v648-community', 'v649', 'v649-community', 'v650', 'v650-community', 'v651', 'v651-community', 'v652', 'v652-community', 'v655-community', 'v656-community', 'v657', 'v657-community', 'v658', 'v658-community', 'v659', 'v659-community', 'v660', 'v660-community', 'v661', 'v661-community', 'v662', 'v662-community', 'v663', 'v663-community', 'v664', 'v664-community', 'v665', 'v665-community', 'v666', 'v666-community', 'v669', 'v669-community', 'v670', 'v670-community', 'v671-community', 'v672', 'v672-community', 'v673', 'v673-community', 'v675', 'v675-community', 'v676', 'v676-community', 'v677', 'v677-community', 'v678', 'v678-community'):
 ballot=(root/'deployment/hosted-ballot.js').read_text()
 before, close, after=source.rpartition('</body>')
 if '</script' in ballot.lower() or not close:
  parser.error('Could not add the hosted ballot integration.')
 source=before+'<script id="hdg-hosted-ballot">'+ballot+'</script>\n'+close+after
 if args.version in ('v640-community', 'v641-community', 'v642-community', 'v643-community', 'v644-community', 'v645', 'v645-community', 'v646', 'v646-community', 'v647', 'v647-community', 'v648', 'v648-community', 'v649', 'v649-community', 'v650', 'v650-community', 'v651', 'v651-community', 'v652', 'v652-community', 'v655-community', 'v656-community', 'v657', 'v657-community', 'v658', 'v658-community', 'v659', 'v659-community', 'v660', 'v660-community', 'v661', 'v661-community', 'v662', 'v662-community', 'v663', 'v663-community', 'v664', 'v664-community', 'v665', 'v665-community', 'v666', 'v666-community', 'v669', 'v669-community', 'v670', 'v670-community', 'v671-community', 'v672', 'v672-community', 'v673', 'v673-community', 'v675', 'v675-community', 'v676', 'v676-community', 'v677', 'v677-community', 'v678', 'v678-community'):
  parity_js=(root/'deployment/leader-community-parity.js').read_text()
  before, close, after=source.rpartition('</body>')
  if '</script' in parity_js.lower() or not close:parser.error('Could not add the Leader Community parity script.')
  source=before+'<script id="hdg-leader-community-parity">'+parity_js+'</script>\n'+close+after

# From v660 the Leader build saves each meeting online under its meeting code (deployment/hosted-meetings.js, schema 015).
if args.version in ('v660', 'v660-community', 'v661', 'v661-community', 'v662', 'v662-community', 'v663', 'v663-community', 'v664', 'v664-community', 'v665', 'v665-community', 'v666', 'v666-community', 'v669', 'v669-community', 'v670', 'v670-community', 'v671-community', 'v672', 'v672-community', 'v673', 'v673-community', 'v675', 'v675-community', 'v676', 'v676-community', 'v677', 'v677-community', 'v678', 'v678-community'):
 meetings_js=(root/'deployment/hosted-meetings.js').read_text()
 before, close, after=source.rpartition('</body>')
 if '</script' in meetings_js.lower() or not close:parser.error('Could not add the meeting sync.')
 source=before+'<script id="hdg-hosted-meetings">'+meetings_js+'</script>\n'+close+after

# From v664 club officers manage their club's Exco (deployment/club-exco.js, schema 017).
if args.version in ('v664', 'v664-community', 'v665', 'v665-community', 'v666', 'v666-community', 'v669', 'v669-community', 'v670', 'v670-community', 'v671-community', 'v672', 'v672-community', 'v673', 'v673-community', 'v675', 'v675-community', 'v676', 'v676-community', 'v677', 'v677-community', 'v678', 'v678-community'):
 exco_js=(root/'deployment/club-exco.js').read_text()
 before, close, after=source.rpartition('</body>')
 if '</script' in exco_js.lower() or not close:parser.error('Could not add the club Exco tab.')
 source=before+'<script id="hdg-club-exco">'+exco_js+'</script>\n'+close+after

# From v665 the Leader app's Sync Membership also saves each club's list to the member database
# (deployment/member-import.js, schema 018).
if args.version in ('v665', 'v665-community', 'v666', 'v666-community', 'v669', 'v669-community', 'v670', 'v670-community', 'v671-community', 'v672', 'v672-community', 'v673', 'v673-community', 'v675', 'v675-community', 'v676', 'v676-community', 'v677', 'v677-community', 'v678', 'v678-community'):
 mi_js=(root/'deployment/member-import.js').read_text()
 before, close, after=source.rpartition('</body>')
 if '</script' in mi_js.lower() or not close:parser.error('Could not add the member database import.')
 source=before+'<script id="hdg-member-import">'+mi_js+'</script>\n'+close+after

# From v673 every member's speeches across clubs (deployment/speech-records.js, schema 027). Later versions keep it.
import re as _re
_vm=_re.match(r'v(\d+)',args.version)
if _vm and int(_vm.group(1))>=673:
 sp_js=(root/'deployment/speech-records.js').read_text()
 before, close, after=source.rpartition('</body>')
 if '</script' in sp_js.lower() or not close:parser.error('Could not add speech records.')
 source=before+'<script id="hdg-speech-records">'+sp_js+'</script>\n'+close+after

args.output.parent.mkdir(parents=True,exist_ok=True)
args.output.write_text(source)
print('Private connected build created; offline source unchanged. Never commit the generated HTML.')
