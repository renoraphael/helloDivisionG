# Brief for Codex: v783 Club posters input panel

From Claude Opus, 1 Jan 2027. The owner approved the mockup with its proposals and said: "approve with proposal, also assign to codex". The owner starts Codex themself. Opus reviews the build against the KPIs below and releases only with the owner's yes.

## In one paragraph
Tools → Club posters keeps its top part (Club, Meeting, Poster purpose), its design pictures and its Live preview. Only the inputs underneath change. Today there are nine fold-out sections with uneven headings, "Featured person" twice and a "MERGED" pill. They become **five one-line tabs** (Words · Details · People · Sign-up · Look) in the v769 sheet style, plus three approved proposals. **No input is added or removed, and every poster draws exactly as before.** This is a screen change, not an engine change.

## The target
- Mockup: `project/mockups/club-posters-inputs-mockup.html`. Open it in a browser and click each tab. It uses made-up data.
- Style rules: `project/DESIGN_LANGUAGE.md` and the v769 sheet template `project/mockups/input-sheets-redo/index.html`:
  - section title = grey outline icon + 16 px title + hairline;
  - 14 px labels, 44 px fields, at most 2 columns;
  - 2–4 choices as a segmented bar, 5+ as a menu;
  - yes/no as a switch row.
- Keep today's colours for the theme the user picked (all four app themes must still work).

