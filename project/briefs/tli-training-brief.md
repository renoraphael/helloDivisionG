# Brief: TLI training screen rebuild (for Codex)

The owner approved the mockup on 30 Dec 2026 ("Approve all three", proposals included) and asked Codex to build it. Opus wrote this brief and will review the build against the mockup before any release.

## Read first, in this order
1. `AGENTS.md`, `START_HERE.md`, `project/DISTRICT_PLAN.md`, `project/HANDOFF.md` (top entries).
2. `project/DESIGN_LANGUAGE.md`, all of it, and especially:
   - section 2 (tokens and colour map);
   - section 4 (components, Buttons v2, Shell, the Directory list-and-panel, Tasks & projects, Edit sheet);
   - section 9 (rebuilding an old screen);
   - section 10 (the checklist).
   These are the UI rules. Where this brief and that file differ, the file wins; ask if unsure.
3. The mockup: `project/mockups/tli-training-mockup.html`.
   - Open it in a browser. Add `?clean` to hide the dashed yellow outlines, which mark the approved proposals.
   - Its clubs, people and places are made up.
4. A recent rebuild done the same way, as an example of the build script pattern and the screen structure: `deployment/app-patches/make_v757.py` and `deployment/app-patches/v755/` (Tasks & projects).

## Version, base and branch
- **Version:** use the next free number after the newest released or merged version when you start. Check origin/main, `project/HANDOFF.md` and the owner, and tell the owner which number you take.
  - On 30 Dec 2026 v757 is live, Claude is building v758 (AD visit reports), and v759 (Contest Tracker) comes after it.
  - So TLI is likely v760 or later. Rebuild on top of whatever is newest when you start.
- **Base files:**
  - The offline file of that version is `~/Downloads/HelloDivisionG_vNNN.html`.
  - Opus provides the community (website) base file through the owner.
  - These files contain real member records: never commit them, copy them into the repo, or screenshot them before importing the synthetic seed.
- **Branch and script:**
  - Work on a task branch from origin/main, for example `codex/vNNN-tli-training`.
  - Add `deployment/app-patches/make_vNNN.py` + `vNNN/` (CSS and JS parts), applied to the base files with their sha256 checked (KNOWN).
  - Build the offline and community files only; the member build stays as it is.
- **What you don't do:** release, upload, change Supabase, or edit `docs/`. Opus does those after the owner approves.
- **What you deliver:** a report with screenshots (made-up data), the built file paths and their sha256, and a changelog line. Add a HANDOFF entry marked "built, not released".

## Today's screen (to replace)
- `<section id="tli">` has:
  - a hero ("TLI Training Center", "Add TLI session");
  - `#tliDataNotice`, KPI tiles `#tliKpis`;
  - "Current training round" `#tliFocus`;
  - "Completed & supplementary sessions" `#tliHistory`;
  - a disclosure form `#tliEditor` / `#tliForm` with fields: name, type (Main / Supplementary), status (Planned, Registration open, Completed, Postponed, Cancelled), date, start, end, time zone (WIB / WITA / WIT), format, venue, city, island, areas, lead, officers, notes.
- Engine functions to keep calling and not rewrite: `renderTlis`, `tliRounds`, `tliRoundOf`, `supplementaryTliRound`, `roleScopedTlis`, `relevantTliForRole`, `calendarRelevantTliForRole`, `openTli`, `openTliEditorNew`, `editTli`, `saveTli`, `deleteTli`, `resetTliEditor`, `cycleTliAttendance`, `tliAttendanceRate`, `tliOfficerRoundCredit`, `tliOfficeCount`, `tliLocationLabel`, `tliTimeLabel`, `tliCountdownLabel`, `trainingDeck`, `tliSlide`, the migrations (`apply…Migration`, `reconcileTliDatabaseV252`), and `bindTliCity` / `bindTliCalendar`.
- Callers that must still land on the right session: Overview, Tasks "Opens", the bell, the calendar and the slides. Grep `openTli` and `#tli`.

## The new screen (desktop, v751 shell)
- **Top bar:**
  - Round 1 / Round 2 switch with its state ("Round 1 · done", "Round 2 · now"); it keeps its words;
  - All areas / G1–G4 filter;
  - "+" (Add a TLI session, opens the Edit sheet);
  - the bell.
