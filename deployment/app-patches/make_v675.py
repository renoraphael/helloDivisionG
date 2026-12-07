#!/usr/bin/env python3
"""Build the private v675 offline HTML from the approved v672 offline release."""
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


baseline = (patches / "v675" / "district87-csp.json").read_text().strip()
csp = (patches / "v675" / "csp.js").read_text()
replace("<title>Hello Division G! v672</title>", "<title>Hello Division G! v675</title>")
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

planner = (patches / "v675" / "recognition-planner.js").read_text()
styles = (patches / "v675" / "recognition-planner.css").read_text()
head_end = html.index("</head>")
html = html[:head_end] + f'<style id="recognition-target-style">\n{styles}</style>\n' + html[head_end:]
replace_section("function recognitionTierMilestone(", "function recognitionTierMet(", planner + "\n")
replace_section("function recognitionNextTier(row){", "function recognitionForecastText(", "")
replace_section("function recognitionCurrentReadiness(row){", "function recognitionBarHTML(", "")
replace("  const cspForecast=recognitionCspForecast(row.data,p.distTarget);",
        "  const cspForecast=recognitionRosterLimit(row,key)||recognitionCspForecast(row.data,p.distTarget);")
replace("""  const readiness=recognitionCurrentReadiness(row);
  const nextKey=recognitionNextTier(row);""", """  const nextKey=recognitionNextTier(row);
  const readiness=recognitionCurrentReadiness(row,nextKey);""")
replace_section("  const markers=tierDefs.map(t=>{", '  return `<div class="recognition-ladder-row', """  const trophies=tierDefs.map(t=>{
    const limit=recognitionRosterLimit(row,t.key);
    const color=limit?'#A0ABB8':t.color;
    const tooltip=limit?`${t.name}: ${limit}`:t.name;
    return `<span class="recognition-tier-item${limit?' out-of-reach':''}" style="color:${color}" title="${esc(tooltip)}">
      ${recognitionTrophySVG(t.code)} ${esc(t.name)}${limit?' · Out of reach':''}
    </span>`;
  }).join('');
  const limit=recognitionRosterLimit(row,nextKey);
  const met=recognitionTierMet(row.data,nextKey,row.isDivision);
  const state=limit?`${nextTier.name} out of reach`:met?`${nextTier.name} threshold met`:`Next target: ${nextTier.name}`;
""")
replace("""<span><strong>${readiness}%</strong> ${esc(recognitionTierMet(row.data,'p',row.isDivision) ? "President's Distinguished" : `to ${nextTier.name}`)}</span>""",
        """<span><strong>${readiness}%</strong> ${esc(met?nextTier.name:`to ${nextTier.name}`)}</span>""")
replace("""        <span>${esc(recognitionCurrentMetrics(row))}</span>""",
        """        <span>${esc(recognitionCurrentMetrics(row,nextKey))}</span>""")
replace("""      <div class="recognition-ladder-track-wrap">
        <div class="recognition-ladder-track">""", """      <div class="recognition-target-meter">
        <div class="recognition-ladder-track">""")
replace("""        ${markers}
      </div>""", """      </div>
      <div class="recognition-tier-list">${trophies}</div>""")
replace("Readiness toward President’s target", "Readiness toward each displayed target")
replace("Trophy markers show the relative D / S / P thresholds on the same scale.",
        "Grey trophies are out of reach with the current roster.")
replace_section("  const areaRank=(db.areas||[]).map(a=>{", '  return `<div class="recognition-unified-planner',
                "  const closest=closestDistinguishedArea(rows);\n\n")
replace("""<div class="eyebrow">Closest Area today</div><div class="value">${areaRank[0]?esc(areaRank[0].entity):'—'}</div><div class="sub">${areaRank[0]?areaRank[0].readiness:0}% readiness toward the President’s target scale.</div>""",
        """<div class="eyebrow">Closest Area to Distinguished</div><div class="value">${closest?esc(closest.entity):'—'}</div><div class="sub">${closest?`${recognitionCurrentReadiness(closest,'d')}% to Distinguished`:'No Area can reach Distinguished with its current roster.'}</div>""")
replace("<span>One bar per unit</span>", "<span>Readiness toward each displayed target</span>")
replace("The bar is intentionally a planning view rather than an official recognition percentage. It lets you compare Division G and all Areas on one consistent scale while still showing the real paid-club, Distinguished-club, and Area-visit inputs.",
        "Each bar averages the requirements for the displayed target. Grey trophies show tiers out of reach with the current roster. A new club can change which tiers are reachable.")
# Keep the existing PowerPoint export aligned with the on-screen planner.
replace("One readiness bar per unit · D / S / P milestones on the same scale", "Readiness toward each displayed target")
replace("""  const pptRecognitionRows=[{label:'Division G',sub:'Division',division:true,data:divisionRecognition()}].concat((db.areas||[]).map(a=>({label:a.code,sub:'Area',division:false,data:areaRecognition(a)})));""",
        """  const pptRecognitionRows=recognitionUnifiedRows().rows;""")
replace("s.addText(row.label,{x:.82", "s.addText(row.entity,{x:.82")
replace("    const readiness=recognitionCurrentReadiness(row);",
        """    const nk=recognitionNextTier(row), nt={d:'Distinguished',s:'Select Distinguished',p:"President's Distinguished"}[nk];
    const readiness=recognitionCurrentReadiness(row,nk);""")
replace("s.addText(`${readiness}%`,{x:barX,y:y+.04,w:.55", "s.addText(`${readiness}% · ${nt}`,{x:barX,y:y+.04,w:2.65")
replace("x:barX+.68,y:y+.05,w:5.25", "x:barX+2.7,y:y+.05,w:5.48")
replace("""    ['d','s','p'].forEach(key=>{
      const pos=recognitionTierMilestone(row.data,key,row.division)/100;
      const x=Math.min(barX+barW-.12,Math.max(barX+.12,barX+barW*pos));
      const color=tierColors[key];""", """    ['d','s','p'].forEach((key,index)=>{
      const x=barX+barW-.72+index*.28;
      const color=recognitionRosterLimit(row,key)?'A0ABB8':tierColors[key];""")
replace("""      s.addShape(pptx.ShapeType.chevron,{x:x-.08,y:y+.27,w:.16,h:.11,rotate:90,fill:{color},line:{color}});
    });
    const nk=recognitionNextTier(row), nt={d:'Distinguished',s:'Select Distinguished',p:"President's Distinguished"}[nk];
    s.addText(`Next: ${nt}`,{x:barX,y:y+.58,w:1.55""", """    });
    const label=recognitionRosterLimit(row,nk)?'Out of reach':recognitionTierMet(row.data,nk,row.isDivision)?'Target met':'Remaining';
    s.addText(label,{x:barX,y:y+.58,w:1.55""")
replace("Readiness index is directional, not an official Toastmasters score. Trophy markers show the D / S / P thresholds on one common planning scale.",
        "Readiness shows progress toward each displayed target. Grey symbols show tiers out of reach with the current roster.")

result = html.encode("utf-8")
args.output.write_bytes(result)
print(f"v675 written {hashlib.sha256(result).hexdigest()}")
