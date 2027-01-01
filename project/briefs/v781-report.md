# v781 agenda builder engine — builder's report

Sonnet coder session, 31 Dec 2026. Not released, not pushed. Branch `claude/v781-agenda-engine`, on top of
`origin/main`. Built on v780.

## What it does

`make_v781.py` takes the builder out of the old patch blocks and the main script and puts it in one module,
`deployment/app-patches/v781/agenda-engine.js`. Each public builder function is declared once and runs its steps in
the old order. The builder-only style blocks become two sheets (`agenda-engine.css`): two, because the rules before
and after the page body sit at different places in the cascade.

`v360` (shared agenda/poster context) and `v500` (meeting series) are now folded in too. Both are set up when the
module loads, because the v779 poster engine reads them as it loads. The series' WhatsApp parser step is copied
unchanged from the input into its own small script at the old place. The poster engine is untouched.

## Results

| # | KPI | Result |
|---|---|---|
| 1 | Same agendas | **Pass**: 249 of 249 identical to v778 in markup, screen, layout and print page. v780 itself gives the same. PDF: see below |
| 2 | Old blocks gone | **Pass**: 0 left |
| 3 | No wrapping | **Pass** offline: 0. The website build has 1, its own download wrapper in `hdg-hosted-meetings` |
| 4a | Builder code ≤ 160 KB (now a soft target) | Not met: 290 KB |
| 4b | Builder style blocks ≤ 2 | **Pass**: 86 → 2 |
| 4c | `!important` ≤ 300 (now a soft target) | Not met: 644 (first pass 2490). None added to mixed blocks |
| 5 | Entry points | **Pass**: 17 of 17 checks |
| 6 | Saved data | **Pass**: the checks save the same as v780. One new optional field, `record.exco.clubSupport` |
| 7 | Out-of-scope code | **Pass**: parser, slides, meeting tool, timer, ballot and poster functions have identical source (221 offline, 230 website) |
| 8 | Speed | **Pass**: redraw median 213 ms; v780 on the same day 331 ms (v778: 329) |
| 9 | No errors | **Pass**: 0 console errors in the checks |
| 10 | Phone 375 px | Passed on the first pass, **not rerun** since |
| 11 | Privacy | Made-up data only; scans below |

Computed styles and boxes of the editor, Table Topics and slides screens against v780: the only difference is the new
Club support field and row.

The print page's HTML is 84 KB larger than on v780 (more style text is carried into it). The printed page compares the
same.

### Redraw median by step

| Step | ms |
|---|---|
| v778 | 329 |
| First pass | 328 |
| Rewrite 1, 2 | 330, 338 |
| Rewrites 3–9 | not recorded step by step |
| Style sheet trim, end of second pass | 331 |
| v306 rule removed | 330 |
| v360 and v500 folded in | 332 |
| **Meeting drawn once on save** | **214** |
| Download declared at load (final) | 213 |

The speed gain is one change: a save drew the open meeting five times, and now draws it once. Caching name words
was also tried, gave 1 ms, and was dropped.

## Fixed late: website download marking

On the website build the online-save script wraps the PDF download to mark a meeting as downloaded. The module only
assigned the download at `agendaEngineStart`, after that script had run, so the wrapper was silently skipped. This was
in the module from the first pass. The download is now declared when the module loads. Checked on the offline build
with a stand-in wrapper placed where the website script sits: it ran on all 249 cases, output unchanged.

## Second pass: what was rewritten

- Code nothing calls: deleted.
- Shared helpers for officers, speech details, evaluation-team reports, the stage order, the education slot and
  the globe picture, used by the programme builders.
- Designs, one commit each, each compared old against new on hundreds of made-up meetings with no difference. STC,
  flipped STC, BSC, BTC and MBTC 2026 moved onto the helpers. Flipped STC is now a flag, not a patch of STC's output.
  Bintulu, the classic pair and the three v372 sheets needed only small clean-up.
- Style sheet: `!important` removed only where the cascade, sampled over the 249 cases, the 17 checks and the three
  builder screens, shows no other rule can win. Rules for class names nothing uses, and declarations that a later
  identical selector always overrides, are deleted.
- **Not done: the editor, save, meeting flow and print/PDF code.** The cases and checks do not run much of it (in a
  call log, 125 of 623 functions never ran), so a rewrite there cannot be proved safe yet.

A removal in a part that was only partly opened rests on the sampled cascade, not on a before-and-after comparison of
that state. Please open the design gallery and pickers once while reviewing.

## Other changes

- The v306 evaluator nickname rule is removed (the owner's call): a short evaluator name is now read like any other,
  with its member key and the meeting's club number. None of the 249 cases changes, so nothing was re-recorded. The
  build stops if the old rule is still in the output.
- Two faults in my first module were found by testing and fixed: two editor fields had moved, and a meeting's Club
  support was dropped on every redraw.
- v360/v500: a made-up club with two extra series gives the same series list, venue changes and shared context as on
  v780. To check the series step I moved, I also ran two made-up rosters through the WhatsApp import; same result as
  v780. The parser itself was not tested.
- Save: eight made-up save scenarios (two saves each) leave the same fields, record, page and shared context as before
  the one-draw change, ignoring attribute order and the app's timing attributes.

## PDF

`btcClassic` and `makassarGrid` with one or no speaker give other PDF bytes than the saved v778 reference. Plain v780
gives the same four hashes as v781, and markup, screen, layout and print page are identical, so this is the browser's
own drawing.

## Needs an answer before release

**Bali Speakers Club needs its "Club support" value filled in.** The name that was written into the code is gone; the
line now reads the meeting, then the club record, and is hidden with neither. A meeting's value can be typed in the
roles panel. The value for the whole club (`clubSupport` on the club record) has no screen, so it has to be set in the
data.

## Before pushing

- The module holds builder code from the app's main script that was not in the public repository before.
- **My earlier scans missed real member names**, found in review: in three code comments, and in the built-in WhatsApp
  example roster. The comments now use made-up names. The example roster is copied from the input at build time, so the
  built app differs from before only in those comment lines. Every commit was rewritten; none holds those names.
- The new scan checks every commit against the words of the names in both builds. What still matches is a street name
  in a club's venue address and a common name word inside a made-up comment example. A name that is not in the member
  data would not be caught by it, so please still look.
- The name in the v306 rule had also appeared in one earlier unpushed commit, removed the same way.
- Some of the same names are already on `main`, in files this branch does not touch (`deployment/known-good/` and the
  v663 and v664 patch folders).

## Not tested

The website build in a browser (it connects to the cloud): on the test project, please open a meeting, change meeting
mode, save, download the PDF and press Clear. Also Safari, real data and phone width.

## Running it again

```bash
python3 -I deployment/app-patches/make_v781.py <v780.html> <out.html>
python3 -I deployment/tests/agenda_engine_lint.py <out.html> --base <v780.html>
python3 -B deployment/tests/agenda_serve.py <out.html> <folder outside the repo> 8881
```

Then, in the browser pane at 1280 × 800 and in the front tab: open `/reset`, load `/agenda_golden.js`, run
`agendaGolden.run('v781')`; open `/reset` again, load both scripts, run `agendaChecks.run('v781')` or
`agendaChecks.screens('v781')`. A background tab does not size the design thumbnails.
