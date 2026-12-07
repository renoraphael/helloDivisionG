#!/usr/bin/env python3
"""Build private v677 from the released v676 offline file."""
import argparse
import hashlib
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("source", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
if args.output.resolve() == args.source.resolve() or args.output.resolve().is_relative_to(root / "docs"):
    parser.error("Build into a separate private path.")
data = args.source.read_bytes()
if hashlib.sha256(data).hexdigest() != "ea34bca3bfabff5197b529d0a6b939d692a6d28409cf84905b3955c2b7dcc68d":
    parser.error("Expected the released v676 offline file.")
html = data.decode("utf-8")


def replace(old, new, count=1):
    global html
    if html.count(old) != count:
        raise ValueError(f"Expected {count} instances of {old[:90]}")
    html = html.replace(old, new)


replace("<title>Hello Division G! v676</title>", "<title>Hello Division G! v677</title>")
replace("function tliSemanticSlot(t){", r"""function supplementaryTliRound(t){
  if(t?.type !== 'Supplementary TLI') return '';
  if(t.round === 'tli1' || t.round === 'tli2') return t.round;
  const match=String(t.name||'').match(/\b(?:tli|cot|club\s+officer\s+training|round)\s*[-–—:#]?\s*([12])\b/i);
  return match?'tli'+match[1]:'';
}
function tliAttendancePersonKey(o){
  return String(o.clubNumber||'').replace(/^0+/,'')+'|'+(normalized(o.memberId)||normalized(o.name));
}
function tliOfficerRoundCredit(o, field){
  if(o[field] === true) return true;
  const key=tliAttendancePersonKey(o)+'|'+field;
  let credit=o[field]??null;
  for(const t of db.tlis||[]){
    if(supplementaryTliRound(t)!==field || t.status==='Cancelled') continue;
    const attended=t.officerAttendance?.[key];
    if(attended===true) return true;
    if(attended===false) credit=false;
  }
  return credit;
}
function tliSemanticSlot(t){
  if(supplementaryTliRound(t))return '';""")
replace("""    const matches=root.tlis.filter(t=>String(t?.id||'')===confirmed.id||tliSemanticSlot(t)===slot);""",
        """    const idHolder=root.tlis.find(t=>String(t?.id||'')===confirmed.id);
    if(slot==='supp-makassar'&&idHolder&&supplementaryTliRound(idHolder))continue;
    const matches=root.tlis.filter(t=>String(t?.id||'')===confirmed.id||tliSemanticSlot(t)===slot);""")
replace("exco.filter(o=>o.tli1===true||o.tli2===true)",
        "exco.filter(o=>tliOfficerRoundCredit(o,'tli1')===true||tliOfficerRoundCredit(o,'tli2')===true)")
replace("const round=f=>new Set(rows.filter(o=>o[f]===true).map(who));",
        "const round=f=>new Set(rows.filter(o=>tliOfficerRoundCredit(o,f)===true).map(who));")
for round_name in ("tli1", "tli2"):
    replace(f"tliFilterMatch(o.{round_name},", f"tliFilterMatch(tliOfficerRoundCredit(o,'{round_name}'),")
    replace(f"tliBadge(o.{round_name},o.id,'{round_name}')",
            f"tliBadge(tliOfficerRoundCredit(o,'{round_name}'),o.id,'{round_name}',o.{round_name})")
replace("function tliBadge(v,id,field){", "function tliBadge(v,id,field,manual=v){")
replace("""  return `<button type="button" class="badge inline-tli""",
        """  if(v===true&&manual!==true)return '<span class="badge inline-tli good" title="Edit this credit in supplementary session attendance">Attended</span>';
  return `<button type="button" class="badge inline-tli""")

replace("function roundOf(t){return fixedRound(t)||(t.round==='tli1'||t.round==='tli2'?t.round:'');}",
        "function roundOf(t){return fixedRound(t)||supplementaryTliRound(t)||(t.round==='tli1'||t.round==='tli2'?t.round:'');}")
replace("const personKey=o=>clubNo(o.clubNumber)+'|'+(norm(o.memberId)||norm(o.name));",
        "const personKey=tliAttendancePersonKey;")
replace("ppl.set(k,(ppl.get(k)||false)||o[field]===true);",
        "ppl.set(k,(ppl.get(k)||false)||tliOfficerRoundCredit(o,field)===true);")
replace("s.round||'',[['','Not counted toward TLI 1 or 2']",
        "(s.round==='none'?'none':roundOf(s)),[['','Choose a round'],['none','Not counted toward TLI 1 or 2']")
replace("d.__fixedRound=fr;", "d.__fixedRound=fr;d.__sessionAttendance=t?.officerAttendance||{};")
replace("function attRound(d){return d.__fixedRound||val('v663TRound');}",
        """function attRound(d){
 const round=d.__fixedRound||val('v663TRound');
 return round==='tli1'||round==='tli2'?round:'';
}""")
replace("for(const p of people){const k=p.key+'|'+round;if(!d.__att0.has(k))d.__att0.set(k,p.value);if(!d.__att.has(k))d.__att.set(k,p.value);d.__recs.set(k,p.recs);}",
        """const supplementary=val('v663TType')==='Supplementary TLI';
 for(const p of people){
  const k=p.key+'|'+round;
  const value=supplementary?(d.__sessionAttendance[k]??null):p.value;
  if(!d.__att0.has(k))d.__att0.set(k,value);
  if(!d.__att.has(k))d.__att.set(k,value);
  d.__recs.set(k,p.recs);
 }""")
replace("if(el.id==='v663TAreas'||el.id==='v663TRound'||el.id==='v663AttSearch'||el.id==='v663TName'||el.id==='v663TType')refresh();",
        """if(el.id==='v663TType'&&!d.__extraSnap()){
   d.__att.clear();d.__att0.clear();d.__recs.clear();
  }
  if(el.id==='v663TAreas'||el.id==='v663TRound'||el.id==='v663AttSearch'||el.id==='v663TName'||el.id==='v663TType')refresh();""")
replace(""" let changed=0;
 for(const [k,v] of d.__att){if(d.__att0.get(k)===v)continue;const recs=d.__recs.get(k)||[];const round=k.slice(k.lastIndexOf('|')+1);for(const o of recs)o[round]=v;changed++;}""",
        """ const supplementary=draft.type==='Supplementary TLI';
 if(t&&t.type!==draft.type&&d.__extraSnap())return invalid(d,'details','v663TType','Save the session type before editing attendance.');
 const selectedRound=attRound(d);
 const officerAttendance={...d.__sessionAttendance};
 let changed=0;
 for(const [k,v] of d.__att){
  if(d.__att0.get(k)===v||!k.endsWith('|'+selectedRound)||!d.__people.some(p=>p.key+'|'+selectedRound===k))continue;
  if(supplementary){
   if(v==null)delete officerAttendance[k];else officerAttendance[k]=v;
  }else{
   for(const o of d.__recs.get(k)||[])o[selectedRound]=v;
  }
  changed++;
 }
 if(supplementary&&changed){
  draft.officerAttendance=officerAttendance;
  const count=values=>Object.entries(values).filter(([key,value])=>value===true&&key.endsWith('|'+selectedRound)).length;
  if(draft.officers===count(d.__sessionAttendance))draft.officers=count(officerAttendance);
 }""")
replace("""${r?`<button type="button" class="btn ghost" onclick="v663OpenTli('${H(t.id)}','attendance')">Attendance</button>`:''}""",
        """${t.status!=='Cancelled'?`<button type="button" class="btn ghost" onclick="v663OpenTli('${H(t.id)}','attendance')">Attendance</button>`:''}""")
replace("  if(t.round === 'tli1' || t.round === 'tli2') return t.round;",
        "  if(t.round === 'none') return '';\n  if(t.round === 'tli1' || t.round === 'tli2') return t.round;")
replace("if(supplementaryTliRound(t))return '';",
        "if(t?.type==='Supplementary TLI'&&(t.round==='tli1'||t.round==='tli2'||supplementaryTliRound({...t,round:''})))return '';")
replace("if(slot==='supp-makassar'&&idHolder&&supplementaryTliRound(idHolder))continue;",
        "if(slot==='supp-makassar'&&idHolder&&tliSemanticSlot(idHolder)==='')continue;")

out = html.encode("utf-8")
args.output.write_bytes(out)
print(f"v677 written {hashlib.sha256(out).hexdigest()}")