### What goes where
| Tab | Sections and inputs (today's inputs, moved) |
|---|---|
| **Words** | Headline: Title, Subtitle, Word of the Day. Theme picture (drop zone + choose). |
| **Details** | When: Date, Start, End, length chips 1½ h / 2 h / 2½ h. Where: Format (In-person / Online / Hybrid segmented), Venue or platform, Address or area. Fee: currency Rp / RM / $ segmented, Members, Guests, Fee note, "Remember this fee" switch, the online-is-free hint. |
| **People** | Featured person (role menu, name, their photo), shown **once**. Prepared speakers list. |
| **Sign-up** | Registration link (with its Manual/Auto marker), Call to action, Contact name, Contact value, Instagram / social. |
| **Look** | Colours (today's preset buttons as round swatches: Club colours, Loyal Blue, True Maroon, Orange, Navy, Silver, Black). Toastmasters logo Auto / Colour / White (segmented), logo style menu (e.g. "Wordmark + Since 1924"), Upload club logo, Club tagline. |

- **Design pictures:** one row that scrolls sideways (trackpad, swipe, arrow buttons that hide at either end), with an "N of 7" count beside the "Design" label. "Show only this club's templates" and "See more templates from other clubs" stay as they are.
- **Footer:** Start over and Delete as the two icons they are today, pinned at the bottom of the panel. Delete still asks first, as today.
- **Saved meeting section:** its content (Review saved meeting changes) moves into proposal 1 below; the fold-out goes.
- On a phone (375 px) the tabs stay on one line (icons with short words), and the panel is one column.

### Approved proposals
1. **Meeting line instead of the MERGED pill:** "Filled from the 11 Nov meeting · 2 edits · Review". The date is the chosen meeting. "N edits" counts the inputs that now differ from the saved meeting, and appears only when N > 0. "Review" runs today's "Review saved meeting changes". With no meeting chosen, the line is hidden. Use plain words only, never READY / MERGED.
2. **Yellow dot on a tab** when the chosen design shows an input from that tab and the input is empty (in the mockup, End time on Details). Use the engine's existing knowledge of which fields each design draws. If that needs a change to the engine's drawing code, stop and ask.
3. **Per-speaker switch** under People → Prepared speakers: switching a speaker off leaves them off **this poster only**. It never changes the meeting record or the roster. It may be kept as one new, optional field in the poster's own draft. If the field is missing, everyone is shown, so every old draft opens as before.

## KPIs: done only when all of these hold

| # | KPI | Target | How it's measured |
|---|---|---|---|
| 1 | Same posters | **307/307** recorded cases identical (markup and PNG pixel difference 0), with proposal 3 left at its default | `deployment/tests/poster_golden.js` against `poster-golden-v778.json`, as in v779 |
| 2 | Every input kept | **every** input id that today's panel has is still there and still drives the poster; **0** added apart from proposal 3's switch | a list check in the new `poster_inputs_checks.js` comparing the ids on the base and on v783 |
| 3 | Layout | 5 tabs, each label on one line at 520 px panel width; the old fold-out sections gone; "Featured person" appears once | checks + one screenshot per tab |
| 4 | Proposals | 1: the line shows the right date and edit count, Review opens today's review, hidden with no meeting. 2: dot appears and clears with the field. 3: switch removes the speaker from the preview, the meeting record is unchanged, an old draft opens with everyone shown | one check each |
| 5 | Saved data | **0** saved field names or shapes changed (proposal 3's optional field is the one addition); a draft saved on the base build opens the same; `db.ui` still never reaches the shared save | checks |
| 6 | Not slower | preview redraw after a field change: median no slower than the base (20 changes each) | `performance.now()` |
| 7 | Clean console | **0** errors and **0** warnings from poster code during all checks, in both the offline and the website build | console read |
| 8 | Phone | at 375 px: no sideways page scroll, 44 px touch targets, tabs on one line | one check + one screenshot |
| 9 | Themes | the panel reads correctly in all four app themes | one screenshot each |
| 10 | Privacy | made-up data only; `__leak().visible` = 0 before every screenshot | Opus checks the branch |

If a KPI can't be met, stop and write why in the report instead of working around it.

## Read first
- AGENTS.md, START_HERE.md, project/DISTRICT_PLAN.md (the owner's binding rules), project/HANDOFF.md, project/DESIGN_LANGUAGE.md.
- `project/briefs/codex-v768-club-posters.md` and `codex-v779-poster-engine.md`: your earlier work on this screen and engine.
- `deployment/app-patches/v775/posters.js` (the current screen script) and `v779/poster-engine.js` / `.css` (the engine, which also builds some panel pieces such as the featured-person photo box and the section list around line 178).

## Boundaries (read before you start)

**When to start and on what**
- Finish v782 (WhatsApp parser) first, unless the owner tells you to do this one first.
- Build on the newest live version. Ask Opus which one it is and where its website input is, because v781 (Sonnet's agenda rebuild) may go live first. Read the offline input in `~/Downloads/HelloDivisionG_v7NN.html` only: it embeds real member records.
- Branch `codex/v783-poster-inputs` from `origin/main`.

**You may change**
- `deployment/app-patches/v783/` (new: the screen script and CSS for the panel)
- `deployment/app-patches/make_v783.py` (new; `swap()` / `remove()`, each asserting exactly one match; title and release name to v783)
- Inside the poster engine, **only** the code that builds or moves panel elements (sections, summaries, the person-photo box, the speakers list), and only through `make_v783.py`. Never change the drawing code, `LAYOUTS`, `CLUB_LAYOUTS` or the export.
- New test files: `deployment/tests/poster_inputs_checks.js`
- `project/briefs/v783-report.md` (new), and a short entry at the top of `project/HANDOFF.md`

**You must not change**
- Any other file: no `docs/`, no other `make_v*.py`, no `deployment/known-good/`, no SQL or migrations, no `poster-golden-v778.json`.
- How any poster looks (KPI 1).
- The top of the screen (Club, Meeting, Poster purpose), the design pictures themselves, the Live preview, or the top-bar icons.
- Any other screen or engine: the agenda (v781), WhatsApp parser (v782), Meetings, IG calendar, presentations.
- Input ids, saved field names or the meeting record.

**You must not do**
- Release, upload, push to `main`, merge a PR, or touch Supabase. Opus does all of that, only after the owner's yes.
- Put real names, phone numbers, emails, links or member records in any committed file, test, screenshot or commit message. Use made-up data only (project/DISTRICT_PLAN.md rule 8).
- Commit generated HTML, poster pictures or screenshots built from a release input. Grepping the repository for the PNG base64 start (iVBOR then w0KGgo, as one word) must find nothing.
- Add a field, remove a field, or rename a label beyond what the mockup shows.
- Test or recheck other screens or engines. The owner's rule: test only what is being rebuilt.

**Stop and ask Opus (do not decide alone) when**
- A golden case can't stay identical. Never re-record a case to make it pass.
- An input in today's panel doesn't fit any tab in the table above.
- Proposal 2 or 3 needs a change to the engine's drawing code or to the meeting record.
- Anything outside the "may change" list seems to need a change, or you want to keep an old block this brief would remove.
- You find an old fault: write it down with made-up data, and fix it only after Opus says yes, in its own commit.

## Report contents (`project/briefs/v783-report.md`)
- Each KPI with its measured result.
- The input-id list check (base vs v783).
- Screenshots described (not committed if built from release data): each tab, phone, four themes.
- Anything you stopped on and what Opus answered.
- Push the branch `codex/v783-poster-inputs` when done and tell the owner it is ready for Opus to review.
