"""Build v741 from a verified v740 file (it already contains the photos and the flags): a new District Officer Training slide shows District 87 by country, before the divisions slide; the flags sit beside each country in its legend."""
import re
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

parser = ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('fabe930f7aed', '021c83352eeb', '81a924ae7bdf')  # offline, community, member (v740)
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v740 build')
html = data.decode()

def swap(old, new):
    global html
    assert html.count(old) == 1, (html.count(old), old[:100])
    html = html.replace(old, new)

# 1. The training deck's stand-alone map gets a "country" kind: the four countries in their own colours, with the same four callouts as the Community map (a little larger, since the slide is a projection)
swap("function trainingMapSvg(kind,vb){",
     """const countryCallouts=()=>{
 const k=1.25,lab=(x,y,ax,ay,t,s,col)=>{const p=d87Pill(col),w=(Math.max(t.length*17,s.length*11.5)+36)*k,h=(s?62:40)*k,bx=x-w/2;
  return `<line x1="${ax}" y1="${ay}" x2="${x}" y2="${y}" stroke="#4A5B70" stroke-width="${1.6*k}"/><circle cx="${ax}" cy="${ay}" r="${5*k}" fill="#fff" stroke="#4A5B70" stroke-width="${2*k}"/><rect x="${bx.toFixed(0)}" y="${(y-h/2).toFixed(0)}" width="${w.toFixed(0)}" height="${h}" rx="${10*k}" fill="${p.fill}" stroke="#fff" stroke-width="${2*k}"/>`+
   (s?`<text x="${x}" y="${y-5*k}" text-anchor="middle" font-size="${27*k}" font-weight="800" fill="${p.ink}">${t}</text><text x="${x}" y="${y+21*k}" text-anchor="middle" font-size="${19*k}" font-weight="600" fill="${p.ink}" fill-opacity=".85">${s}</text>`:`<text x="${x}" y="${y+9*k}" text-anchor="middle" font-size="${27*k}" font-weight="800" fill="${p.ink}">${t}</text>`);};
 return `<g font-family="-apple-system,Segoe UI,Roboto,sans-serif">${lab(1330,575,1150,430,'Indonesia','',D87_COL.ID)+lab(560,55,760,215,'Malaysia','Sarawak · Sabah · Labuan',D87_COL.MY)+lab(1130,45,858,128,'Brunei Darussalam','',D87_COL.BN)+lab(1520,752,1350,712,'Timor-Leste','Includes Oecusse',D87_COL.TL)}</g>`;
};
function trainingMapSvg(kind,vb){""")
swap(" if(kind==='division')fills=['M','J','K','G'].map(k=>path(", " if(kind==='country')fills=['ID','MY','BN','TL'].map(k=>path(D87_COL[k],g.cty[k])).join('');\n else if(kind==='division')fills=['M','J','K','G'].map(k=>path(")
swap('stroke-opacity=".6" stroke-width="1.3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;',
     'stroke-opacity=".6" stroke-width="1.3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>${kind===\'country\'?countryCallouts():\'\'}</svg>`;')

# 2. The flags leave the divisions slide (same line, taken out whole) and go on the new countries slide
m = re.search(r"\n out\[out\.length-1\]\.html\+=window\.__hdgFlags\?[^\n]*", html)
assert m and html.count(m.group(0)) == 1
flags_line = m.group(0)
html = html.replace(flags_line, '')

# 3. The new slide, right before the divisions slide
swap(" out.push(slide('District 87','District 87 has six divisions: D, G, J, K, M and S',",
     " /* 2. District 87 by country (new in v741) */\n"
     " out.push(slide('District 87','District 87 spans four countries',\n"
     "  `<div class=\"v732-center\">${mapImg('country',D87_FULL,1000,'District 87 by country')}</div><div class=\"v732-legend v741-legend\">${D87_LEGEND.country.map(([k,t,s,col])=>`<div class=\"v732-key\">${window.__hdgFlags&&window.__hdgFlags[{ID:'indonesia',MY:'malaysia',BN:'brunei',TL:'timor-leste'}[k]]?`<img class=\"v741-flag\" alt=\"${E(t)}\" src=\"${window.__hdgFlags[{ID:'indonesia',MY:'malaysia',BN:'brunei',TL:'timor-leste'}[k]]}\">`:''}<div><div class=\"v728-strong\">${E(t)}</div><div class=\"v728-dim\">${E(s)}</div></div><i class=\"v741-dot\" style=\"background:${col}\"></i></div>`).join('')}</div>`));"
     + "\n\n /* 3. District 87 by division */\n out.push(slide('District 87','District 87 has six divisions: D, G, J, K, M and S',")

