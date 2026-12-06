#!/usr/bin/env python3
"""Build the private v674 offline HTML from the approved v672 offline release."""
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
original = args.source.read_bytes()
if hashlib.sha256(original).hexdigest() != "be42e54013771ab2e8a42a9ccbfb874a720c68fedd54a96f35db19fcf7185bb4":
    parser.error("Expected the approved v672 offline file.")
html = original.decode("utf-8")


def replace(old, new, count=1):
    global html
    if html.count(old) != count:
        raise ValueError(f"Expected {count} instances of {old[:80]}")
    html = html.replace(old, new)


def replace_section(start, end, new):
    global html
    if html.count(start) != 1 or html.count(end) != 1:
        raise ValueError(f"Unexpected source anchors: {start}, {end}")
    first = html.index(start)
    last = html.index(end, first)
    html = html[:first] + new + html[last:]


baseline = (patches / "v674" / "district87-csp.json").read_text().strip()
csp = (patches / "v674" / "csp.js").read_text()
replace("<title>Hello Division G! v672</title>", "<title>Hello Division G! v674</title>")
replace_section("function clubCspRecognitionStatus(", "function clubOfficialRecognition(",
                f"const district87CspBaseline = {baseline};\n\n{csp}\n")
replace("const csp = cspStatus.ok;", "const csp = cspStatus.state === 'credited';")
replace("cspGrace:cspStatus.grace", "cspStatus")
replace("function clubOfficialRecognition(c){", """function clubOfficialRecognition(c, cspStatus = clubCspRecognitionStatus(c)){
  if(cspStatus.state === 'missed') return '';""")
replace("""    return rec.cspGrace ? 'CSP grace period for new charter club' : 'Award threshold currently met';""",
        """    return 'Award threshold currently met';""")
replace("""  const cspState = clubCspRecognitionStatus(c);
  if(!cspState.ok) missing.push('CSP missing');""",
        """  if(rec.cspStatus.state === 'missed') return 'Ineligible this year · CSP deadline missed';
  if(!rec.csp) missing.push(rec.cspStatus.label);""")
replace("""  const cspState=clubCspRecognitionStatus(c);
  if(!cspState.ok) return 'CSP required';""",
        """  if(rec.cspStatus.state === 'missed') return 'Ineligible this year · CSP deadline missed';
  if(!rec.csp) return rec.cspStatus.label;""")
for separator in (", ", ","):
    replace(f"rec.members>=20 ? 20 : Math.max(n(c.baseMembers)+3{separator}8)",
            "Math.min(20, Math.max(n(c.baseMembers)+3, 8))")

for function, end, clubs in (
    ("function areaRecognition(area)", "function divisionRecognition()", "clubs"),
    ("function divisionRecognition()", "function iconSVG(", "db.clubs"),
):
    first = html.index(function)
    last = html.index(end, first + len(function))
    section = html[first:last]
    old = f"const dist={clubs}.filter(c=>!!clubOfficialRecognition(c)).length;"
    if section.count(old) != 1 or section.count("base,paid,aprilReady,dist,") != 1:
        raise ValueError(f"Unexpected award logic in {function}")
    section = section.replace(old, f"const cspTotals=clubRecognitionTotals({clubs});\n  const {{dist}}=cspTotals;")
    section = section.replace("base,paid,aprilReady,dist,", "base,paid,aprilReady,...cspTotals,")
    section = section.replace("if(aprilReady<", "if(cspTotals.possibleDist<dNeed) priority=recognitionCspForecast(cspTotals,dNeed);\n  else if(aprilReady<")
    if clubs == "clubs":
        section = section.replace("round1Pct>=75 && round2Pct>=75",
                                  "Math.min(round1Count,round2Count)>=Math.ceil(base*.75)")
    html = html[:first] + section + html[last:]

replace("""<span>${esc(row.sub)}</span>""",
        """<span>${esc(row.sub)}${row.data.cspMissed?` · ${row.data.cspMissed} missed CSP deadline`:''}</span>""")
replace("""  // Forecast the latest known checkpoint among remaining official ingredients.""", """  const cspForecast=recognitionCspForecast(row.data,p.distTarget);
  if(cspForecast) return cspForecast;

  // Forecast the latest known checkpoint among remaining official ingredients.""")
replace_section("    if(!c.cspSubmitted){\n      const due=cspTaskDeadline(c);",
                "\n    if(!clubVisitCompleted(c,1)){", """    const cspStatus=clubCspRecognitionStatus(c);
    if(cspStatus.state === 'pending'){
      const due=cspStatus.deadline;
      tasks.push(autoTaskBase(
        `csp:${c.number}`,
        `${c.name}: confirm Club Success Plan credit`,
        `CSP due ${prettyDate(due)}. Check Club Central for submission and credit.`,
        taskDaysUntil(due)<=14?'high':'medium',due,'CSP','clubs',{area:c.area,clubNumber:c.number}
      ));
    }
""")
# The old task helper shared the same name. Keep only the program-year-based helper.
replace_section("function cspTaskDeadline(c){", "function taskTargetForArea()", "")
replace("""<div><span>CSP</span><strong>${c.cspSubmitted?'Submitted':'Not submitted'}</strong></div>""",
        """<div><span>CSP</span><strong>${esc(clubCspRecognitionStatus(c).label)}</strong></div>""")
replace("""<div><strong>${c.cspSubmitted?'Yes':'No'}</strong><span>CSP</span></div>""",
        """<div><strong>${esc(rec.cspStatus.label)}</strong><span>CSP</span></div>""")
replace("""official?'Official recognition recorded':'No official club recognition recorded yet'""",
        """official?'Official recognition recorded':esc(clubRecognitionStatusText(c,rec))""")

result = html.encode("utf-8")
args.output.write_bytes(result)
print(f"v674 written {hashlib.sha256(result).hexdigest()}")
