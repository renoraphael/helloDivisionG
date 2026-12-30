# Known-good code

Each file is the code of one working part of the app, copied from the v766 leader app on 30 Dec 2026, when that part worked. Owner rule: later releases don't check these parts again. If one breaks, restore its code from here.

| File | Part |
|---|---|
| whatsapp-parser-v766.js | WhatsApp roster parser (all 25 saved rosters in deployment/tests/whatsapp pass) |
| agenda-builder-v766.js | Agenda builder (the parser is in its own file) |
| meeting-timer-v766.js | Meeting timer |
| ballot-v766.js | Ballot (live and web voting) |
| poster-generator-v766.js | Club poster generator |

The repository is public, so these copies differ from the app in a few places. Embedded pictures say REMOVED_IMAGE, saved officer details, contacts and emails are blank, and people's names are made up. Put those back from the app when restoring.

When a part is rebuilt and released, replace its file with the new working code.
