#!/usr/bin/env python3
"""Build private v678 from the verified v677 offline file."""
import argparse
import hashlib
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("source", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
patches = Path(__file__).resolve().parent
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(patches.parent.parent / "docs"):
    parser.error("Build into a separate private path.")
source = args.source.read_bytes()
if hashlib.sha256(source).hexdigest() != "5e747131d99068e409206248819932e8612637fe3c4ae1a74d106540d6c1f0de":
    parser.error("Expected the verified v677 offline file.")
html = source.decode("utf-8")


def replace(old, new):
    global html
    if html.count(old) != 1:
        raise ValueError(f"Expected exactly one instance of {old[:90]}")
    html = html.replace(old, new)


assets = patches / "v678"
fields = (assets / "session-fields.js").read_text()
localities = (assets / "district87-localities.json").read_text().strip()
style = (assets / "session-fields.css").read_text()
replace("<title>Hello Division G! v677</title>", "<title>Hello Division G! v678</title>")
replace('<script id="v663-event-editors">', f'<style id="v678-tli-fields">{style}</style>\n<script id="v663-event-editors">')
replace("function openTli(id,tab){", f"const tliDistrictLocalities = {localities};\n{fields}\nfunction openTli(id,tab){{")
replace("""F.text('v663TDate','Date',s.date,{type:'date'})+F.text('v663TStart','Starts',s.start,{type:'time'})+F.text('v663TEnd','Ends',s.end,{type:'time'})""",
        """tliDateField(s.date)+F.text('v663TStart','Starts',s.start,{ph:'12:00 or 1:30 PM'})+F.text('v663TEnd','Ends',s.end,{ph:'17:00 or 5:00 PM'})""")
replace("""F.text('v663TCity','City',s.city)+F.text('v663TIsland','Island / region',s.island)""",
        """tliCityField(s.city)""")
replace(" d.__att=new Map();d.__att0=new Map();d.__recs=new Map();",
        " bindTliCalendar(d);bindTliCity(d);\n d.__att=new Map();d.__att0=new Map();d.__recs=new Map();")
replace("island:val('v663TIsland').trim(),", "")
replace(" if(draft.end&&draft.start&&draft.end<draft.start)",
        """ for(const [key,id] of [['date','v663TDate'],['start','v663TStart'],['end','v663TEnd']]){
  const typed=draft[key].trim();
  const value=key==='date'?tliDateValue(typed):tliTimeValue(typed);
  if(typed&&!value)return invalid(d,'details',id,key==='date'
    ?'Enter a date as YYYY-MM-DD or choose one from the calendar.'
    :'Enter a time such as 14:30 or 2:30 PM.');
  draft[key]=value;
 }
 if(draft.end&&draft.start&&draft.end<draft.start)""")
result = html.encode("utf-8")
args.output.write_bytes(result)
print(f"v678 written {hashlib.sha256(result).hexdigest()}")
