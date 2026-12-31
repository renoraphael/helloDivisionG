"""Replace the poster engine in a private v778 build, without embedding its assets in Git."""
import re
import sys
from pathlib import Path

source, output = map(Path, sys.argv[1:])
if source.resolve() == output.resolve():
    raise ValueError('Use a different output path')
assets = Path(__file__).with_name('v779')
html = source.read_text()


def swap(old, new):
    global html
    assert old and html.count(old) == 1, old[:80]
    html = html.replace(old, new)


def remove(old):
    swap(old, '')


def block(name, tag='script'):
    found, = re.findall(fr'<{tag} id="{name}"[^>]*>.*?</{tag}>', html, re.S)
    return found


def body(name):
    return block(name).split('>', 1)[1].rsplit('</script>', 1)[0]


def replace(name, code):
    swap(body(name), code)


def between(text, start, end):
    pos = text.index(start)
    return text[pos:text.index(end, pos)]


swap('<title>Hello Division G! v778</title>', '<title>Hello Division G! v779</title>')
if '__HDG_APP_RELEASE__=' in html:
    for suffix in ('.html', ''):
        name, = re.findall(r"""['"]v778-community""" + re.escape(suffix) + """['"]""", html)
        swap(name, name.replace('778', '779'))

# Retain the scoped Community dispatcher and IG lifecycle at their original position.
ig = 'v321-ig-poster-lifecycle-fix'
swap(block(ig), '<script id="v779-ig-lifecycle">' + body(ig) + '</script>')
legacy = 'v346-poster-generator-script'
replace(legacy, '\n(function(){\n  ' + body(legacy)[body(legacy).index('window.exportIgSchedulePng='):])
# v356 contains only the two parser functions, including their poster metadata.
assert 'window.agendaMeetingFromWhatsApp=' in body('v356-partial-whatsapp-poster-link-script')
context = 'v360-shared-agenda-poster-context-script'
old = body(context)
replace(context, old[:old.index('  function posterState()')] +
        between(old, '  function setContext(', '  function refreshLinkUI(') + """
  function refreshLinkUI(){window.hdgPosterHooks?.refreshLink?.();}
  window.hdgMeetingContext={ctx,setContext,agendaRecord,agendaCurrentExact,
    busy:()=>syncing,setBusy:value=>{syncing=value;}};
""" + between(old, '  const baseAgendaSelect=', '  const basePosterClub=') + '})();\n')
series = 'v500-meeting-series-js'
old = body(series)
replace(series, old[:old.index(' const cfg=')] +
        between(old, ' function splitLoc(', ' function time24(') +
        between(old, ' function seriesOf(', ' window.posterSeriesActiveV501=') +
        ' window.hdgMeetingSeries={seriesOf,dname,SV,splitLoc,prof,clubById};\n' +
        old[old.index(' /* ---------- agenda ---------- */'):])
# Replace the two outer decorators with explicit hooks.
swap(between(html, 'const renderPoster=window.renderPosterGenerator;', 'const renderAgenda=window.renderCommunityAgendaRecord;'),
     'window.hdgPosterHooks.meeting=refreshPosterEditor;\n')
swap('  const render=window.renderPosterGenerator;\n  window.renderPosterGenerator=function(force){',
     '  window.hdgPosterHooks.member=member;window.hdgPosterHooks.refresh=refresh;\n  window.hdgPosterHooks.route=function(force){')
swap(between(html, '      const result=render.apply(this,arguments);\n      refresh();', '  new MutationObserver(route).observe(screen,'),
     '      return true;\n    }\n    return false;\n  };\n')

logos = between(body('v494-logo-js'), 'window.TM_LOGOS_V494=', '(function(){')
history = between(body('v504-poster-history'), 'const H=[', ' const norm=').split('=', 1)[1].strip().rstrip(';')
engine = (assets / 'poster-engine.js').read_text()
assert engine.count('/* PRIVATE_HISTORY */[]') == 1
engine = engine.replace('/* PRIVATE_HISTORY */[]', history)
swap(block('v514-picture-import'), '<script id="v779-poster-assets">' + logos +
     '</script>\n<script id="v779-poster-engine">\n' + engine + '</script>')
for name in """
v355-poster-automation-script v357-live-poster-preview-script v359-poster-runtime-repair-script
v393-transparent-poster-logo-migration v393-club-poster-quick-setup-script
v394-capture-actual-poster-preview v395-poster-vector-logo-and-compact-interaction
v483-poster-engine v485-poster-panels-js v504-poster-history v513-poster-purpose
v504-fee-note-fix v493-reg-style-js v494-logo-js v495-member-photos-js
v498-club-brand-js v503-minimal-style-js v512-theme-picture-js v641-stc-online-fee
""".split():
    remove(block(name))
for name in """
v346-poster-generator-style v355-poster-automation-style v356-poster-source-link-style
v357-live-poster-preview-style v358-poster-preview-render-fix-style v360-agenda-poster-link-style
v365-poster-background-style v460-poster-live-designs v321-ig-poster-visibility-fix
v362-poster-premium-preview-style v393-club-poster-quick-setup v395-poster-control-hub-style
v483-poster-styles
""".split():
    remove(block(name, 'style'))
swap(block('v485-poster-panels', 'style'),
     '<style id="v779-poster-engine-css">\n' + (assets / 'poster-engine.css').read_text() + '</style>')
output.write_text(html)
