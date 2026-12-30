"""Build v761 from the v759 offline or pre-speed community file. Keep output private."""
import sys,hashlib
from pathlib import Path
src,out=map(Path,sys.argv[1:])
parts=Path(__file__).resolve().parent/'v761'
known={'686c1db072093bfc2d5e2fafb818e6f3acc08803189f78a5c6b5710f1c1922fa',
       '0289b85424e663c99b36921b63b45db97737bea04f51c7c302fd411702b9de31'}
raw=src.read_bytes()
if hashlib.sha256(raw).hexdigest() not in known or out.resolve()==src.resolve() or parts.parents[2] in out.resolve().parents:
    sys.exit('Use the approved v759 input and a private output outside this repository')
s=raw.decode()
def cut(a,b,v=''):
    global s
    i=s.index(a);j=s.index(b,i+len(a));s=s[:i]+v+s[j:]
def swap(a,b):
    global s
    assert s.count(a)==1,(a[:60],s.count(a))
    s=s.replace(a,b)
cut('<section id="tli" class="tab"','<section id="contests"',(parts/'training.html').read_text())
cut("$('tliForm').addEventListener('submit'", "$('contestForm').addEventListener('submit'")
cut('function tliSessionCard(t)', 'function resetTliEditor()', 'function renderTlis(){window.draw761?.()}\n')
cut(" {tab:'tli',hero:", " {tab:'contests',hero:")
cut(' const heroCopy=document.querySelector(\'#tli', " const me=$i('memberEditor')")
cut('<style id="v702-tli-compact-style">','<script id="v702-tli-compact">')
# The slide deck calls the same two-round credit helper as the retired v702 screen.
i=s.index('const NEED=4;',s.index('<script id="v702-tli-compact">'))
j=s.index('const needs=r=>',i)
credit=s[i:j]
assert 'window.__v728Tli=' in credit
cut('<script id="v702-tli-compact">','</script>','<script id="v761-slide-credit">(()=>{\n'+credit+'})();')
cut('/* v726: each TLI round','/* v726: Saved meetings')
cut('function tliCard(t,next)', '/* ---------- Contest schedule', (parts/'training.js').read_text()+'\n')
swap('window.renderTlis=renderTlisV663;', 'window.draw761=renderTlisV663;')
swap('function tliRoundOf(t){','window.round761=tliRoundOf;\nfunction tliRoundOf(t){')
swap("  F.sec('Results',numField715('v663TReg'", "  planning761(s)+F.sec('Results',numField715('v663TReg'")
swap(" const island=region716(draft.city);", " if(!read761(d,draft,t))return;\n const island=region716(draft.city);")
swap(" const fr=fixedRound(s),d=makeDialog('v663Editor');if(!canSwitch(d))return;", """ const fr=fixedRound(s),d=makeDialog('v663Editor');if(!canSwitch(d))return;
 if(t)focus761(t);
""")
swap(" if($i('v663TRound'))draft.round", " if(val('island761').trim()!==String(t?.island||''))draft.island=val('island761').trim();\n if($i('v663TRound'))draft.round")
swap(" if(idx>=0)db.tlis[idx]=item;else db.tlis.push(item);\n try{reconcileTliDatabaseV252();}", " if(idx>=0)db.tlis[idx]=item;else db.tlis.push(item);\n focus761(item);\n try{reconcileTliDatabaseV252();}")
s=s.replace('Hello Division G! v759','Hello Division G! v761').replace('v759-community','v761-community')
end=s.rindex('</body>')
s=s[:end]+'<style id="v761-training">'+(parts/'training.css').read_text()+'</style>\n'+s[end:]
cut('/* v252 — rebuilt TLI Training Center */','</style>')
cut('/* TLI: lift legacy micro labels','/* Agenda editor: retain density')
cut('@media (min-width:1100px){#tliKpis','.v663-head-row{')
swap('const open=[...PANELS.values()].filter(d=>d.__isOpen);',"const open=[...PANELS.values()].filter(d=>d.__isOpen&&d.parentElement?.id!=='edit761');")

swap(" place(d,findAnchor(trig));\n d.hidden=false;", """ if(d.querySelector('#island761')){
  let sheet=$i('edit761');
  if(!sheet){
   sheet=document.createElement('dialog');sheet.id='edit761';sheet.setAttribute('aria-labelledby','v663EditorTitle');document.body.append(sheet);
   sheet.oncancel=e=>{e.preventDefault();tryClose(d)};
  }
  unplace(d);sheet.append(d);if(!sheet.open)sheet.showModal();sheet.scrollTop=0;
 }else place(d,findAnchor(trig));
 d.hidden=false;""")
swap('d.close=()=>{d.__isOpen=false;', "d.close=()=>{if(d.parentElement?.id==='edit761')d.parentElement.close();d.__isOpen=false;")
out.write_bytes(s.encode())
print(out,hashlib.sha256(out.read_bytes()).hexdigest())
