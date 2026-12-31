# v781 agenda builder engine — builder's report

Sonnet coder session, 31 Dec 2026. Not released. Branch `claude/v781-agenda-engine`, not pushed (see "Before pushing").
Figures below are after the second pass ("Rewrite before release").

## What it does

`make_v781.py` takes the builder out of the old patch blocks and the main script and puts it in one module,
`deployment/app-patches/v781/agenda-engine.js`. Each public builder function is declared once and runs its steps in
the old order. The builder-only style blocks become two sheets (`agenda-engine.css`): two, because the rules before
and after the page body sit at different places in the cascade. The version becomes v781.

`v360` (shared agenda/poster context) and `v500` (meeting series) are untouched, waiting for v779.

## KPIs

| # | KPI | Result |
|---|---|---|
| 1 | Same agendas | **Pass**: 249 of 249 identical to v778 in markup, screen, layout and print page; no real name in any output. PDF: see below |
| 2 | Old blocks gone | 2 left: `v360`, `v500` (after v779) |
| 3 | No wrapping | 1 left: `selectCommunityAgendaMeeting`, wrapped by `v360`. The website build has a second, its own PDF download wrapper in `hdg-hosted-meetings` |
| 4a | Builder code ≤ 160 KB | **Not met: 306 KB** (first pass 320) |
| 4b | Builder style blocks ≤ 2 | **Pass**: 86 → 2 |
| 4c | `!important` ≤ 300 | **Not met: 646** in the sheets (first pass 2490). None added to mixed blocks (235, as before) |
| 5 | Entry points | **Pass**: 17 of 17 checks, including importer, roles at a glance and club support (new) |
| 6 | Saved data | **Pass**: round trip saves the same. One new optional field, `record.exco.clubSupport` |
| 7 | Out-of-scope code | **Pass**: 234 parser, slides, meeting tool, timer, ballot and poster functions have identical source |
| 8 | Not slower | **Pass**: redraw median 331 ms (v778: 329 ms) |
| 9 | No errors | **Pass**: 0 console errors in the checks |
| 10 | Phone 375 px | Passed on the first pass; **not rerun** after the style sheet was trimmed |
| 11 | Privacy | Made-up data only; scans below |

Also compared, beyond the brief: computed styles and boxes of every element of the editor, Table Topics and slides
screens. The only differences from v778 are the new Club support field and row.

## Second pass: what was rewritten

- Code nothing calls: deleted.
- Shared helpers for officers, speech details, evaluation-team reports, the stage order, the education slot and
  the globe picture, used by the programme builders.
- Designs, one commit each, each compared old against new on hundreds of made-up meetings with no difference. STC,
  flipped STC, BSC, BTC and MBTC 2026 moved onto the helpers. Flipped STC is now a flag, not a patch of STC's output.
  Bintulu, the classic pair and the three v372 sheets needed only small clean-up. No design was reverted.
- Style sheet: `!important` removed only where the cascade, sampled over the 249 cases, the 17 checks and the three
  builder screens, shows no other rule can win. Rules for class names nothing uses, and declarations that a later
  identical selector always overrides, are deleted.
- **Not done: the editor, save, meeting flow and print/PDF code.**

### Why the two numbers are still missed

- **Size**: most of the code is the editor side, which was not rewritten. The cases and checks do not run much of it
  (in a call log, 125 of 623 functions never ran), so a rewrite there cannot be proved safe until there are checks
  that press those buttons. Even then 160 KB is unlikely with every feature kept.
- **`!important`**: of 731 left before the duplicate clean-up (646 after it), 342 were on parts that no case or check
  opens, so they stay, and 389 compete with another rule, mostly one of the app's own `!important` rules outside the
  builder. Getting to 300 means opening every picker and gallery in checks, and changing app styles.

Limit of the method: a removal in a part that was only partly opened rests on the sampled cascade, not on a
before-and-after comparison of that state. Please open the design gallery and pickers once while reviewing.

### PDF

In a full run, `btcClassic` and `makassarGrid` with one or no speaker give other PDF bytes than the saved v778
reference. The first-pass build, run again the same day, gives the same four hashes as the rewrite, and markup,
screen, layout and print page are identical, so this is the browser's own drawing.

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
- The v306 evaluator nickname rule is removed (the owner's call): a short evaluator name is now read like any other,
  with its member key and the meeting's club number. None of the 249 cases changes, because their made-up names are
  not the one the rule matched, so nothing was re-recorded. The build stops if the old rule is still in the output.
  The seeded contacts are still copied from the input at build time, so they are not in the repository.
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
