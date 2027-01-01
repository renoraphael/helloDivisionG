# v781 agenda engine: removal list (for approval, nothing built yet)

Measured on v778 (offline and website builds agree). Sizes are code only, pictures not counted.

## Where v778 stands

- Builder code 320 KB: 34 whole blocks, plus 152 builder functions (136 KB) in the main script.
- 28 builder functions are defined or wrapped more than once (the editor and record renderers 8 times each).
- Saving and redrawing after one field change: median 331 ms. At 375×812 the page does not scroll sideways.

## A. Whole blocks to delete (their behaviour moves into `agenda-engine`)

| Part | Blocks |
| --- | --- |
| Editor | the seven blocks without an id (named in the lint by `compactProjectSummaryHTML`, `v297ProjectSummary`, `editorEvaluatorName`, `syncNewFromClubState`, `v306MeetingClubNumber`, `formatAgendaDateV308`, `normalizeAgendaPathwayRowsV309`), `v319-agenda-badge-reset-fix`, `v326-pathway-badge-dom-script`, `agenda-v406-acting-roles`, `v483-roles-at-a-glance`, `v489-agenda-step2-js`, `v490-club-meeting-order`, `v491-meeting-format`, `v522-edu-time`, `v525-short-role-names`, `v525-fuzzy-nickname`, `v534-club-project-numbering`, `v536-project-parts-js`, `v585-manual-education-picker`, `v587-custom-education-support`, `v724-importer` |
| Word of the Day | `v322-agenda-dictionary-script`, `v324-wod-runtime-fix-script` |
| Table topics pictures | `v521-ttm-labels`, `v537-ttm-typing`, `v539-ttm-idle-save` |
| Designs and library | `v371-agenda-template-library` (its pictures move unchanged), `v374-agenda-club-aware-preference-ui`, `v519-exco-short-names`, `v524-stc-agenda` |
| PDF | `v415-offline-a4-pdf-export-montserrat-logo` |
| Last, after v779 | `v360-shared-agenda-poster-context-script`, `v500-meeting-series-js` (its parser wrap stays, unchanged) |

## B. Out of the main script

The builder functions: saved list and template choice, club defaults, editor, save, meeting flow and timing,
meeting selection, the ten A4 designs, print, and the record renderer. The WhatsApp parser, slides, meeting
tools, timer, ballot and the shared pathway catalogue stay where they are.

## C. Mixed blocks: cut only the builder part, the rest stays byte for byte

| Block | Goes |
| --- | --- |
| the pathway picture block (no id) | the two pickers and editor wraps; the shared badge art stays |
| `v329-runtime-isolation-timezone-fix` | the `generateCommunityAgenda` wrap |
| `v340-canonical-leadership-compact-wod-script` | compact Word of the Day and its editor wrap |
| `v344-agenda-slides-topics-script` | picture board, record and generate wraps |
| `v409-split-tools-live-previews` | design previews and the record and library wraps |
| `v518-ttm-numbers-js` | the TTM tool wrap |
| `v515-lazy-agenda-tools`, the Table Topics import inside the PDF library block | their TTM tool wraps become calls the module makes |
| `v582-education-tracking` | the `agendaBtcEducationRows` wrap |
| `v593-stc-parser-and-timing-autosave` | the speaker timing autosave |
| `v634-elective-level-parse` | the `standardizeAgendaProjectFields` wrap |
| `v725-meeting-workspace` | the record render wrap; the module calls its bar refresh |

Untouched: parser wraps (`v356`, `v491-education-parser`, `v531`, `v532`, `v578`, `v584`, `v594`, `v670`), slides,
timer and ballot blocks, the newer screens (`v690`, `v755`, `v765`, `v767`, `v773`), the poster code.

## D. Styles

84 style blocks (270 KB) hold only builder rules and go into `agenda-engine.css`. 31 more are mixed: only their
builder rules move. The whole-app themes (`v622-ti-theme`, `v751-shell`) are not touched.

## For you to decide

1. **Table topics pictures.** The brief lists them in the editor, so this list takes the picture board into the
   module. It means small edits in the slides-side blocks in C. The other choice is to leave the TTM tool to a
   later slides rebuild. Recommended: take it.
2. **The limits.** The brief's 33 style blocks and 1158 `!important` are lower than what the lint counts (86
   blocks that are mostly builder rules, 2,707 `!important`), because many rules are scoped to the agenda, slides and TTM
   panels together. Two blocks and 20 `!important` means rewriting that cascade with the looks unchanged.
   150 KB means halving the code. I will build for both and report the real figures; neither is certain.
3. **Word export.** The app has none: `agendaV370Word` only draws the Word of the Day box. The golden cases
   record the A4 markup, the screen HTML, the computed layout, the print page and the PDF bytes instead.

## How it is checked

- `deployment/tests/agenda_golden.js`: 249 made-up cases; hashes in `agenda_golden_v778.json`.
- `deployment/tests/agenda_checks.js`: 14 entry-point checks, all passing on v778, 0 console errors.
- `deployment/tests/agenda_engine_lint.py`: the size and removal KPIs, and unchanged parser, slides,
  meeting-tool and poster source.
