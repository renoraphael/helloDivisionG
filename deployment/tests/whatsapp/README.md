# WhatsApp parser tests

The Agenda's WhatsApp parser is the original `agendaMeetingFromWhatsApp` plus about ten layers added in later versions (education sessions, series, projects and electives, the Surabaya roster, theme descriptions). A change for one roster format can break another. These tests keep every format the owner has given working.

## Release history

- v672 (1 December 2026, active in Singapore): official Pathways badges only; all 25 saved rosters pass.
- v670 (30 November 2026, live in Singapore, owner approved): parser fixes in deployment/app-patches/v670/parser-fixes.js. All 25 saved rosters pass; v669 fails 16 of them. Rollback: make v669 current again (its files and policies remain).

## Known-good parser code

`deployment/known-good/whatsapp-parser-v766.js` is the parser code taken from the v766 leader app (30 Dec 2026), when all 25 saved rosters passed. It holds the base functions and each layer that wraps `agendaMeetingFromWhatsApp`, in load order. One club contact default is blank and names in comments are made up, because this repository is public.

Owner rule (30 Dec 2026): don't run this test on every release. Run it only when a change edits the parser itself. If the parser breaks later, restore its code from the known-good copy.

## Run

```bash
python3 deployment/tests/whatsapp_parser.py ~/Downloads/HelloDivisionG_vNNN.html
```

Open the printed address. Each roster shows one of these results:
- **pass:** it reads as expected.
- **known gap:** something it should read but doesn't yet. That's listed, not a failure.
- **FAILED:** something that used to work broke. Don't release until it's fixed.
- **gap now fixed:** move that case's `want` fields into `expect`.

The page tests what the parser reads from the roster. It turns off two lookups that depend on the app's data, so results don't change when that data does, and contain no real names: the fill-in from club records (officer names, usual venue), and member-list matching, which swaps a name for the matched member's preferred name. Each roster also starts with no club selected.

## When a change edits the parser

Run it on the new offline file. It must show "All saved formats pass" (0 failed).

## Adding a format

1. Save the roster as `rosters/NN-short-name.txt`, exactly as pasted (keep emoji, `*`, `_` and WhatsApp's invisible characters), with **every person's name replaced by a made-up one**. Also replace speech titles and theme text. Club names are public and stay, because some layers only run for a named club.
2. Add a case to `cases.json`:
   - `expect`: the fields that must stay correct;
   - `want`: fields that should work but don't yet;
   - `note`: where the format came from.
3. Fields: `clubName`, `clubNumber`, `meetingDate`, `startTime`, `endTime`, `timezone`, `theme`, `word`, `venue`, `meetingNumber`, `roles` (the filled roles; under `expect` an extra filled role is a difference), `speakers` (`name`, `evaluator`, `title`, `pathway`, `projectNum`, `projectName`, `time`), `education` (`speaker`, `title`, `time`, `evaluator`, `club`). A value starting with `~` is a regular expression.

Never save a real roster in the repository (project/DISTRICT_PLAN.md rule 8).
