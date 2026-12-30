"""Apply the input sheet template to desktop or community HTML."""
import re
import sys
from pathlib import Path

source, output = map(Path, sys.argv[1:])
assets = Path(__file__).with_name('v769')
html = source.read_text(encoding='utf-8')


def swap(old, new):
    global html
    assert html.count(old) == 1, old[:90]
    html = html.replace(old, new)


title, = re.findall(r'<title>Hello Division G! v76[678]</title>', html)
swap(title, '<title>Hello Division G! v769</title>')
if '__HDG_APP_RELEASE__=' in html:
    for suffix in ('.html', ''):
        name, = re.findall(r"""['"]v76[678]-community""" + re.escape(suffix) + """['"]""", html)
        swap(name, name[0] + 'v769-community' + suffix + name[-1])

js = (assets / 'sheets.js').read_text(encoding='utf-8')
css = (assets / 'sheets.css').read_text(encoding='utf-8')
css += '\n' + (assets / 'project-chips.css').read_text(encoding='utf-8')
closing, = re.findall(r'</body>\s*</html>\s*\Z', html)
swap(closing, f'<style id="sheets769">{css}</style>\n{closing}')
anchor = 'function open(o){\n make();if(!close())return false;'
swap(anchor, js + '\n' + anchor + '\n o=prepare769(o);')
swap(' enhance(o.form);\n cur.start=snapshot(o.form);',
     ' enhance(o.form);\n layout769(o);\n cur.start=snapshot(o.form);')
swap(' const c=cur;cur=null;\n if(c.home)', ''' const c=cur;cur=null;
 dlg.querySelector('.tabs769')?.remove();
 delete dlg.dataset.sheet;
 if(c.home)''')
swap(" form.querySelectorAll('select[data-seg]').forEach(segment);",
     """ if(dlg.dataset.sheet)choices769(form);
 form.querySelectorAll('select[data-seg]').forEach(segment);""")
swap("box.setAttribute('role','radiogroup');box.setAttribute('aria-label',nameOf(sel));",
     """box.setAttribute('role','radiogroup');box.setAttribute('aria-label',nameOf(sel));
 if(dlg.dataset.sheet){
  const area=sel.matches('#clubArea,#prospectArea');
  box.classList.toggle('areas769',area);
  box.querySelectorAll('button').forEach((b,i)=>{
   b.disabled=sel.disabled||opts[i].disabled;
   if(area&&/^G[1-4]$/.test(opts[i].value))b.style.setProperty('--edge','var(--ds-area-'+opts[i].value[1]+')');
  });
 }""")
# Keep photo permissions, validation, compression and persistence in the original closure.
start = html.index("  dlg=document.createElement('div');dlg.id='hdgPhotoDlg';")
end = html.index('  return dlg;', start)
swap(html[start:end], """  dlg=document.createElement('form');dlg.id='hdgPhotoDlg';
  dlg.innerHTML=`<section><h3 data-ic="role">Photo</h3>
   <label class="upload769"><span id="hdgPhotoPrev"></span>
   <input type="file" id="hdgPhotoFile" accept="image/png,image/jpeg,image/webp" aria-label="Choose a photo"></label>
   <p>A transparent PNG keeps its transparency. Other photos fill the circle.</p>
   <p id="hdgPhotoMsg" role="status" aria-live="polite"></p></section>`;
  dlg.querySelector('#hdgPhotoFile').onchange=onFile;
  dlg.onsubmit=e=>{e.preventDefault();save();};
""")
start = html.index('  build();opener=btn;pending=null;')
end = html.index(' /* decode in a canvas;', start)
swap(html[start:end], """  if(!canEditPhoto(btn.dataset.st,btn.dataset.sc)||!hdSheet.close())return;
  build();opener=btn;pending=null;
  target={name:btn.dataset.n,st:btn.dataset.st,sc:btn.dataset.sc};
  dlg.reset();msg('');preview();
  hdSheet.open({form:dlg,eyebrow:'Settings · Team',title:'Photo for '+target.name,
   sub:'PNG, JPG or WebP, up to 8 MB',saveLabel:'Save photo',focus:'#hdgPhotoFile',
   del:hdgLeaderPhoto(target.name)?()=>{if(confirm('Remove this photo?'))remove();}:null,
   delLabel:'Remove photo',closed:()=>{
    photoSave().disabled=false;target=null;pending=null;
    if(opener?.isConnected)opener.focus();
   }});
  photoSave().disabled=true;
 };
 const photoSave=()=>document.querySelector('#hdSheet [data-hds=save]');
 function close(){hdSheet.close(true);}
""")
swap("const f=e.target.files&&e.target.files[0];pending=null;dlg.querySelector('#hdgPhotoSave').disabled=true;",
     "const f=e.target.files?.[0],owner=target;pending=null;photoSave().disabled=true;")
swap('try{pending=await process(f);msg(', 'try{const photo=await process(f);if(target!==owner||e.target.files[0]!==f)return;pending=photo;msg(')
swap("dlg.querySelector('#hdgPhotoSave').disabled=false;", "photoSave().disabled=false;")
swap("catch(err){msg(err&&err.message?err.message:'That image could not be read.',true);}",
     "catch(err){if(target!==owner||e.target.files[0]!==f)return;msg(err?.message||'That image could not be read.',true);}")
swap("[...$('memberPathwayNames').options]", "[...$('memberPathwayNames').querySelectorAll('option')]")
output.write_text(html, encoding='utf-8')
