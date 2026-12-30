"""Build v762 from private combined v760/v761 inputs or a standalone v759 review base."""
import sys, hashlib
from pathlib import Path
src,out=map(Path,sys.argv[1:])
parts=Path(__file__).resolve().parent/'v762'
allowed={'565dd9266d32a80f19fc89bc6a92e479e91bd53a44b68b7ff9e202402d791056',
 'ce09835878b15782ad78fcf01ad1f8c9b8c3c35d43315042f3e0c830e1d7ddfd',
 '686c1db072093bfc2d5e2fafb818e6f3acc08803189f78a5c6b5710f1c1922fa',
 '0289b85424e663c99b36921b63b45db97737bea04f51c7c302fd411702b9de31'}
raw=src.read_bytes()
if hashlib.sha256(raw).hexdigest() not in allowed or src.resolve()==out.resolve() or parts.parents[2] in out.resolve().parents:
    sys.exit('Expected a verified private input and a separate private output')
s=raw.decode()
def part(name):return (parts/name).read_text()
def cut(a,b,repl=''):
    global s
    i=s.index(a);j=s.index(b,i+len(a));s=s[:i]+repl+s[j:]
def change(a,b):
    global s
    assert s.count(a)==1,a
    s=s.replace(a,b)
cut('<section id="ig-schedule" class="tab"', '<div class="ballot-demo-overlay" id="guestBallotDemoOverlay"',part('calendar.html'))
cut('<style id="v669-date-stepper-style">','<script id="v670-whatsapp-parser-fixes">')
cut('<style id="v381-ig-calendar-redesign-style">','<script id="v381-ig-calendar-redesign-script">')
a=s.index('<style id="v391-ig-standard-multiselect-style">')
s=s[:a]+s[s.index('</script>',a)+len('</script>'):]
cut('  function renderStylePickerV428(){','  function update(fn){fn();state.page=0;paint();}',part('calendar.js')+'\n')
change('  function collect(){\n    const [from,to]=dates()', '  function available762(){\n    const [from,to]=dates()')
change('  function generatedSvg(rows,page,total){if(state.preset!==\'modern\')',part('art.js')+'\n'+"\n  function original762(rows,page,total){if(state.preset!=='original')")
change('function visualPreset(){return VISUAL_PRESETS[state.preset]||VISUAL_PRESETS.design2;}',"""function visualPreset(){
    if(!designs[state.preset])return VISUAL_PRESETS[state.preset]||VISUAL_PRESETS.design2;
    const light=state.preset==='editorial',blue=state.preset==='midnight',mosaic=state.preset==='mosaic';
    return {...VISUAL_PRESETS[blue?'design3':'design4'],name:designs[state.preset],strongHeader:!light,
     bg:light?'#f6f1e7':blue?'#0b1e3d':mosaic?'#004165':'#571c2d',ink:light?'#102e45':'#ffffff',
     card:light?'#e8e1d4':blue?'#163658':mosaic?'#772432':'#783045',kicker:light?'#772432':'#F2DF74',
     muted:light?'#425979':'#e3e9ee',inactive:light?'#dcd5c9':'#20324b',tile:light?'#004165':'#103956'};
  }""")
change("state.preset=['modern','design2','design3','design4'].includes(preset)?preset:'modern';","state.preset=Object.hasOwn(designs,preset)||Object.hasOwn(earlier,preset)?preset:'modern';")
change("start.toISOString().slice(0,7):iso(start)","iso(start).slice(0,7):iso(start)")
change("function pages(){const rows=collect();if(state.mode==='calendar')","function pages(rows=collect()){if(state.mode==='calendar')")
change("function caption(){\n    const rows=collect(),[start,end]=dates();","function caption(rows=collect()){\n    const [start,end]=dates();")
change("area:areaOf(c),location:String(series.location","area:areaOf(c),city:c.city,location:String(series.location")
change("title,location:String(x.venue||[x.city,x.island]", "title,city:x.city||c?.city,mode:x.mode,location:String(x.venue||[x.city,x.island]")
for prop in ('name','title'):
    anchor="title:String(x."+prop+"||"
    i=s.index(anchor,s.index('function available762(){'))
    s=s[:i]+"city:x.city,mode:x.mode,"+s[i:]
change("const heading=`${title} · ${period}`;", "const heading=`${title} · ${period} · ${rows.length} ${rows.length===1?'event':'events'}`;")
change("const span=start.toLocaleDateString('en-US',{month:'short',day:'numeric'})+' – '+end.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});","const span=start.toLocaleDateString('en-GB',{day:'numeric',month:'short'})+' – '+end.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});")
change("const rows=entries.filter(r=>!(r.kind==='meeting'&&officialOverrides.has", """for(const x of (db.database?.specialMeetings||[])){
      if(x.clubNumber&&!x.communityEvent&&/^cancel+ed$/i.test(x.status||''))officialOverrides.add(norm(x.clubNumber)+'|'+stamp(x.date));
    }
    const rows=entries.filter(r=>!(r.kind==='meeting'&&officialOverrides.has""")
change("async function igSvgToPngBlob(svgText,width,height){",part('png.js')+"\nasync function igSvgToPngBlob(svgText,width,height){")
change("c.toBlob(b=>b?resolve(b):reject(new Error('PNG export failed')),'image/png',1)", "c.toBlob(b=>{try{resolve(b?.size?b:igBackupPng762(c))}catch(e){reject(e)}},'image/png',1)")
s=s.replace('Hello Division G! · Integration test','Hello Division G! v762').replace('Hello Division G! v759','Hello Division G! v762').replace('v761-community','v762-community').replace('v759-community','v762-community')
i=s.rindex('</body>')
s=s[:i]+'<style id="calendar762">'+part('calendar.css')+'</style>\n'+s[i:]
out.write_bytes(s.encode())
print(out,hashlib.sha256(out.read_bytes()).hexdigest())
