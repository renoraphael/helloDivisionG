"""Usage: python3 parser_engine_lint.py BASE781.html RESULT782.html.
Compare all bytes outside the approved edits, including inline handlers and helper code.
"""
import hashlib
import re
import sys
from pathlib import Path

PURE = ('v491-education-parser', 'v531-pathway-from-project', 'v532-project-from-code',
        'v578-roster-theme-description', 'v670-whatsapp-parser-fixes')
# v781 moved the rest of v500, v593 and v634 to its agenda engine.
ONLY = ('v356-partial-whatsapp-poster-link-script', 'agenda-series-parser',
        'v593-stc-parser-and-timing-autosave', 'v634-elective-level-parse')
BASE = (
    ('agendaStripWhatsAppFormatting', 'function agendaNormalizeSpeechTime('),
    ('agendaDetectWhatsAppClubName', '/* v606: one reader'),
    ('agendaWhatsAppPerson', 'function agendaNormalizePathwayName('),
    ('agendaParseWhatsAppMeetingStart', 'function agendaQuotedThemeSubtitleV463('),
    ('agendaMeetingFromWhatsApp', 'function agendaSaveParsedRecords('),
)


def script(text, key):
    block, = re.findall(fr'<script id="{key}">.*?</script>', text, re.S)
    return block


def digest(text):
    return hashlib.sha256(text.encode()).hexdigest()


def check(old, new):
    module = script(new, 'v782-whatsapp-parser')
    source = module.split('>', 1)[1].removesuffix('</script>').lstrip('\n')
    assert source == (Path(__file__).parents[1] / 'app-patches/v782/whatsapp-parser.js').read_text()
    removed = []
    names = []
    for start, end in BASE:
        start = 'function ' + start + '('
        i = old.index(start)
        chunk = old[i:old.index(end, i)]
        names.extend(re.findall(r'function (agenda\w+)\(', chunk))
        removed.append(chunk)
    assert len(set(names)) == len(names) == 13
    for key in PURE + ONLY:
        block = script(old, key)
        assert 'agendaMeetingFromWhatsApp' in block
        assert f'id="{key}"' not in new
        removed.append(block)
    for key, stop in [('v582-education-tracking', ' const deck='),
                      ('v584-series-durations', ' function init()')]:
        block = script(old, key)
        parser = block[block.index(' const parse=window.agendaMeetingFromWhatsApp;'):block.index(stop)]
        assert parser.count('window.agendaMeetingFromWhatsApp') == 2
        assert block.replace(parser, '') == script(new, key), key
        removed.append(parser)
    for piece in removed:
        assert old.count(piece) == 1
        old = old.replace(piece, '')
    for name in names:
        declaration = rf'\bfunction\s+{name}\s*\('
        assert len(re.findall(declaration, source)) == len(re.findall(declaration, new)) == 1, name
        assert not re.search(rf'\b{name}\s*=(?!=)', new), name
    helpers = {'agendaParseEducationV491': 'parseEdu', 'agendaPathwayFromProjectV531': 'infer',
               'agendaResolveProjectV532': 'resolve'}
    for key, local in helpers.items():
        assert len(re.findall(rf'\bfunction\s+{local}\s*\(', source)) == 1, key
        assert new.count(key) == source.count(f'{key}:{local}') == 1, key
    for name in ['agendaMeetingFromWhatsApp', 'agendaLooksLikeWhatsApp']:
        assert not re.search(rf'=\s*(?:window\.)?{name}\s*[;,]', new)
    remainder = new.replace(module, '').replace('<title>Hello Division G! v782</title>',
                                               '<title>Hello Division G! v781</title>')
    if '__HDG_APP_RELEASE__=' in old:
        assert remainder.count('v782-community') == 2
        remainder = remainder.replace('v782-community', 'v781-community')
    assert digest(old) == digest(remainder) and old == remainder, 'Unapproved change'
    print('All other source identical, SHA256', digest(old))
    print('13 definitions, no wraps. Removed bytes including script tags:',
          sum(len(piece.encode()) for piece in removed), 'Module JS bytes:', len(source.encode()))


if __name__ == '__main__':
    check(*(Path(p).read_bytes().decode() for p in sys.argv[1:]))
