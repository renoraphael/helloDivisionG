# Brief for Sonnet: v774, the app side of database stages 3–6

From Claude Opus, 31 Dec 2026. The owner said "Yes, send it". Migrations 033–039 are live in production since 31 Dec 2026, with every copy compared equal (project/HANDOFF.md). v774 makes the leader app read and save through the new tables. Opus reviews and releases. Nothing goes live without the owner's yes. The roadmap's My Area screen moves to v775.

## Read first
AGENTS.md, START_HERE.md, project/DISTRICT_PLAN.md (the owner's binding rules), project/HANDOFF.md, deployment/schema/README.md (sections 033–039), and `deployment/tests/access_matrix.py` blocks 034–039 for how each call answers.

## Base and branch
- Branch `claude/v774-db-app-side` from `origin/main`, which holds v773.
- Patch-folder pattern: `deployment/app-patches/v774/` plus `make_v774.py <input> <out>`, as `make_v773.py`. Each `swap()` asserts exactly one match. Title `v773` → `v774`, and `v773-community` → `v774-community` when `__HDG_APP_RELEASE__=` is present.
- Build inputs, both read only (they embed real member records):
  - offline: `/private/tmp/claude-501/s/137749795439/scratchpad/rel773/HelloDivisionG_v773.html`
  - website: `/private/tmp/claude-501/s/137749795439/scratchpad/rel773/base/v773-community.html`
- Build and test against the TEST project (`oenawxeckerazwhvlpse`) only, rule 28. Reset it first with `python3 deployment/tests/setup_test_project.py`. Don't open the passwords in `local-data/test-project.json` yourself; the scripts read them. Screenshots only after `__prep()` with made-up data and `__leak().visible` = 0.
- Commit patch files only. Never commit generated HTML, member data, photos or secrets. Don't touch `docs/`, Supabase schema, releases or production.

Scope: only the reads and writes listed here. Keep each screen's current look (memory: rebuilds keep the colourful look). Don't touch the known-good engines in `deployment/known-good/`. Test only the screens you change. No WhatsApp parser test.

## 1. Directory screen (stage 4, first screen group)

- Club identity (number, name, city, time zone, currency, directory details) comes from `hdg_clubs`. It is saved with `hdg_update_club`, which already merges late edits per field.
- Club fields come from `hdg_club_leader_fields` (one row per club, year and field). Save them with `rpc('hdg_save_club_leader_fields', {p_club, p_year, p_fields, p_loaded_at})`. `p_loaded_at` is the newest `updated_at` the screen loaded. The answer is `{applied, late, fields, updated_at}`. For each name in `late`, show the stored value quietly and show no error (rule 33). Send `null` to remove a field.
- Members see 13 of these fields (mode, island, clubType, publicProfile, alias, aliases, members, baseMembers, newMembers, dcpGoals, educationAwards, meetings, status); the server already returns only those to them. Show the rest only to leaders.
- Club details: for schedule, location, phone, link and restriction, the shared record's District 87 profiles win over `hdg_clubs.details.directory` (owner: the values that match Find a Club). Use the directory details only for fields the profiles lack.
- Keep writing the shared record as today until stage 7. The tables are read first; the shared record is the fallback while a table is empty.

## 2. Visit reports and agenda templates (stage 3)

- Visit reports: `hdg_leader_records` rows of kind `visit_report`, saved with the existing `hdg_save_leader_record`. The maintainer, the district trio (District Director, PQD, CGD), the Division Director and that Area's Area Director see them. Hide the screen for everyone else.
- Templates: list with `hdg_agenda_templates?select=id,name,scope,club_number,details,version,updated_at` (no preview in lists). Load the preview only when one is opened. Save with `hdg_save_agenda_template`. If the answer has `newer: true`, replace the open copy with the returned template, quietly.

## 3. Task notes (033)

In `personal-workspace.js`, add the kind `tasknote` (fields `task_id`, `snooze_until` as `YYYY-MM-DD`, `note`) to `kinds` and `seedFields`. In `v755/tasks.js`, set `PRIVATE_TASK_NOTES` to true for the website build only.

## 4. Changes-only download (stage 6)

- After the first full load, keep `as_of` from `rpc('hdg_changes_since', {p_since})`. On the next visit, send the stored `as_of` minus one minute, then merge `rows` by key. Meetings come as codes only: load those with `hdg_meetings_list`. The keys are `club_number` for clubs, `year_start:club_number` for alignment, `meeting_id` for meetings and `id` for the rest. Remove what `removed` lists.
- If the answer has `full: true` or any `more_<table>`, load that data in full as today.
- Cache the app file in pieces so a new release downloads only the changed parts. Propose the split in your report before you build it.

## Report

List the files changed, the TEST checks you ran (counts only, no member data), and anything you skipped.
