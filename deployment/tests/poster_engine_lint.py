"""Usage: python3 poster_engine_lint.py v778.html v779.html. Prints only names and counts."""
import re
import sys
from collections import Counter
from pathlib import Path

old, new = [Path(name).read_text() for name in sys.argv[1:]]
brief = (Path(__file__).parents[2] / 'project/briefs/codex-v779-poster-engine.md').read_text()
removed = re.findall(r'`(v\d+-[\w-]+)`', brief.split('**List A:')[1].split('**List B:')[0])
removed = [key for key in removed if not key.startswith('v779-')]


def blocks(source):
    return {k: body for k, body in re.findall(
        r'<(?:script|style) id="([^"]+)"[^>]*>(.*?)</(?:script|style)>', source, re.S)}


before, after = blocks(old), blocks(new)
for key in removed:
    assert key in before and key not in after, key
    size = len(before[key].encode())
    if key == 'v494-logo-js':
        assert after['v779-poster-assets'] in before[key]
        size -= len(after['v779-poster-assets'].encode())
    print(key, size)

assert [k for k in after if 'poster' in k.lower() and '<style id="'+k+'"' in new] == [
    'v779-poster-engine-css','posters768']
for key in ['v779-poster-engine','v779-poster-engine-css','v779-poster-assets']:
    assert new.count('id="'+key+'"') == 1, key
# Verify complete original regions, including parser, agenda and IG closures.
parser='v356-partial-whatsapp-poster-link-script'
assert after[parser]==before[parser]
for key, start, stop in [
    ('v346-poster-generator-script','window.exportIgSchedulePng=',None),
    ('v360-shared-agenda-poster-context-script','const baseAgendaSelect=', '  const basePosterClub='),
    ('v500-meeting-series-js','function seriesOf(', ' window.posterSeriesActiveV501='),
    ('v500-meeting-series-js','function agendaUi(',None),
]:
    fragment = before[key][before[key].index(start):]
    if stop:
        fragment = fragment[:fragment.index(stop)]
    assert fragment in after[key], key
    assert not re.search(r'window\.poster\w+\s*=(?!=)',after[key])
# All other declarations of list C must stay inside unchanged script blocks,
# apart from the two narrowly scoped changes to the workspace and editor.
names = brief.split('- not poster, keep identical:')[1].split('**List D:')[0]
protected = re.findall(r'`(\w+)`', names)
scripts = re.compile(r'<script\b[^>]*>(.*?)</script>',re.S)
existing = scripts.findall(new)
for body in scripts.findall(old):
    if body in existing:
        continue
    for name in protected:
        if not re.search(r'\bfunction\s+'+name+r'\s*\(|\b(?:window\.)?'+name+r'\s*=(?!=)',body):
            continue
        if body in [before[x] for x in ('v346-poster-generator-script',
                                        'v360-shared-agenda-poster-context-script','v500-meeting-series-js')]:
            continue
        if body==before['v725-meeting-workspace']:
            start=body.index('const renderPoster=window.renderPosterGenerator;')
            end=body.index('const renderAgenda=window.renderCommunityAgendaRecord;')
            assert body[:start]+'window.hdgPosterHooks.meeting=refreshPosterEditor;\n'+body[end:]==after['v725-meeting-workspace']
            continue
        raise AssertionError('Changed protected script: '+name)
engine=after['v779-poster-engine']
definitions=Counter()
for body in existing:
    for name in re.findall(r'\bwindow\.(\w+)\s*=(?!=)|\bfunction\s+(\w+)\s*\(',body):
        fn=name[0] or name[1]
        if 'poster' in fn.lower():
            definitions[fn]+=1
    assert not re.search(r'\b(?:let|var|const)\s+\w+\s*=\s*window\.(\w*[Pp]oster\w*)\s*;[\s\S]*?window\.\1\s*=(?!=)',body)
required = re.findall(r'`(\w+)`',brief.split('**List C:')[1].split('- not poster,')[0])
for name in set(required):
    assert definitions[name]==1,(name,definitions[name])
duplicates={key:count for key,count in definitions.items() if count>1}
assert not duplicates, duplicates
print('Protected functions',len(protected),'entry names',len(set(required)),'legacy IDs removed',len(removed))
size=len(engine.encode())
print('Engine bytes excluding logos',size,'CSS bytes',len(after['v779-poster-engine-css'].encode()))
if size>120000:
    sys.exit('KPI 4: over 120 KB')
