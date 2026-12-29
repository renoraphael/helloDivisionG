# Hello Division G — design language

This is the single source of truth for how every Hello Division G screen looks and behaves. It was codified on 29 Dec 2026 from the newer screens (v690 onward), the iPhone app's `DesignSystem.swift`, the owner's house style and the TI brand rules.

**Order of authority**
1. `project/TI_BRAND_CONSTITUTION.md` (colours, fonts, contrast).
2. This file.
3. The owner's general house style (private repo `house-style`). It applies only where this file says nothing. Where they differ, this file wins for Hello Division G, because the TI navy brand replaces the house-style grey.

The iPhone app leads design and the desktop leads the engine. When a pattern exists on both, the iPhone version is the reference (see `NATIVE_REVAMP.md`).

**Keep it current.** Every release that changes the UI updates this file in the same commit. A rule nobody follows is wrong: fix the rule or fix the screen.

---

## 1. Why this exists

The app grew in layers. Every page still starts from the early ChatGPT-era markup (v475 and earlier, up to about v500). About 270 later layers rename, hide and restyle that markup when the app loads. Those layers define the same thing many times over: five card radii, eleven text sizes from 11px to 16px, and four sets of colour variables (`--hdg-*`, `--v725-*`, `--v728-*`, `--v730-*`). That is why text comes out tiny and headings get clipped.

From now on, old screens are **rebuilt**, not patched (section 9). Rebuilt screens use only the tokens and components below.

---

## 2. Tokens

All values are CSS custom properties with the `--ds-` prefix, defined once in `<style id="ds-tokens">`. Screens never hard-code a colour, size or radius that exists here. Themes override the same tokens and never add new ones.

### Colour (navy theme, the default)

| Token | Value | Use |
|---|---|---|
| `--ds-canvas` | `#002A63` | Page background |
| `--ds-panel` | `#063B78` | Cards |
| `--ds-panel-2` | `#073F80` | Card inside a card, fields, rows on hover |
| `--ds-panel-pressed` | `#0A4688` | Pressed or selected row |
| `--ds-border` | `rgba(255,255,255,.14)` | 1px card and field borders, separators |
| `--ds-text` | `#FFFFFF` | Primary text |
| `--ds-text-2` | `#BDD0EA` | Secondary text: detail lines, captions, meta |
| `--ds-accent` | `#76AFFF` | Links, actions, focus ring, eyebrows |
| `--ds-primary` | `#2A5FB0` | Primary button fill, selected segment |
| `--ds-highlight` | `#F2DF74` | TI Happy Yellow: "you are here" only (current step, selected tab outline) |
| `--ds-good` | `#4FCC97` | Done, paid, qualified, good standing |
| `--ds-warn` | `#FBB315` | Needs you: due soon, missing, check this |
| `--ds-bad` | `#EB6263` | Late, lapsed, over time, failed, destructive |

**Meaning rules**
- **Amber** means "needs you" and nothing else. **Red** means late, lapsed, over or destructive. **Green** means done or fine. **Blue** means an action or a link.
- **Happy Yellow** is never a warning. It marks where you are: the current step or the selected tab.
- **Status colours on text** are for short words and figures only, never paragraphs.
- **Contrast:** at least 4.5:1 for body text. No white text on light fills.

### Colour map

**Colour has a job: status or data type, nothing else.** Everything that is neither stays neutral navy and white. No colour for decoration: not on backgrounds, headings or counts, and buttons only use the primary and secondary looks. The map is the same on every screen. Use the tokens, never a raw hex value.

**Status** (how something is doing)

| Meaning | Token | Value |
|---|---|---|
| Good | `--ds-good` | `#4FCC97` |
| Warning | `--ds-warn` | `#FBB315` |
| Bad | `--ds-bad` | `#EB6263` |
| Info and action | `--ds-accent` | `#76AFFF` |
| You are here | `--ds-highlight` | `#F2DF74` |

**Data type** (what something is). One fixed colour each. None is a status colour or close enough to be taken for one.

| Data | Token | Value |
|---|---|---|
| Members | `--ds-tint-members` | `#4FE3DC` turquoise |
| Officers | `--ds-tint-officers` | `#FF9EF0` orchid |
| Visit reports | `--ds-tint-visits` | `#CBC0FF` lavender |
| Dashboard and club goals | `--ds-tint-dashboard` | `#FFAD85` peach |
| Export and backup | `--ds-tint-export` | `#6AD4FA` cyan |
| Clubs | `--ds-tint-clubs` | `#E6CFB8` sand |
| Events and Community | `--ds-tint-events` | `#FFA3C4` pink |
| Tasks | `--ds-tint-tasks` | `#C3D3E6` steel (pale; look again when Tasks is rebuilt) |
| Contests | `--ds-tint-contests` | `#E0B4B4` dusty rose |
| TLI | `--ds-tint-tli` | `#CBE4B4` sage |

