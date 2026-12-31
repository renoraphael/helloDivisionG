# v781 agenda builder engine — builder's report

Sonnet coder session, 31 Dec 2026. Not released. Branch `claude/v781-agenda-engine`, not pushed (see "Before pushing").

## What it does

`make_v781.py` takes the builder out of the old patch blocks and the main script and puts it in one module,
`deployment/app-patches/v781/agenda-engine.js`. Each public builder function is declared once and runs its steps in
the old order. The builder-only style blocks become two sheets (`agenda-engine.css`): two, because the rules before
and after the page body sit at different places in the cascade. The version becomes v781.

`v360` (shared agenda/poster context) and `v500` (meeting series) are untouched, waiting for v779.

## KPIs

| # | KPI | Result |
|---|---|---|
| 1 | Same agendas | **Pass**: 249 of 249 cases identical to v778 (markup, screen, layout, print page, PDF); no real name in any output |
| 2 | Old blocks gone | 2 left: `v360`, `v500` (after v779) |
| 3 | No wrapping | 1 left: `selectCommunityAgendaMeeting`, wrapped by `v360`. The website build has a second, its own PDF download wrapper in `hdg-hosted-meetings` |
| 4a | Builder code ≤ 160 KB | **Not met: 320 KB** |
| 4b | Builder style blocks ≤ 2 | **Pass**: 86 → 2 |
| 4c | `!important` ≤ 300 | **Not met: 2490** in the sheets. None added to mixed blocks (235, as before) |
| 5 | Entry points | **Pass**: 17 of 17 checks, including importer, roles at a glance and club support (new) |
| 6 | Saved data | **Pass**: round trip saves the same. One new optional field, `record.exco.clubSupport` |
| 7 | Out-of-scope code | **Pass**: 234 parser, slides, meeting tool, timer, ballot and poster functions have identical source |
| 8 | Not slower | **Pass**: redraw median 328 ms (v778: 329 ms) |
| 9 | No errors | **Pass**: 0 console errors in the checks |
| 10 | Phone 375 px | **Pass**: no sideways scroll, nothing outside the screen (same on v778) |
| 11 | Privacy | Made-up data only; scans below |

Also compared, beyond the brief: computed styles and boxes of every element of the editor, Table Topics and slides
screens. The only differences are the new Club support field and row.

### Why the two numbers are missed

- **Size**: putting the code in one place removed very little of it. Reaching 160 KB means rewriting the renderers,
  which puts "looks identical" at risk.
- **`!important`**: removing it needs the cascade worked out rule by rule. I did not do that, and did not game the
  count with stronger selectors.

## Needs an answer before release

**Bali Speakers Club needs its "Club support" value filled in.** The name that was written into the code is gone; the
line now reads the meeting, then the club record, and is hidden with neither. The old line showed for any meeting
using that design. A meeting's value can be typed in the roles panel. The value for the whole club
(`clubSupport` on the club record) has no screen, so it has to be set in the data.

## Website build

`make_v781.py` also applies to the website build. It differs from the offline build in ways the module now keeps,
only for that input: the meeting-mode field and venue order, table-backed templates, the preview colour per app
theme, and a "Clear" that does not delete imported records.

It passes the same lint as offline and every script parses. **It has not been run in a browser** (it connects to the
cloud). Please try it on the test project: open a meeting, change meeting mode, save, press Clear.

## Also for review

- Testing found two faults in my first module, both fixed: two editor fields had moved (a load-order difference), and
  a meeting's Club support was dropped on every redraw.
- The evaluator special case for one person's nickname and the seeded contacts are copied from the input at build
  time, so they are not in the repository. The special case is still a hard-coded name in the app; worth removing.
- On v780: the patch applies to v780 built from v778 and lints the same. The golden cases were not run on it.

## Before pushing

The module holds builder code from the app's main script that was not in the public repository before. Scans for
names, emails, phone numbers, addresses and meeting links found nothing personal (club numbers and two pathway names
matched). Please have a look before pushing.

## Not tested

Website build in a browser, Safari, real data, the WhatsApp parser (out of scope).

## Running it again

```bash
python3 -I deployment/app-patches/make_v781.py <v780.html> <out.html>
python3 -I deployment/tests/agenda_engine_lint.py <out.html> --base <v780.html>
python3 -B deployment/tests/agenda_serve.py <out.html> <folder outside the repo> 8881
```

Then, in the browser pane at 1280 × 800 and in the front tab: open `/reset`, load `/agenda_golden.js`, run
`agendaGolden.run('v781')`; open `/reset` again, load both scripts, run `agendaChecks.run('v781')` or
`agendaChecks.screens('v781')`. A background tab does not size the design thumbnails.