- **Summary line:**
  - next session (date, name, city);
  - sessions planned this round;
  - "x of y clubs have 4+ officers trained this round";
  - officer attendances in the other round.
- **List and panel**, filling the window as in the Tasks & projects components:
  - **List:**
    - search across sessions, cities and venues;
    - chips All / Main / Supplementary with counts;
    - groups "Round N · coming up" and "Done", with older sessions behind "Show";
    - rows: date block, name, time with time zone, areas, and a status pill (Registration open, Planned, Supplementary, Completed, Postponed, Cancelled).
  - **Panel** for the selected session:
    - eyebrow (type, round, "in N days");
    - name, status pill, date and time with time zone;
    - venue and city with the format. Online sessions show the link, never a venue or map;
    - Areas and the clubs count, and the lead's initials;
    - icons: Add to calendar (.ics), Edit session, Make an IG post for this session, and ⋯ (mark done, postpone, cancel, delete; delete asks first);
    - Notes and follow-up;
    - "Officers trained" entered after the session (today's attendance, `cycleTliAttendance`).
- **Edit sheet:** every field of today's form, using the Edit sheet pattern:
  - segments for type, status and time zone;
  - Area chips;
  - a member suggestion for the lead.
- **Colour:**
  - TLI icon tiles use `--ds-tint-tli`;
  - status pills use the status tones;
  - the Area badges and the training goal board use the Area colours (DESIGN_LANGUAGE, colour map);
  - nothing else is coloured.

## Approved proposals and the data they need
1. **Summary line:** UI only.
2. **"Ready?" markers** (venue, trainers with a count such as 4/4, registration, promotion), green when done, with hover labels.
   - This needs four new fields on a TLI session (for example `ready: {venue, trainers, trainersNeeded, registration, promotion}`).
3. **Registration tiles:** "Registered 38 / 48 places" and "Clubs with someone registered 10 / 12".
   - This is new data on the session (registered count, places, and the clubs registered or a count).
   - Entered by hand in the Edit sheet for now.
4. **Training goal board:** "4 officers per club this round", one row per Area with a block per club (4+ trained / 1–3 / none). Clicking a block opens that club on the Directory Officers tab.
   - It reads today's officer data (`tliOfficerRoundCredit`, the Officers TLI 1 / TLI 2 marks), so it needs no new data.
5. **IG post shortcut:** opens the existing IG calendar tool for this session's date. It needs no new data.

For 2 and 3:
- TLI sessions are shared Division records saved through the shared save.
- Check, without changing anything, whether the shared save and its guard (migration 031 and the save function) accept new fields on a TLI record.
- If they do, store them there.
- If they don't, build the UI behind a flag that stays off on the website, keep the fields working in the offline file, and write exactly what the database needs.
- Database changes go to the owner for approval first.

## Phone (390)
- The round switch and Area filter scroll sideways in one row.
- The list is full width; a session opens as a full-screen sheet with the panel's content.
- The goal board stacks by Area. The Edit sheet is full screen. 44px tap areas.

## Rules that must not change
- Round logic, supplementary rounds, attendance credit, role scope, the calendar feed, `trainingDeck` slides and the stored TLI data shape (new fields only added, never renamed).
- The same sessions and attendance entered before and after must give deep-equal stored data, apart from the new fields.

## Report (save it as `project/briefs/tli-training-report.md` on your branch, or give it to the owner)
- **Screenshots** with the synthetic seed only:
  - Round 1 and Round 2 at 1280 and 390, in Division G blue and deep navy;
  - a session panel, the Edit sheet, and the phone session sheet.
- **Reachability table:** every control of today's TLI screen and where it is now.
- **Data check:** deep-equal stored data; slides and calendar unchanged.
- **Checks:**
  - no sideways scroll at 1024 and 390;
  - `python3 deployment/tests/whatsapp_parser.py <offline file>` shows 0 failed;
  - `git grep 'iVBORw0K''Ggo'` finds nothing (no pictures in the repo).
- **Data needed:** what proposals 2 and 3 need on the database, if anything.
- **Changelog line**, and a list of what you could not test.
