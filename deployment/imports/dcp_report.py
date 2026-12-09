"""Extract only public Division G club totals and numeric goal counts."""
import argparse
import json
import re
from datetime import datetime
from html import unescape
from pathlib import Path
from urllib.request import urlopen

URL = "https://dashboards.toastmasters.org/Club.aspx?id=87"
TARGETS = [4, 2, 2, 2, 1, 1, 4, 4, 4, 4, 1, 1]


def parse(page):
    def selected(field):
        select = re.search(r'<select[^>]+id="[^"]*ddl' + field + r'".*?</select>', page, re.S)
        return re.search(r'<option[^>]* selected="selected"[^>]*>([^<]+)', select[0])[1]

    year = selected("ProgramYear")
    if year != "2026-2027" or selected("Districts") != "District 87":
        raise ValueError("Review program year or district before publishing")
    date = datetime.strptime(selected("AsOf"), "As of %d-%b-%Y").date().isoformat()
    month = datetime.strptime(selected("Month"), "%b").strftime("%B")
    clubs = {}
    areas = re.findall(r"<tbody id='divisionG_area(\d+)_clubs'[^>]*>(.*?)</tbody>", page, re.S)
    if not areas:
        raise ValueError("Missing Division G")
    for area, body in areas:
        rows = re.findall(r"<tr [^>]*ClubReport.aspx\?id=(\d+)[^>]*>(.*?)</tr>", body, re.S)
        if not rows:
            raise ValueError("Empty area")
        for number, row in rows:
            cells = [unescape(re.sub("<[^>]+>", "", cell)).strip() for cell in
                     re.findall(r"<t[dh]\b[^>]*>(.*?)</t[dh]>", row, re.S)]
            number = number.zfill(8)
            if len(cells) != 18 or cells[1] not in ("Y", "N") or not cells[0].startswith(number) or number in clubs:
                raise ValueError("Club row format changed")
            base, members, growth, goals, *progress = map(int, cells[2:])
            met = [n >= target for n, target in zip(progress, TARGETS)]
            if (members-base != growth or min(base, members, *progress) < 0 or
                    goals != sum(met[:8]) + all(met[8:10]) + all(met[10:])):
                raise ValueError("Official club totals inconsistent")
            clubs[number] = dict(cspSubmitted=cells[1] == "Y", members=members, growth=growth, goals=goals, progress=progress)
    return dict(year=year, date=date, month=month, clubs=clubs)


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("output", type=Path)
    args.add_argument("--input", type=Path)
    opts = args.parse_args()
    page = opts.input.read_text() if opts.input else urlopen(URL, timeout=60).read().decode("utf-8-sig")
    report = parse(page)
    if opts.output.exists():
        previous = json.loads(opts.output.read_text())
        if report["date"] < previous["date"] or previous["clubs"].keys() - report["clubs"].keys():
            raise ValueError("Older or incomplete report; retained previous file")
    opts.output.write_text(json.dumps(report, indent=2, sort_keys=True) + "\n")
    print(report['date'], len(report['clubs']), "clubs")
