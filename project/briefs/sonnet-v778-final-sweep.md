# Brief for Sonnet: v778 final sweep

From Claude Opus, 31 Dec 2026. The owner approved the final sweep earlier ("ok, add the final sweep") and gave it to Sonnet today. Opus reviews and releases. Nothing goes live without the owner's yes.

## Read first
- AGENTS.md, START_HERE.md, project/DISTRICT_PLAN.md (the owner's binding rules), project/HANDOFF.md, project/DESIGN_LANGUAGE.md.

## What the sweep is
Every screen has now been rebuilt (v750–v776), but the old ChatGPT-era code is still loaded underneath: early style blocks, old markup and functions that later versions hide, rename or restyle at load time. The sweep has two jobs and nothing else:
1. **Look check.** Open every window in the app with made-up data: every sidebar screen, every tab, every sheet, pop-up, menu, empty state and the phone bottom bar. List any window that still shows the old look (old fonts, emoji rows, white boxes, yellow buttons, browser `alert()` / `confirm()` pop-ups). Fix it only if it's a small restyle with the existing v751+ classes. Otherwise list it for Opus with a screenshot path, and don't redesign it.
2. **Remove dead code.** Delete old `<style>` blocks, rules, markup and functions that nothing uses any more.
   - **Used means used anywhere** in the built file: called directly, named in an `onclick` / `oninput` string, looked up as `window[...]` or `typeof X`, replaced by a later `X=function`, matched by a selector in the current markup, or listed in a later patch.
   - **CSS:** a rule is dead when no element the app can create matches it. Check selectors against the markup, including markup built in JS template strings. When unsure, keep it.
   - **Order:** remove whole dead blocks first (biggest win, least risk), then dead functions.

## Leave alone
- **Presentations** (`#presentation-tab`, the `#presentation` player, the deck and slide functions, `v749/launcher.*`). Codex is rebuilding them in v777 at the same time.
- **Member screens still in the old look:** Club Exco (seat table) and Speeches. The owner said they're restyled last, after the rebuild, with mockups first. List them, don't change them.
- **The in-app ballot screens.** They're rebuilt with the database work.
- **Everything in `deployment/known-good/`:** WhatsApp parser, agenda builder generator, meeting timer, ballot, poster generator. Don't remove or edit their code, even if a part looks unused.
- **Data, database, sync, sign-in and the v774 table code** (`v774/db.js`). No changes to how anything is saved or loaded.

## Base and versions
- Branch `claude/v778-final-sweep` from `origin/main`, which holds v776 (live).
- Patch-folder pattern:
  - `deployment/app-patches/v778/`;
  - `deployment/app-patches/make_v778.py <input> <out>` uses `swap()` or a block remover, and each asserts exactly one match;
  - the title goes from `v776` to `v778`, and `v776-community` to `v778-community` when `__HDG_APP_RELEASE__=` is present. Accept v776 or v777 as input titles, so it also applies on top of Codex's v777.
- Build inputs, both read only (they embed real member records):
  - offline: `/private/tmp/claude-501/s/137749795439/scratchpad/rel776/HelloDivisionG_v776.html`
  - website: `/private/tmp/claude-501/s/137749795439/scratchpad/rel776/base/v776-community.html`
- Commit patch files only:
  - never commit generated HTML, member data, photos or secrets;
  - the PNG base64 check must find nothing;
  - don't touch `docs/`, Supabase, releases, Downloads or production;
  - push your branch when done.

## Test (only what the sweep touches)
- Use made-up data only. Run `__prep()` first and check `__leak().visible` = 0 before any screenshot.
- Both builds open, and every screen and tab opens with no new console errors, as the Division Director, one Area Director and a member, at 1280 and 375.
- After the removals, repeat the look check on the screens whose code you touched.
- No feature tests, no WhatsApp parser tests, and don't recheck `deployment/known-good/`.

## Report
- Size before and after: file size and gzip size for both builds, plus `<style>` and `<script>` block counts.
- What you removed, grouped by kind.
- Windows still in the old look, with screenshot paths.
- Anything you kept because you weren't sure.
