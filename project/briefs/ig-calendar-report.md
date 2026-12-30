# Claude review · IG calendar v762

Reno approved v762 for IG calendar. The combined private review builds include v760 Contests and v761 TLI with the shared Edit sheet fixes. Review only. No release, launcher, member-channel or database changes.

## Review package

The project is [helloDivisionG](https://github.com/renoraphael/helloDivisionG). The IG branch codex/v762-ig-calendar is based on 8d77817. For a combined review, bring together the three versions of the builder files as described in the [Claude handoff](https://github.com/renoraphael/helloDivisionG/blob/codex/v761-tli-training/project/briefs/tli-training-report.md). Keep generated HTML private.

| Control | v762 behavior |
| --- | --- |
| Post format and reference date | Schedule list uses the selected week or month. Calendar uses the whole reference month. Upcoming covers 28 days from the selected date. |
| Audience and filters | Division G, Bali or one Area, searchable club checklist and optional title. Regular meetings, special/community events, TLI/contests, themes and club colours remain selectable. |
| Artwork | Modern, Editorial, Midnight and Mosaic plus four earlier styles. Portrait and square previews are produced by the export renderer. |
| Generate, page and download | Preview refreshes automatically. Arrows move through pages. Download the current PNG or export the carousel as a ZIP. |
| Caption and event list | Both copy actions use the caption builder. Unchecking an occurrence removes it from preview, caption input and exports. Exclusions stay in memory until reselected or reloaded. They never edit calendar records. |
| Club poster | Remains separate. The TLI shortcut still targets the IG reference date. |

## Build order

Run the following twice from the combined review checkout with the appropriate private offline or pre-speed community v759 input and a separate private output directory for each. The intermediate combination is only for testing. Keep both intermediate files outside public Git.

```sh
python3 deployment/app-patches/make_v761.py "$INPUT" "$PRIVATE/tli.html"
python3 deployment/app-patches/make_v760.py --integration-test "$PRIVATE/tli.html" "$PRIVATE/combined.html"
python3 deployment/app-patches/make_v762.py "$PRIVATE/combined.html" "$PRIVATE/v762.html"
```

The IG patch alone can also be tested against v759. That standalone path omits the other two redesigns. For integration use the combined path above, retain one copy of programme/ and keep all three design and handoff log entries.

## Checks

Synthetic WebKit checks passed for both shapes, all eight layouts and three formats, across four themes at 390, 1024, 1280 and 1440 pixels. Extended checks covered cancellation, TLI and contest inclusion and member hiding. The combined builds also passed Contest Tracker and TLI smoke tests and 25/25 WhatsApp parser cases. The export harness intercepted the downloads locally. Recheck authenticated scope, browser clipboard and file saving, physical iPhone and real calendar data in staging before release. Follow project/DEPLOYMENT.md and wait for owner approval.

## Private review hashes

- 274dc8524ffc8dd89b5987887ec8a3b2ea9bfc4f52e83445ae90349ca1b0eeb3  outputs/HelloDivisionG_v762.html
- f27f4975adab2e76bc30e290cca374b847347a0544948e17805c75f2bbb696e3  outputs/v762-community.html