- **A type colour goes on the icon tile** (and on that type's History tag and icon). Counts and titles stay white.
- **A card with an open file** takes its type colour as a border. Other cards stay neutral.
- **Status colour appears only where it shows status:** the freshness border and date line on status tiles, status pills, warnings and destructive actions.
- **Freshness:** green within 7 days, amber within 30, red when older or never.
- Ten types are too many to tell apart by colour alone, so a type always has its icon and name too.

**Club colours.** Club colours and curated short names exist only for Division G clubs. They are used only to identify a club (badge, calendar block, left bar), never to show status.

### Type

There are two families:
- **Montserrat** for display: page and section titles, card titles, club names, big figures, eyebrows.
- **Source Sans 3** for everything else: body, labels, buttons, fields, tables. Its fallback stack is `"Source Sans 3", "Segoe UI", system-ui, sans-serif`.

On iPhone, body text uses the system font so Dynamic Type works. On desktop it is Source Sans 3.

| Token | Desktop | Phone (<640px) | Family / weight | Use |
|---|---|---|---|---|
| `--ds-type-page` | 40px / 1.1 | 30px | Montserrat 800 | One page title |
| `--ds-type-section` | 24px / 1.25 | 20px | Montserrat 700 | Section and big-card titles |
| `--ds-type-card` | 18px / 1.3 | 17px | Montserrat 700 | Card titles, club names in rows |
| `--ds-type-metric` | 32px / 1.1 | 28px | Montserrat 800, tabular | KPI figures |
| `--ds-type-body` | 16px / 1.5 | 16px | Source Sans 400 | Body text, row titles (600) |
| `--ds-type-2` | 14px / 1.45 | 14px | Source Sans 400 | Detail lines, meta, captions |
| `--ds-type-button` | 15px | 15px | Source Sans 600 | Buttons, segments, menu rows |
| `--ds-type-eyebrow` | 12px, +0.08em, uppercase | 12px | Montserrat 700 | Eyebrows above titles |
| `--ds-type-pill` | 12px | 12px | Source Sans 700 | Pills and badges |

**Type rules**
- **Minimum size.** Nothing is smaller than 13px, except eyebrows and pills at 12px bold. The sizes 11px, 11.5px, 12.5px and 13.5px are retired.
- **Figures.** All figures use tabular digits.
- **Titles.** A title wraps rather than shrinks. Never use `letter-spacing` below 0 on Montserrat, because that is what clips the first letter.

### Space, radius, depth

| Token | Value |
|---|---|
| Spacing scale | `--ds-1` 4px · `--ds-2` 8px · `--ds-3` 12px · `--ds-4` 16px · `--ds-5` 24px · `--ds-6` 32px · `--ds-7` 48px |
| `--ds-radius-card` | 18px (outer cards, sheets, pop-ups) |
| `--ds-radius-inner` | 12px (cards inside cards, fields, buttons, drop zones, segments) |
| `--ds-radius-chip` | 30% of the size (icon tiles) |
| `--ds-radius-pill` | 999px |
| `--ds-shadow-pop` | `0 18px 50px rgba(0,0,0,.45)` (pop-ups, menus and sheets only) |

**Depth rules**
- **Flat cards.** Cards are flat: a fill plus a 1px border, with no shadow.
- **Shadows.** Only pop-ups and sheets get a shadow.
- **No glass.** There is no glass or blur on content; glass is reserved for the iPhone control layer.

### Icons

- **Style:** outline SVG with a 1.75 stroke and round caps and joins, in `currentColor`.
- **Sizes:** 16px inside buttons and pills, 20px in rows and menus, 24px in icon tiles and empty states.
- **Placement:** one icon set, inline, with the icon always on the left of its label.
- **Words come first.** An icon never replaces a word unless the button also has an `aria-label` and a tooltip.
- **Same thing, same icon:** agenda = clipboard, timer = stopwatch, vote = ballot, present = play, download = arrow-down-to-tray, import = arrow-up-from-tray, members = people, club = building, task = check-circle, date = calendar.

---

## 3. Layout

- **Content width.** Content is at most 1280px wide, inside the sidebar shell.
- **Page padding.** 32px on desktop, 16px on phone.
- **Test sizes.** Every screen is checked at 1024, 1280, 1440 and 390×844.
- **Page structure:** a page title, then one grey meta line (for example "Updated 29 Dec 2026 · Membership snapshot 29 Dec 2026"), then content. Don't repeat the page title in a card below it. A screen with status tiles (Data) shows those instead of the meta line.
- **Grids** collapse to one column under 640px. Cards in a row are the same height. Status tiles stay two across on phone.
- **Phone reach.** On phone, touch targets are at least 44px. Primary actions sit at the bottom of a card, full width.
- **No overflow.** Nothing may be wider than its parent: long text wraps, and file names and IDs get an ellipsis with the full value in a tooltip.

---

## 4. Components

Each component has one look. A screen that needs something new adds it here first.

| Component | Spec |
|---|---|
| **Card** | `--ds-panel`, 1px `--ds-border`, `--ds-radius-card`. Padding 24px desktop, 16px phone. Title `--ds-type-card` or `--ds-type-section`, then an optional one-line `--ds-text-2` subtitle. One card style per page. |
| **Section header** | A 44px icon tile (neutral unless the section is one data type), the title in `--ds-type-section` and one grey line, above the section's cards. |
| **Status tile** | A button with a type-tinted icon tile (neutral if it reports on no data type), an eyebrow label, a date in 15px 700 and an age line in `--ds-type-2`. Border and a 3px left bar take the freshness colour. It jumps to the part it reports on. Six across when wide, three, then two. |
| **Eyebrow** | `--ds-type-eyebrow` in `--ds-accent`, above a title. Use it sparingly, at most one per card. |
| **Primary button** | `--ds-primary` fill, white text, `--ds-radius-inner`, 40px tall on desktop and 44px on phone, padding 0 18px, with an optional 16px icon on the left. One per card. |
| **Secondary button** | Transparent, 1px `--ds-border`, white text, same size as primary. |
| **Text action** | `--ds-accent` text with no underline. For "Change", "Open all", "Show more". |
| **Destructive** | Secondary style with `--ds-bad` text. It always asks to confirm and says what is lost. |
| **Pill** | `--ds-type-pill`, at least 22px tall, padding 0 9px, `--ds-radius-pill`. Fill is the tone at 16%, text the tone at full strength. Tones: amber = needs you, green = done, red = late/lapsed, grey (`--ds-text-2`) = information, blue outline = action. Pills are short and never cut off. |
| **Icon tile** | 36px (rows) or 44px (cards). Fill is the tone at 14%, border the tone at 32%, `--ds-radius-chip`, with a 20 or 24px icon in the tone. |
| **Row** | At least 56px tall, padding 12px 16px: icon tile or club badge, title (`--ds-type-body` 600, one line with an ellipsis or at most two), one grey detail line, value or pill on the right, chevron if it opens something. Separated by a 1px hairline, not separate boxes. |
| **KPI tile** | Eyebrow label, `--ds-type-metric` figure, optional 4px progress line in the tone, one grey detail line. |
| **Segmented control** | `--ds-panel-2` track with 4px padding and 14px radius. The selected segment is `--ds-primary` with a 10px radius. 15px 600 text. Two to four options; more becomes a menu. |
| **Stepper** | Numbered circles joined by a line. Done is a green tick, current is a `--ds-highlight` ring, upcoming is grey. Labels sit under the circles on phone. It stays inside its card at every width. |
| **Field** | Label above (14px 600 `--ds-text-2`), 44px tall input, `--ds-panel-2` fill, 1px `--ds-border`, `--ds-radius-inner`, `--ds-accent` focus ring. Helper or error text below, 14px. |
| **Drop zone** | Dashed 1.5px `--ds-border`, `--ds-radius-inner`, 24px padding, an import icon tile, "Drop the file here" and a text action "or choose a file". Wraps; never wider than its card. |
| **Disclosure ("More options")** | A text action with a chevron, closed by default. It holds settings most people never change. It opens by itself only when something inside needs attention, and then says why in one amber line. |
| **Summary card** | Shown after a choice or upload instead of a form, as one card with no boxes inside: the file row (icon tile, file name with an ellipsis, size, "Replace" as a secondary button), a hairline, one line of counts ("195 members · 14 clubs · file from 29 Dec 2026"), a green "✓ Columns recognised" line or one amber line, the one primary action, then "More options". |
| **Menu / pop-up** | At least 320px wide (460px for lists of work), `--ds-radius-card`, `--ds-shadow-pop`, rows at least 48px tall. Header with a title and one text action. Scrolls inside at most 70vh. Keyboard: arrows, Enter, Esc. On phone, full width minus 16px each side. |
| **Deck card** | A card with the deck's cover slide as a 16:9 thumbnail (an icon tile until it is drawn), the card title, one grey line, meta lines with 16px icons (slide count and time, data date), then "Present" (primary) and "PPTX" (secondary) pinned to the bottom. The deck menu uses the same list: thumbnail, title, line, meta. |
| **Sheet / drawer** | From the right on desktop (480px) and from the bottom on phone. Title, content, and actions pinned at the bottom. |
| **Warning** | One amber line with an icon, never a box. Errors that stop an action are one red line next to the action. |
| **Empty state** | A 24px icon, one sentence saying what will appear here, and the one action that fills it. |
| **Table** | Sticky header, fixed column widths, figures right-aligned and tabular. On phone, tables become rows. |

---

## 5. Words

- **Plain words.** Say what something is and what happens: "Members not in this file will be marked inactive", not "Sync mode".
- **One line of explanation, at most,** under a title. Anything longer goes behind "More options" or into help.
- **Dates** are day first: "29 Dec 2026", or "29 Dec" within the current year. No weekday unless it is needed to act. Times are 24-hour, with the time zone where clubs span WIB and WITA.
- **Club numbers** have no leading zeros: 763437.
- **Online clubs** show their meeting or registration link, never a venue or map.
- **No underlined links.** Use a text action or a pill.
- **Labels** are written in the markup itself, never swapped in at runtime by a relabelling script.
- **Wording conflicts** between iPhone and desktop are settled by date: the more recent change wins.

---

## 6. Motion

- **Durations.** Use 150–220ms for state changes and 250ms for sheets, with ease-out.
- **Purpose.** Animate only what helps you follow a change (opening, moving, appearing). Nothing loops on screen.
- **Reduced motion.** `prefers-reduced-motion` turns all of it off.

---

## 7. Behaviour patterns

- **Decide, then confirm.** Show the decision and a short summary. Details and rarely changed settings go behind "More options".
- **Checked for you.** When the app detects something (columns, clubs, dates), show the result as a ✓ line, not as a form to re-check.
- **One primary action per card.** Everything else is secondary or a text action.
- **Undo.** Imports and bulk changes show a change report afterwards with a way back.
- **Privacy in view.** Presentation mode never shows member names, e-mails or phone numbers.

---

## 8. Accessibility

- **Keyboard.** Every control can be reached and used with a keyboard, with a visible `--ds-accent` focus ring (2px, 2px offset).
- **Icon-only controls** have an `aria-label`.
- **Short labels.** Where a phone label is shortened, `aria-label` keeps the full text.
- **Text size.** Text can be zoomed to 200% without content being cut off.
- **Colour** is never the only signal: pair it with a word or icon.

---

## 9. Rebuilding an old screen

Old screens (markup from about v500 and earlier, kept alive by later patch layers) are replaced one at a time. Each rebuild is a normal numbered release.

1. **Inventory.** List what the old screen does (every button, field, handler and setting), what later layers changed, and which wording is newest. Nothing the owner uses may be lost.
2. **Rebuild.** Write new markup for the whole screen in one `<section>`, styled only with `ds-` tokens and the components above, in `<style id="vNNN-<screen>">`. Call the existing engine functions directly. Keep element ids only where other code depends on them.
   Keep the screen's existing look (icon tiles, tiles and section headers; colour follows the colour map) unless the owner asks for a new one: a rebuild replaces the code, not the design.
3. **Delete.** Remove the old section markup and every style or script layer that existed only to rename, hide or restyle that screen. List what was removed in the HANDOFF entry.
4. **Engine untouched.** Data shapes, database keys, sync, permissions, and the slide, agenda, poster and PPTX renderers do not change in a UI rebuild.
5. **Check:**
   - test at the four widths, with empty data, saved data and fresh data;
   - no "null", "NaN" or "undefined", no overflow, no text under 13px (pills and eyebrows excepted);
   - the WhatsApp parser tests pass;
   - the same inputs give the same stored results as the previous version.
6. **Update this file** if the rebuild added or changed a component.

**Rebuild order** (owner, 29 Dec 2026). Every screen is rewritten from the ground up, one screen per release. No old markup is kept, and the old code is deleted.
1. Data hub (v750)
2. Overview
3. Directory: Clubs, Officers / Exco and Members become one screen with three tabs, as on the iPhone
4. Tasks and Projects
5. Area Director home and AD visit reports
6. Contest Tracker
7. IG Calendar Generator
8. TLI Training Center
9. Community: events, calendar and meetings
10. Settings

Already newer, no rebuild needed: the meeting workspace and stage buttons (v725+), the club profile sheet (v723), the slides and Table Topics tool, and the Presentation page (v749).

**Rebuild log**

| Screen | Version | Date | Notes |
|---|---|---|---|
| Data | v750 | 29 Dec 2026 | First rebuild. Keeps the v749 layout look: Data status tiles and section headers with icon tiles. Colour follows the colour map: the import card with an open file gets a type-colour border. New screens use `class="tab ds-screen"` so old text-restyling layers skip them. The page title replaces the shell header title. |
