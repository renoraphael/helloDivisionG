"""Build private v722 from a verified v721 file.

v722: club performance card polish, "renewed until" wording instead of "secured", members tiles open on click."""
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
    'ae4e87bb7a1bb9724ea18fd6486b63eea77a0088e349c1c51cf363381c950a97',  # offline
    'a3dbd176103af723a53141230e657a6bca1344ebf4c7cd39923c6d6039db300f',  # community
    'b6aff6e7a146889b6c5ed0b30e5ad8ca39952f5edc0a819bc47afcfd8c464b7c',  # member
}:
    parser.error('Expected a verified v721 build')
html = data.decode()

def swap(old, new, label, count=1):
    global html
    assert html.count(old) == count, (label, html.count(old))
    html = html.replace(old, new)

# the members tiles never reacted to a click: an old build rename left the click handler looking for another attribute
swap("closest('[data-v698-members]')", "closest('[data-v694-members]')", 'members tile click')
# DCP is the fourth clickable tile: same hover, pointer and hint line as the other three
swap("""else if(L.startsWith('dcp'))tone(el,'gold','trophy');""",
     """else if(L.startsWith('dcp')){tone(el,'gold','trophy');if(el.hasAttribute('data-dcp-detail')){el.classList.add('v694-go');el.insertAdjacentHTML('beforeend','<em class="v694-more" aria-hidden="true">See goals ›</em>');}}""", 'dcp tile affordance')

# label matching that reads the old wording
swap("if(L.startsWith('mar 27')||L.startsWith('mar 2027')){", "if(L.startsWith('renewed until mar')){", 'drill-down match')
swap("L.startsWith('mar 27')", "L.startsWith('renewed until mar')", 'tile match mar', 2)
swap("L.startsWith('sep 27')", "L.startsWith('renewed until sep')", 'tile match sep', 2)
swap("|mar 27 secured|mar 2027 secured|", "|renewed until mar 2027|", 'kpi match')

def word(old, new):
    global html
    n = html.count(old)
    assert n > 0, ('wording missing', old)
    html = html.replace(old, new)

