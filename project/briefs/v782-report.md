# v782 WhatsApp parser · integration hold, 1 January 2027

**Stopped for Opus under the golden result rule.** The updated brief on main at `5e99fcb` resolves the previous mixed-block question. The v780 preview has 10 differences in full parser results. No expected case or baseline was changed.

| Check | Result |
| --- | --- |
| Full sorted JSON, offline preview vs v780 | 215 of 225 identical |
| Roster detection, including 32 non-rosters | 257 of 257 identical |
| Synthetic preview comparison | 0 console errors and 0 visible leaks |
| v584 non-parser source | Identical on both builds |
| v500, v582, v593, v634 | Entire blocks identical on both builds |

## Why the preview cannot be signed off

- Fixture 11 (original, Windows, marks, emoji, spacing, missing role and missing date) differs only in meetingSeriesV500 and venue. The synthetic club has a Fixture Workshop series. The old v670 preprocessing turns the Workshop Session heading into education lines before v500 sees it. In the staged build the untouched outer v500 sees the original heading.
- Fixtures 02, 09 and 10 with Windows line endings differ only in source.rawText. The original v670 normalizes CRLF before v593 captures the text. In the staged build the untouched outer v593 captures the original CRLF.

No workarounds, new wrappers or field exclusions. The preview consolidates the five pure parser blocks and v356 into the module and extracts the v584 parser portion. The four gated blocks remain intact. No v781 release confirmation was present in main. Please confirm when v781 is live and provide the two inputs. Compare v781 to the unchanged v780 baseline before moving the gated code into its original processing order.

## Baseline only

Recorded on the released offline v780 before application changes. The 25 existing synthetic rosters and eight variants each produced 225 sorted full-result hashes. Detection was recorded on those and 32 non-rosters. There were zero visible leaks and zero console errors. No fields were omitted. The clock was fixed for IDs and import times.

WebKit median in milliseconds over 20 runs, per 25-input group

| Original | Windows | Android | iPhone | Marks | Emoji | Spacing | Missing role | Missing date | All 225 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 115.5 | 116.5 | 119 | 120.5 | 118 | 118 | 124 | 115.5 | 118.5 | 1111 |

For comparison, use a disposable offline page with synthetic __prep and __leak helpers, load deployment/tests/parser_golden.js and call parserGolden782(rosters, expected, 20) with the unchanged roster filename-to-text map and parsed parser-golden-v780.json. Do not overwrite the baseline.

The two v780 inputs built locally. Only the offline preview was run. The final v781 comparison, automated lint, saved roster runner, caller checks, speed and redraw tests remain pending. No upload, release or Supabase access.
