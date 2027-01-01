"""Build the v780 integration preview only. The v781 source comparison is still required."""
from pathlib import Path
import re
import sys

PURE = ('v491-education-parser', 'v531-pathway-from-project', 'v532-project-from-code',
        'v578-roster-theme-description', 'v670-whatsapp-parser-fixes')
PENDING = ('v500-meeting-series-js', 'v582-education-tracking',
           'v593-stc-parser-and-timing-autosave', 'v634-elective-level-parse')
# Leave shared credential, pathway, project, date and quotation helpers in their original scope.
REGIONS = (
    ('function agendaStripWhatsAppFormatting(', 'function agendaNormalizeSpeechTime('),
    ('function agendaDetectWhatsAppClubName(', '/* v606: one reader'),
    ('function agendaWhatsAppPerson(', 'function agendaNormalizePathwayName('),
    ('function agendaParseWhatsAppMeetingStart(', 'function agendaQuotedThemeSubtitleV463('),
    ('function agendaMeetingFromWhatsApp(', 'function agendaSaveParsedRecords('),
)


def script(html, name):
    found, = re.findall(fr'<script id="{re.escape(name)}">.*?</script>', html, re.S)
    return found


def region(source, first, last):
    assert source.count(first) == 1, first
    pos = source.index(first)
    return source[pos:source.index(last, pos)]


def build(html):
    def swap(old, new):
        nonlocal html
        assert old and html.count(old) == 1, old[:72]
        html = html.replace(old, new)

    def remove(old):
        swap(old, '')

    swap('<title>Hello Division G! v780</title>', '<title>Hello Division G! v782</title>')
    if '__HDG_APP_RELEASE__=' in html:
        for suffix in ('.html', ''):
            token, = re.findall(r"""['"]v780-community""" + re.escape(suffix) + """['"]""", html)
            swap(token, token.replace('780', '782'))

    for markers in REGIONS:
        remove(region(html, *markers))
    for key in PURE:
        remove(script(html, key))

    # The v356 block contains only the old detector and parser. Use its slot for the module.
    source = (Path(__file__).with_name('v782') / 'whatsapp-parser.js').read_text()
    swap(script(html, 'v356-partial-whatsapp-poster-link-script'),
         '<script id="v782-whatsapp-parser">\n' + source + '</script>')
    duration = script(html, 'v584-series-durations')
    remove(region(duration, ' const parse=window.agendaMeetingFromWhatsApp;', ' function init()'))
    return html


if __name__ == '__main__':
    source, target = map(Path, sys.argv[1:])
    if source.resolve() == target.resolve():
        raise ValueError('Input must remain read-only')
    target.write_text(build(source.read_text()))