for old, new in [
    ('Good-standing clubs and Mar 2027 secured renewal', 'Good-standing clubs and renewals until Mar 2027'),
    ('Mar 2027 secured membership, and current', 'membership renewed until Mar 2027, and current'),
    ('Mar / Sep secured renewal and TLI', 'renewals until Mar / Sep and TLI'),
    ('Mar 2027 secured override', 'Renewed until Mar 2027 (override)'),
    ("['Mar 27 secured',", "['Renewed until Mar 2027',"),
    ('<span>Mar secured</span>', '<span title="Renewed until Mar 2027">Renewed to Mar 27</span>'),
    ('<span>Renewal secured</span>', '<span>Renewed</span>'),
    ('% of July base secured to Mar 2027', '% of July base renewed until Mar 2027'),
    ("'8+ secured'", "'8+ renewed'"),
    ('/8 secured`', '/8 renewed`'),
    ("label:'Mar 27 secured'", "label:'Renewed until Mar 2027'"),
    ('${totalSecured}/${totalBase} secured`', '${totalSecured}/${totalBase} renewed`'),
    ('<span>Mar 27 secured</span>', '<span>Renewed until Mar 2027</span>'),
    ('<span>Sep 27 secured</span>', '<span>Renewed until Sep 2027</span>'),
    ('secured to Mar 2027.`', 'renewed until Mar 2027.`'),
    ('/${n(c.baseMembers)} secured. Current club', '/${n(c.baseMembers)} renewed. Current club'),
    ('Mar 27 secured: ', 'Renewed until Mar 2027: '),
    ('<span>Mar 2027 secured</span>', '<span>Renewed until Mar 2027</span>'),
    ('<span>Sep 2027 secured</span>', '<span>Renewed until Sep 2027</span>'),
    ("title:'Mar 2027 secured'", "title:'Renewed until Mar 2027'"),
    ("title:'Sep 2027 secured'", "title:'Renewed until Sep 2027'"),
    ('% of base secured`', '% of base renewed`'),
    ("title:'8+ secured to Sep 2027'", "title:'8+ renewed until Sep 2027'"),
    ('</strong> secured (', '</strong> renewed ('),
    ('<th>Mar 27 Secured</th>', '<th title="Renewed until Mar 2027">Renewed to Mar 27</th>'),
    ('<th>Sep 27 Secured</th>', '<th title="Renewed until Sep 2027">Renewed to Sep 27</th>'),
    ('MAR 2027 SECURED', 'RENEWED UNTIL MAR 2027'),
    ('SEP 2027 SECURED', 'RENEWED UNTIL SEP 2027'),
    ('8+ SECURED TO SEP 2027', '8+ RENEWED UNTIL SEP 2027'),
    ('8+ SECURED TO SEP 27', '8+ RENEWED TO SEP 27'),
    ("label:'Mar 2027 secured'", "label:'Renewed until Mar 2027'"),
    ("label:'Sep 2027 secured'", "label:'Renewed until Sep 2027'"),
    ("label:'8+ secured to Sep 2027'", "label:'8+ renewed until Sep 2027'"),
    ('Renewal secured by area', 'Renewals by area'),
    ('Lowest Mar 2027 secured rates', 'Lowest renewal rates until Mar 2027'),
    ("'MAR 27 SECURED'", "'RENEWED TO MAR 27'"),
    ("'SEP 27 SECURED'", "'RENEWED TO SEP 27'"),
    ('Secured renewal position for Area clubs', 'Renewal position for Area clubs'),
    ('Membership movement, secured renewals and April readiness', 'Membership movement, renewals and April readiness'),
    ('${rp.secured}/${rp.base} secured · DCP', '${rp.secured}/${rp.base} renewed · DCP'),
    ('`Area ${u.area} secured renewal position`', '`Area ${u.area} renewal position`'),
    ('Mar / Sep secured and April readiness', 'renewals to Mar / Sep and April readiness'),
    ('RENEWAL SECURED BY AREA', 'RENEWALS BY AREA'),
    ('Two weakest Mar 2027 secured rates', 'Two weakest renewal rates until Mar 2027'),
    ('${rp.rate}% secured · ', '${rp.rate}% renewed · '),
    ('<span>8+ secured to Sep 2027</span>', '<span>8+ renewed until Sep 2027</span>'),
    ('Mar / Sep secured membership and clubs already', 'Memberships renewed until Mar / Sep, and clubs already'),
    ('<th>Mar 2027 secured</th><th>Sep 2027 secured</th><th>8+ secured to Sep 2027</th>', '<th>Renewed until Mar 2027</th><th>Renewed until Sep 2027</th><th>8+ renewed until Sep 2027</th>'),
    ('${r.sepSecured}/${r.base} secured to Sep 27', '${r.sepSecured}/${r.base} renewed to Sep 27'),
    ("+x.rp.base+' secured ('", "+x.rp.base+' renewed ('"),
    ('fully secured Mar 2027 renewal', 'fully renewed until Mar 2027'),
    ('already secured to Mar 2027', 'already renewed until Mar 2027'),
    ("['Mar 2027 secured',d.mar", "['Renewed until Mar 2027',d.mar"),
    ('Override the secured count for Mar 2027', 'Override the renewed count until Mar 2027'),
    ("['Secured for Mar 2027',", "['Renewed until Mar 2027',"),
    ('Clubs · secured / 1 July', 'Clubs · renewed / 1 July'),
    ('${c.name} · Sep 27 secured`', '${c.name} · Renewed until Sep 2027`'),
    ('${c.name} · Mar 27 secured`', '${c.name} · Renewed until Mar 2027`'),
    ('members secured to March 2027', 'members renewed until March 2027'),
]:
    word(old, new)

close = html.rfind('</body>')
assert close > 0
html = html[:close] + '<style id="v722-profile-style">\n' + (patches/'v722'/'profile.css').read_text() + '</style>\n<script id="v722-performance-card">/* v722: renewal wording, plain standing row, working members tiles */</script>\n' + html[close:]

# Only the visible build names; ids such as v698-member-profile are unrelated and stay as they are.
for name in ('Hello Division G! v721','v721-community','v721-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v721','v722'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
