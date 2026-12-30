# Brief for Codex: v769 Input sheets redo

From Claude Opus, 30 Dec 2026. The owner approved the mockup ("approve the input sheets mockup") and gave it to Codex. It is built **last**, after v767 Tools → Meetings (Sonnet) and v768 Club posters (Codex) are merged.

## Read first
- AGENTS.md, START_HERE.md, project/DISTRICT_PLAN.md (the owner's binding rules), project/HANDOFF.md, project/DESIGN_LANGUAGE.md.
- Mockup: `project/mockups/input-sheets-redo/index.html`. Open it in a browser. The left list shows all 18 sheets, and each can be shown on desktop or phone. Its "Today" pictures aren't in the repository; open the sheet in the app to see today's version.

## Base and versions
- Branch `codex/v769-input-sheets` from `origin/main` **after v768 is merged**. If you start earlier, branch from the newest main and touch only the sheet code, so your patch still applies.
- Use the patch-folder pattern:
  - `deployment/app-patches/v769/` holds the css and js;
  - `deployment/app-patches/make_v769.py <input> <out>` uses `swap()`, and each asserts exactly one match;
  - set the version to v769 in the title and community name.
- Test input: the newest offline file in `~/Downloads` (`HelloDivisionG_v766.html` or later). Read it only; it embeds real member records.
- Commit patch files only:
  - never commit generated HTML, member data, photos or secrets;
  - no embedded PNG pictures: grepping the repository for the PNG base64 start (iVBOR then w0KGgo, written as one word) must find nothing;
  - do not touch `docs/`, Supabase, releases, Downloads or production;
  - push your branch when done. Opus reviews, merges and releases.

## Where the sheets are today
- The shared sheet is `hdSheet` (window.hdSheet, dialog `#hdSheet`, buttons `[data-hds=save]`), added in v753: `deployment/app-patches/v753/` and `make_v753.py`. Every add/edit form opens in it.
- Redo the **template once** (frame, header, sections, fields, footer, phone bottom sheet), then move each form onto it. Keep each form's fields, saving code and checks as they are.

## The 18 sheets (mockup ids)
| Screen | Sheets |
|---|---|
| Directory | club (tabs Club / Progress), officer, member, prospect (potential new club) |
| Settings | division (Division details, short), photo (team photo, short) |
| Area Directors | visit (add a report by hand) |
| Tasks & projects | task, assign (short), remind (short), dismiss (short), project, meeting, action (short), update (short) |
| TLI training | tli (TLI session, tabs) |
| Contests | contest (tabs Details / Team & readiness), results (contest results, short) |

## Template rules (from the approved mockup)
- **Header:** a blue "Screen · Thing" eyebrow. The title is "Add a…" when adding, or the record's name when editing. Below it, one grey line, then an outlined close button.
- **Tabs:** only on Club (Club / Progress), TLI session and Contest.
- **Sections:** a grey outline icon with a 16px title, separated by hairlines.
- **Fields:** 14px labels and 44px fields, at most 2 columns.
- **Choices:**
  - 2–4 options are a segmented choice;
  - 5 or more are a menu with a status dot (club status, officer role, TLI/contest status, prospect stage);
  - Areas are outlined chips;
  - yes/no is always a switch row;
  - imported Toastmasters numbers are plain figures, not fields.
- **Footer (pinned):**
  - left: one outlined icon, a red bin when editing (it asks first) or an eraser when adding;
  - right: Cancel plus one named blue action ("Save club", "Add officer").
- **Size:** 480px wide on desktop. Short sheets end at their content, with no empty space. The team-photo pop-up becomes a short sheet.
- **Phone:** a bottom sheet with full-width 44px buttons and no sideways scroll.
- No new fields, and nothing removed.

## Other binding UI rules
- **Screens first.** Add no new saved fields, storage keys or database changes.
- **Colours have meaning:**
  - status: green done, blue close, yellow draft or behind, red overdue, dashed still to do;
  - Area colours G1 #7CC0EA, G2 #E58A99, G3 #9FD3B8, G4 #F2C48D appear only as left edges and outlined badges, never as fills.
- **Buttons** are icons first with hover labels, in the buttons v2 sizes:
  - L 40 / M 34 / S 28px on desktop;
  - 44 / 38 / 30px on phone.
- **Icon squares** are outlined, with no dark fill. Use the app's design tokens only, no new hex colours.
- **Text size** (owner's flexible rule): 13px for body text, labels, field text and anything read on its own. 11–12px is fine for compact marks, badges and initials whose meaning is clear from their place, colour or a hover label. As part of this job, raise any sheet label or field text under 13px to 13px. Leave compact marks as they are.
- Club numbers have no leading zeros. Online-only clubs show the meeting link, never a venue or city.

## Testing (owner's rule, 30 Dec 2026)
- Test only the sheets:
  - each of the 18 opens, saves and closes;
  - Cancel and close leave the record unchanged;
  - the bin asks first;
  - the phone bottom sheet works.
- Do **not** test, open or sweep other screens, every theme, or the saved parts in `deployment/known-good/` (WhatsApp parser, agenda builder, meeting timer, ballot, poster generator).
- Load made-up data with `__prep()`, and check that `__leak().visible` is 0, before any screenshot. Never open test windows on the owner's screen.

## Report to Opus
- Branch and commit.
- Console errors on a clean load, and the leak count.
- Desktop screenshots of each of the 18 sheets, plus phone screenshots of one long sheet and one short sheet.
- Anything you left out because it needs new data.
