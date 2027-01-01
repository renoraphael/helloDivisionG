# v782 WhatsApp roster parser review · 2 January 2027

Branch `codex/v782-whatsapp-parser` incorporates main at `418fc49`. The owner confirmed v781 was live and supplied both read-only inputs. The offline input matches the v781 release handoff. The supplied website **base** has SHA-256 `778aca6703f7f3e472afbffa22a900511860a00cd9bc857cd95eba607681e0fc`. The handoff lists a different packaged website hash starting `502c3dac`. These results apply to the supplied base. Opus should verify the packaging step before release.

## The ten differences from the v780 preview

Before editing the four remaining blocks, the unmodified v781 offline parser matched all 225 v780 full-result hashes and all 257 detection flags. The baseline file still has SHA-256 `738300e9bb3d82266716e29bfd879bb7b88f6689fc4c65b17244dbe5e2e59b7c`. No expected values changed.

| Previously different | Cause in the partial v780 integration | Final v782 |
| --- | --- | --- |
| 11, original, Windows, marks, emoji, spacing, missing role, missing date | v500 saw the unprocessed Workshop Session heading. A fixture series matched “Workshop”, changing `meetingSeriesV500` and venue. Series selection now sees the normalized education heading. | 7/7 identical |
| 02, 09 and 10, Windows | v593 captured CRLF in `source.rawText` before the original line-ending cleanup. The Surabaya step now gets normalized text. | 3/3 identical |

The owner authorized parser-only removal in mixed scripts and completion on v781. No pre-existing parser fault was changed.

## Results

| KPI | Measurement |
| --- | --- |
| 1. Saved formats | 25 passed, 0 failed, 0 gaps on the offline build in the original localhost test page. |
| 2. Full results | 225/225 identical on each output, including IDs and timestamps with the test clock fixed. |
| 3. Detection | 257/257 identical on each output, including 32 non-rosters. |
| 4. Removals | All five pure blocks gone. All six mixed blocks accounted for below. |
| 5. Definitions | One module, 13 original named entry points and helpers each defined once. No parser wrappers. |
| 6. Size | 58,068 bytes removed from v781 including script tags. Module JS 55,443 bytes. Both HTML files shrink by 2,581 bytes. Above the soft 35 KB goal. |
| 7. Callers | 4/4 offline hashes match for the agenda paste, linked poster draft, built-in example with synthetic identities and Meeting Tools roster text. v767 exposes a text formatter through hdg767Roster. |
| 8. Other code | Both outputs passed the complete remaining-source byte and SHA-256 comparison, including the agenda, posters, slides, timer and ballot. |
| 9. Speed | 225 parses in 1,016.5 ms vs 1,111.5 ms, 8.5% faster. Paste through layout median 1278 ms on v781 and 1263 ms on v782. Pass in the controlled run. |
| 10. Console | 0 console errors or warnings in final isolated runs, including the saved roster page, golden checks and four callers. |
| 11. Privacy | Synthetic fixtures, no screenshots or release HTML committed. Visible leak count 0. |

## Source boundaries

Removed v491, v531, v532, v578 and v670. Replaced v356's parser-only slot with the module. In v781 only parser code remained in v500 (renamed `agenda-series-parser`), v593 and v634. Removed those scripts. Kept the non-parser portions of v582 and v584 byte-identical, including the presentation hook, education annotation and duration defaults. The module calls the existing shared helpers. The code already moved into the v781 agenda engine is unchanged.

## Median times in milliseconds

WebKit, 20 runs on offline builds. Each column covers 25 cases. The total is the median of complete 225-case runs.

| Build | Original | Windows | Android | iPhone | Marks | Emoji | Spacing | Missing role | Missing date | Total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| v781 | 116.5 | 117.5 | 117.5 | 119.5 | 119.5 | 117.5 | 122.5 | 117.5 | 118 | 1111.5 |
| v782 | 108 | 108 | 109 | 108.5 | 110.5 | 108 | 112.5 | 107.5 | 106.5 | 1016.5 |

Redraw covers the actual import, save, agenda render and forced editor layout, alternating two synthetic themes 20 times. It excludes the paste debounce and asynchronous network time. The first test with storage falling back to localStorage measured 1,696 ms on v781 and 1,711.5 ms on v782. With an in-memory IndexedDB fixture and reversed order it measured 1,272 vs 1,283 ms. Both diagnostics had blocked Word of the Day requests. Legacy WebKit also logged an IndexedDB startup error and a storage warning before the fallback checks. Before the final parser optimization, the controlled run measured 1,267 vs 1,272.5 ms. The final parser skips redundant line formatting, avoids extra club lookups on explicit headers and stops searching on a perfect match with distinct input tokens. The final isolated runs use an in-memory IndexedDB fixture and a fixed dictionary response in the caller test. No application storage or dictionary behavior was changed. Small redraw differences vary with the harness, so there is no demonstrated general redraw speedup.

## Reproduction

1. For each private input, run `python3 deployment/app-patches/make_v782.py BASE781.html NEW782.html` with a fresh output path. Run `python3 deployment/tests/parser_engine_lint.py BASE781.html NEW782.html`.
2. Run `python3 deployment/tests/whatsapp_parser.py NEW782.html` for offline and open the printed localhost page. Keep the original club identities for cases.json. Use a disposable browser with external requests blocked and member data anonymized. The test page disables enrichment and member matching.
3. Use a fresh network-isolated page per run with the private synthetic `__prep` and `__leak` helpers. Load `deployment/tests/parser_golden.js`, then call `await parserGolden782(rosters, expected, 20)`. Pass a filename-to-text map for the 25 saved rosters and the parsed `parser-golden-v780.json`. Never regenerate that file. Pass 0 for the untimed parity check.
4. For each caller run load `deployment/tests/parser_checks.js` on a fresh synthetic 16-club dashboard with the division role and Palm Grove Toastmasters Club as the first fixture. Run `await parserChecks782(20)`. Compare the four digests and median. Keep storage disposable. The test changes only local fixture state.

No live account, production network, Supabase, native iPhone, release packaging or unrelated engine tests. Android and iPhone cases simulate pasted text. No upload or release.