# 4. Country legend in alphabetical order (Brunei Darussalam, Indonesia, Malaysia, Timor-Leste): the app's Countries map and the new slide both read this list
swap("country:[['ID','Indonesia','',D87_COL.ID],['MY','Malaysia','Sarawak · Sabah · Labuan',D87_COL.MY],['BN','Brunei Darussalam','',D87_COL.BN],['TL','Timor-Leste','Includes Oecusse',D87_COL.TL]],",
     "country:[['BN','Brunei Darussalam','',D87_COL.BN],['ID','Indonesia','',D87_COL.ID],['MY','Malaysia','Sarawak · Sabah · Labuan',D87_COL.MY],['TL','Timor-Leste','Includes Oecusse',D87_COL.TL]],")

# 5. Map callouts: pill filled with the country (or division) colour, text white or deep navy, whichever reads better (>= 4.5:1; a colour where neither does gets its fill darkened until white does)
i = html.index("function d87Label(x,y,ax,ay,title,sub,col){")
j = html.index("const D87_LEGEND={", i)
html = html[:i] + r"""function d87Lum(h){const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2];}
function d87Contrast(a,b){const x=d87Lum(a),y=d87Lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
function d87Pill(col){
  const NAVY='#0F1E3D',mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
  let fill=col,w=d87Contrast(fill,'#FFFFFF'),n=d87Contrast(fill,NAVY);
  if(Math.max(w,n)<4.5){for(let t=.04;t<=.6&&d87Contrast(fill,'#FFFFFF')<4.5;t+=.04)fill=mix(col,NAVY,t);return {fill,ink:'#FFFFFF'};}
  return {fill,ink:w>=n?'#FFFFFF':NAVY};
}
function d87Label(x,y,ax,ay,title,sub,col){
  const p=d87Pill(col),w=Math.max(title.replace('&amp;','&').length*17,sub.length*11.5)+36,h=sub?62:40,bx=x-w/2,cx=x;
  return `<line x1="${ax}" y1="${ay}" x2="${x}" y2="${y}" stroke="#4A5B70" stroke-width="1.6"/><circle cx="${ax}" cy="${ay}" r="5" fill="#fff" stroke="#4A5B70" stroke-width="2"/><rect x="${bx.toFixed(0)}" y="${(y-h/2).toFixed(0)}" width="${w.toFixed(0)}" height="${h}" rx="10" fill="${p.fill}" stroke="#fff" stroke-width="2"/>`+
    (sub?`<text x="${cx.toFixed(0)}" y="${y-5}" text-anchor="middle" font-size="27" font-weight="800" fill="${p.ink}">${title}</text><text x="${cx.toFixed(0)}" y="${y+21}" text-anchor="middle" font-size="19" font-weight="600" fill="${p.ink}" fill-opacity=".85">${sub}</text>`
      :`<text x="${cx.toFixed(0)}" y="${y+9}" text-anchor="middle" font-size="27" font-weight="800" fill="${p.ink}">${title}</text>`);
}
""" + html[j:]

close = html.rfind('</body>')
assert close > 0 and re.fullmatch(r'</body>\s*</html>\s*', html[close:])
html = html[:close] + '<style id="v741-countries-style">\n' + (here / 'v741' / 'countries.css').read_text() + '</style>\n' + html[close:]

for name in ('Hello Division G! v740', 'v740-community', 'v740-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v740', 'v741'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
