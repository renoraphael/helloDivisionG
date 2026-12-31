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

### Colour (four themes)

**Owner, 29 Dec 2026: "keep those 3 color for the app intact, you can make the current color as the 4th options."** Division G blue (the default), Loyal Blue and True Maroon keep their colours. Deep navy is a fourth theme in Settings (`html.theme-navy`, v751). The table below is the deep navy theme; the values marked "was" are Division G blue's, which stay. Components use the tokens, so each one takes whichever theme is on. Older screens keep their hard-coded blues in the three older themes and are pointed at the tokens only under deep navy.

**Deep navy (owner-approved mockups, 29 Dec 2026).** Every approved rebuild mockup (Data, Overview, Directory, Community) uses a deeper navy than the old royal blue. Status and type tokens do not change between themes.

| Token | Value | Use |
|---|---|---|
| `--ds-canvas` | `#0D1B2E` (was `#002A63`) | Page background |
| `--ds-sidebar` | `#0B1828` | Sidebar |
| `--ds-panel` | `#14263D` (was `#063B78`) | Cards |
| `--ds-panel-2` | `#172B44` (was `#073F80`) | Card inside a card, fields, rows on hover, empty chart tracks |
| `--ds-panel-pressed` | `#1C3350` (was `#0A4688`) | Pressed or selected row, selected sidebar item |
| `--ds-border` | `#22385A` (was `rgba(255,255,255,.14)`) | 1px card and field borders |
| `--ds-hairline` | `#1E3150` | Separators between rows |
| `--ds-text` | `#E8EDF2` (was `#FFFFFF`) | Primary text |
| `--ds-text-2` | `#9AA8B6` (was `#BDD0EA`) | Secondary text: detail lines, captions, meta |
| `--ds-accent` | `#3D8BBD` (was `#76AFFF`) | Light Loyal Blue: actions, "you", the current month, focus ring |
| `--ds-accent-2` | `#7CC0EA` | Light Loyal Blue tint: eyebrows, links on dark, gauge ticks |
| `--ds-primary` | `#3D8BBD` (was `#2A5FB0`) | Primary button fill, selected segment |
| `--ds-neutral-mark` | `#2A3D57` | Chart bars and lines that are not the highlight |
| `--ds-maroon` | `#772432` | TI True Maroon: the app logo tile and the hero glow only |

**Light Loyal Blue `#3D8BBD`** is an owner-approved exception to the TI palette ("pretty good", 29 Dec 2026): TI Loyal Blue `#004165` is too dark to read on navy, so the lighter step is used for actions and highlights. It is the only blue used for "this one" (current month, selected item, you).
| `--ds-highlight` | `#F2DF74` | TI Happy Yellow: "you are here" (current step, selected tab outline) |
| `--ds-soon` | `#F2DF74` | TI Happy Yellow: freshness "Check soon" pill and dot only |
| `--ds-good` | `#4FCC97` | Done, paid, qualified, good standing |
| `--ds-warn` | `#FBB315` | Needs you: due soon, missing, check this |
| `--ds-bad` | `#EB6263` | Late, lapsed, over time, failed, destructive |

**Meaning rules**
- **Amber** means "needs you" and nothing else. **Red** means late, lapsed, over or destructive. **Green** means done or fine. **Blue** means an action or a link.
- **Happy Yellow** marks where you are (the current step or the selected tab) and, on freshness pills and dots only, "Check soon". It is never used for any other warning.
- **Status colours on text** are for short words and figures only, never paragraphs.
- **Contrast:** at least 4.5:1 for body text. No white text on light fills.

### Colour map

**Colour means data type or status, nothing else.** Data type goes on icon tiles only. Status goes on freshness pills and dots (and on warnings and destructive actions). Everything else is neutral: counts and titles white, secondary text muted grey, change pills and buttons neutral, no colour on backgrounds or headings. The map is the same on every screen. Use the tokens, never a raw hex value.

**Status**

| Meaning | Token | Value | Words |
|---|---|---|---|
| Good | `--ds-good` | `#4FCC97` | Up to date |
| Check soon | `--ds-soon` | `#F2DF74` (TI Happy Yellow) | Check soon |
| Bad | `--ds-bad` | `#EB6263` | Needs update, Not imported yet |
| Needs you (not freshness) | `--ds-warn` | `#FBB315` | Due soon, missing, check this |

**Data type** (what something is). Each has an icon colour `--ds-tint-<type>` and an icon-tile fill `--ds-tint-<type>-bg`.

| Data | Token | Icon | Tile |
|---|---|---|---|
| Members (Loyal Blue) | `--ds-tint-members` | `#7CC0EA` | `#12405F` |
| Officers (True Maroon) | `--ds-tint-officers` | `#E58A99` | `#3D1820` |
| Visit reports (Cool Gray) | `--ds-tint-visits` | `#C3CCD3` | `#253240` |
| Dashboard and club goals | `--ds-tint-dashboard` | `#E8A87C` | `#43281A` |
| Export and backup | `--ds-tint-export` | `#7FCFC4` | `#133F3D` |
| Clubs (later rebuild) | `--ds-tint-clubs` | `#C9B79C` | `#3A3325` |
| Events and Community (later) | `--ds-tint-events` | `#D9A0D0` | `#3E2140` |
| Tasks (later) | `--ds-tint-tasks` | `#A9B4F0` | `#262C55` |
| Contests (later) | `--ds-tint-contests` | `#B9CC8A` | `#2C3A1C` |
| TLI (later) | `--ds-tint-tli` | `#D2C0E8` | `#35294A` |

- **A type colour goes on the icon tile only**, never on counts, titles, backgrounds or buttons. The one exception: a stat tile whose import is open takes its type colour as its border.
- Members, Officers and Visit reports are the owner's choices. The others are proposals, to confirm when their screen is rebuilt.
- Types are too many to tell apart by colour alone, so a type always has its icon and name too.
- **Freshness** (one shared constant, `FRESH` in the Data script, so it can be tuned): green up to 31 days since the last import, yellow 32 to 62 days, red after 62 days or never.

**Change pills** (the small "+12", "1 empty", "7 due"):
- **On the Data page they stay neutral grey.** No arrow, no green or red.
- **Green-up / red-down change pills, with an arrow and "from <period>", are only for Overview**, where up is good and down is bad.
- If the data for a pill isn't available, leave the pill out. Never invent a value.

**Club colours.** Club colours and curated short names exist only for Division G clubs. They are used only to identify a club (badge, calendar block, left bar), never to show status.

**Area colours.** Each Area has one identifying colour, taken by its place in the Area list (first Area = 1, and so on): 1 `#7CC0EA`, 2 `#E58A99`, 3 `#9FD3B8`, 4 `#F2C48D`. Today they are defined only in the Overview Area goals card (`--ag-a1` to `--ag-a4`); a screen that needs them moves them to `--ds-area-1` to `--ds-area-4` in `ds-tokens` and uses those. Like club colours, they only say which Area something belongs to: a 3px left edge, an Area badge outline, a board column edge. Never status, never a fill behind text. The badge always shows the Area code (G1) too.

**Renewal colours** (owner, 12 Dec 2026). For a member paid through month M (any month, never hard-coded): green before M; yellow for the whole of M and M+1 (the renewal window); red (lapsed) from the 1st of M+2. They change pill colours and labels only; membership counts come from the official reports.

### Type

There are two families:
- **Montserrat** for display: page and section titles, card titles, club names, big figures, eyebrows.
- **Source Sans 3** for everything else: body, labels, buttons, fields, tables. Its fallback stack is `"Source Sans 3", "Segoe UI", system-ui, sans-serif`.

On iPhone, body text uses the system font so Dynamic Type works. On desktop it is Source Sans 3.

| Token | Desktop | Phone (<640px) | Family / weight | Use |
|---|---|---|---|---|
| `--ds-type-page` | 22px / 1.2 | 22px | Montserrat 600 | One page title (from the v750 Data design) |
| `--ds-type-section` | 24px / 1.25 | 20px | Montserrat 700 | Section and big-card titles |
| `--ds-type-card` | 18px / 1.3 | 17px | Montserrat 700 | Card titles, club names in rows |
| `--ds-type-metric` | 32px / 1.1 | 28px | Montserrat 800, tabular | KPI figures |
| `--ds-type-body` | 16px / 1.5 | 16px | Source Sans 400 | Body text, row titles (600) |
| `--ds-type-2` | 14px / 1.45 | 14px | Source Sans 400 | Detail lines, meta, captions |
| `--ds-type-button` | 15px | 15px | Source Sans 600 | Buttons, segments, menu rows |
| `--ds-type-eyebrow` | 13px, +0.08em, uppercase | 13px | Montserrat 700 | Eyebrows above titles |
| `--ds-type-pill` | 13px | 13px | Source Sans 700 | Pills and badges |
| `--ds-type-stat` | 26px | 26px | Montserrat 600, tabular | Stat tile number |

**Type rules**
- **Minimum size.** Nothing is smaller than 13px. The sizes 11px, 11.5px, 12px, 12.5px and 13.5px are retired.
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

### Decoration (owner, 29 Dec 2026)

How much decoration a screen may have depends on what it is for:

| Screen | Decoration | What that means |
|---|---|---|
| Working screens (Data, Directory, Tasks, Settings, imports, tables) | None | Flat cards, colour only for type or status. |
| Overview | A bit | One hero banner at the top (see Components) with a soft True Maroon glow top left, a soft Light Loyal Blue glow bottom right and faint rings; a gradient on the one highlighted chart mark; the health dial. Everything below the hero follows the working-screen rules. |
| Presentations and slides | Very allowed | Gradients, photos, big type, illustrations and brand shapes, within the TI brand rules. |

Decoration never carries meaning: status still comes only from the status colours with a word or icon.

### Icons

- **Style:** outline SVG with a 1.75 stroke and round caps and joins, in `currentColor`.
- **Sizes:** in buttons the icon follows the button size (L 16px, M 14px, S 12px, plus 2px when it has no bubble); 20px in rows and menus, 24px in icon tiles and empty states.
- **Placement:** one icon set, inline, with the icon always on the left of its label.
- **Icons first (owner, 29 Dec 2026): "using icons only or with minimal text whenever possible".** Secondary, toolbar and row actions are icon-only round buttons. The one main action on a card keeps one or two words ("Import", "Upload CSV"). Words stay where an icon can't carry the meaning: menu values ("This term"), filter chips, segmented choices and invitations ("Sign up"). Every icon-only button has an `aria-label` and a hover/long-press tooltip with the same words.
- **Same thing, same icon** (the icon dictionary; add an icon here before using it): paste table = clipboard-text, upload CSV = file-spreadsheet, what changed = history, open / view = arrow-up-right, official site = external-link, replace = arrows-exchange, edit = pencil, add = plus, refresh = refresh, filter = adjustments-horizontal, more = dots, close = x, erase = trash, agenda = clipboard, timer = stopwatch, vote = ballot, present = play, download = arrow-down-to-tray, import = arrow-up-from-tray, members = people, club = building, task = check-circle, date = calendar, save / confirm = check, notifications (top bar tasks) = bell, settings = gear (settings), export = arrow-down-to-tray. From v757: dismiss = eye-off (asks for a reason), from the dashboard = bolt, added by hand = pencil, from a meeting = calendar, remind later = clock, done = check. A source icon says where a record came from (email = mail, by hand = pencil).

---

## 3. Layout

- **Content width.** Content is at most 1280px wide, inside the sidebar shell (232px sidebar on desktop).
- **Page padding.** 32px on desktop, 16px on phone.
- **Test sizes.** Every screen is checked at 1024, 1280, 1440 and 390×844.
- **Page structure:** a page title, then one summary pill line (or one grey meta line on screens with nothing to summarise), then content. Don't repeat the page title in a card below it.
- **Grids** collapse to one column under 640px. Cards in a row are the same height. Stat tiles stack in one column on phone.
- **Phone reach.** On phone, touch targets are at least 44px. Primary actions sit at the bottom of a card, full width.
- **No overflow.** Nothing may be wider than its parent: long text wraps, and file names and IDs get an ellipsis with the full value in a tooltip.

---

## 4. Components

Each component has one look. A screen that needs something new adds it here first.

| Component | Spec |
|---|---|
| **Card** | `--ds-panel`, 1px `--ds-border`, `--ds-radius-card`. Padding 24px desktop, 16px phone. Title `--ds-type-card` or `--ds-type-section`, then an optional one-line `--ds-text-2` subtitle. One card style per page. |
| **Summary pill line** | Under the page title: one pill with a 7px dot and the counts joined by " · " (for example "16 clubs · 195 members · 111 officer roles · last import today"). The dot takes the worst freshness among the page's stat tiles. It wraps on phone. |
| **Stat tile** | A card (`--ds-radius-inner`, 14px padding): icon tile in the type colour top left, freshness pill with a dot top right, muted label, big `--ds-type-stat` number with a muted total ("195 / 239"), a neutral change pill with a muted "· when", and one primary "Import" button, full width on phone (Buttons v2, v751). Three across, one column on phone. While its import or detail is open, the border takes the type colour; otherwise it is neutral. |
| **Icon-led history row** | 30px type-tinted icon tile, a title ("Members imported"), one muted summary line, the time on the right, and a small icon-only "What changed" button (history) only where the detail exists (otherwise the space stays empty so times line up). On phone the time moves under the title and the button stays at the right. Rows are separated by hairlines inside one card headed by a neutral icon tile and the card title. |
| **Collapsed Advanced row** | One closed card row: neutral icon tile, "Advanced", one muted line listing what is inside, chevron on the right. Rarely used tools live here. It opens into one card of **tool rows**, never a stack of boxes. |
| **Tool row** | A closed row inside that card: 30px icon tile, title, one muted line, its status pill, chevron. Its content opens below it, with no card inside the card. On narrow widths the pill goes under the title. |
| **Setting line** | One setting per line, hairlines between: muted label on the left, the value on the right. A pick from a list is the value with a chevron and no box; an unused one is muted. A choice between two is a segmented control showing both. Used for column matching and read-only facts. Two columns when wide, one when narrow. |
| **List row that opens** | Long lists (names, records) are closed rows: title, one muted line, the saved value on the right, chevron. Tapping opens the inputs or the details under it. 20 at a time, then "Show more". Never a wall of empty inputs or labelled values. |
| **Action row** | Replaced for tool menus by **Action tiles** (see *Buttons (v2)*, v751): a grid of tiles, not rows and not a cluster of buttons. |
| **Eyebrow** | `--ds-type-eyebrow` in `--ds-accent`, above a title. Use it sparingly, at most one per card. |
| **Primary / secondary button** | See *Buttons (v2)* below: sizes L/M/S, pill shape, icons first. |
| **Text action** | `--ds-accent` text with no underline. For "Change", "Open all", "Show more". |
| **Pill** | `--ds-type-pill`, at least 22px tall, padding 0 9px, `--ds-radius-pill`. Fill is the tone at 16%, text the tone at full strength. Tones: amber = needs you, green = done, red = late/lapsed, grey (`--ds-text-2`) = information, blue outline = action. Pills are short and never cut off. |
| **Icon tile** | 36px (rows) or 44px (cards); 30px in history rows and 34px in stat tiles with a 9px radius. A data type uses its `-bg` fill and icon colour; a neutral tile uses white at 6% with a border. |
| **Row** | At least 56px tall, padding 12px 16px: icon tile or club badge, title (`--ds-type-body` 600, one line with an ellipsis or at most two), one grey detail line, value or pill on the right, chevron if it opens something. Separated by a 1px hairline, not separate boxes. |
| **KPI tile** | Eyebrow label, `--ds-type-metric` figure, optional 4px progress line in the tone, one grey detail line. |
| **Segmented control** | `--ds-panel-2` track with 4px padding and 14px radius. The selected segment is `--ds-primary` with a 10px radius. 15px 600 text. Two to four options; more becomes a menu. |
| **Stepper** | Numbered circles joined by a line. Done is a green tick, current is a `--ds-highlight` ring, upcoming is grey. Labels sit under the circles on phone. It stays inside its card at every width. |
| **Field** | Label above (14px 600 `--ds-text-2`), input 36px tall on desktop and 44px on phone with regular-weight text, `--ds-panel-2` fill, 1px `--ds-border`, `--ds-radius-inner`, `--ds-accent` focus ring. Helper or error text below, 14px. |
| **Drop zone** | Dashed 1.5px `--ds-border`, `--ds-radius-inner`, 24px padding, an import icon tile, "Drop the file here" and a text action "or choose a file". Wraps; never wider than its card. |
| **Disclosure ("More options")** | A text action with a chevron, closed by default. It holds settings most people never change. It opens by itself only when something inside needs attention, and then says why in one amber line. |
| **Summary card** | Shown after a choice or upload instead of a form, as one card with no boxes inside: the file row (icon tile, file name with an ellipsis, size, "Replace" as a secondary button), a hairline, one line of counts ("195 members · 14 clubs · file from 29 Dec 2026"), a green "✓ Columns recognised" line or one amber line, the one primary action, then "More options". |
| **Menu / pop-up** | At least 320px wide (460px for lists of work), `--ds-radius-card`, `--ds-shadow-pop`, rows at least 48px tall. Header with a title and one text action. Scrolls inside at most 70vh. Keyboard: arrows, Enter, Esc. On phone, full width minus 16px each side. |
| **Deck card** | A card with the deck's cover slide as a 16:9 thumbnail (an icon tile until it is drawn), the card title, one grey line, meta lines with 16px icons (slide count and time, data date), then "Present" (primary) and "PPTX" (secondary) pinned to the bottom. The deck menu uses the same list: thumbnail, title, line, meta. |
| **Sheet / drawer** | From the right on desktop (480px) and from the bottom on phone. Title, content, and actions pinned at the bottom. Forms use the **Edit sheet** below. |
| **Edit sheet** | The standard for every add and edit form from v753 on (`hdSheet.open`). See *Edit sheet* below. |
| **Warning** | One amber line with an icon, never a box. Errors that stop an action are one red line next to the action. |
| **Empty state** | A 24px icon, one sentence saying what will appear here, and the one action that fills it. |
| **Table** | Sticky header, fixed column widths, figures right-aligned and tabular, no wrapping inside a cell. On phone, tables become rows. |
| **Avatar stack** | Up to 4 round initials avatars (28px, overlapping by 8px, 2px `--ds-panel` ring), then a "+N" chip in the same size with "+N people" as its label. Initials on `--ds-tint-members-bg` with `--ds-tint-members` text; no photos unless the owner approves a screen for photos. |

### Buttons (v2, from the template references)

**Owner approved 29 Dec 2026** (mockup: buttons-v2-mockup.html in the coder's notes folder). Fully rounded pills, filled instead of outlined, with the icon in a round bubble. Applies from v751: the shell and the Data page first, every other screen when it is rebuilt.

**Three sizes only.** Height, text, bubble, icon and padding always change together. Buttons in one row are the same size.

| Size | Desktop | Phone | Text | Bubble / icon | Padding | Use |
|---|---|---|---|---|---|---|
| **L** | 40px | 44px | 15px 600 | 28 / 16px | 0 18px | Card and form actions, split buttons, destructive |
| **M** | 34px | 38px | 14px 600 | 24 / 14px | 0 14px | Top bar, card headers, menu pills, segmented controls, chips |
| **S** | 28px | 30px | 13px 700 | 20 / 12px | 0 11px | Inside list and table rows only |

- A bubble sits the same distance from the top, side and bottom of its pill: the padding on its side is (height − bubble) / 2.
- An icon-only button is a circle exactly as wide as its height.
- On phone every button also gets a 44px tap area, even S.
- The phone floating search (52px circle) is the one fixed exception.
- **Hover labels (owner, 29 Dec 2026).** Hovering the mouse over any icon-only button shows its label: a small light pill (`--ds-text` fill, `--ds-canvas` text, 12px 600) above the icon, after about 0.35 s. The same label appears on keyboard focus and on long press on phone. Near a screen or card edge the label lines up inward so it is never cut off.

| Kind | Look |
|---|---|
| **Primary** | `--ds-primary` pill, white text, icon in a white-20% bubble. One per card. |
| **Secondary** | Dark filled (`#1F3654`) circle or pill, no outline, `--ds-accent-2` icon. |
| **Quiet** | Transparent with a 1px `#2F4A6E` inset line. For Close and Add filter. |
| **Menu pill** | `#0F1F33` with a 1px `--ds-border` inset; the value, then the chevron in its own bubble on the right. |
| **Arrow button** | Primary pill with a white arrow-up-right bubble on the right, or the arrow circle alone. Means "go and see more". |
| **Hero** | White pill with a blue bubble. Overview hero and Presentations only (decoration rule). |
| **Destructive** | `#3D1C1C` circle with `--ds-bad`-tinted trash icon. Always confirms and says what is lost. |
| **Segmented** | M-height pill track; the choice is a pill that slides. Blue for page filters, grey inside charts. Every choice keeps its word ("Months", "Areas", "Clubs"), with an optional icon in front; never icons alone (owner, 29 Dec 2026). |
| **Filter chip** | M-height pill; selected turns light (`--ds-text`) with its count in a blue bubble. |
| **Action tile** | Soft filled tile (16px radius, no border): coloured icon tile, one-word name, arrow circle. For tool menus. |

### Shell (sidebar and top bar, v751)

| Component | Spec |
|---|---|
| **Sidebar** | 232px, `--ds-sidebar`, full height, scrolls inside. Top: the app tile (32px, `--ds-maroon`, white "G") with "Hello Division G" and the tagline "One Big Family"; not clickable. Then a search field that opens the ⌘K palette, then **Overview**, then labelled groups: **Division** (Directory, Tasks & projects, Area Directors), **Programmes** (Community, TLI training, Contests), **Tools** (Presentations, IG calendar), **Recent** (the last 3 clubs opened, each with its club colour dot). Bottom, under a hairline: **Data** with a freshness dot only when not green, then the account row. Item: 36px tall, 20px icon, 15px text, `--ds-radius-inner`; selected = `--ds-panel-pressed` fill with `--ds-text`; count badge on the right (red pill for overdue, neutral otherwise). Group labels 13px `--ds-text-2`. |
| **Account row and menu** | Bottom of the sidebar: 28px initials avatar, short name, chevron up. The menu opens upward: name and role, Settings, Switch account, a rare "Viewing Division G · Change" line only for people with more than one division, and Sign out. Division switching is rare, so it never sits at the top. In the offline build the menu shows Settings only (and "Back to my own view" while previewing). |
| **Top bar** | 56px, hairline below, no fill. Left: breadcrumb ("Division G / Overview", the last part in `--ds-text`). Right: that page's own controls (filters, period, one primary action), then the notifications bell. The account, search and theme switch are not in the top bar. |
| **Phone shell** | No sidebar. The bottom tab bar stays (Overview, Clubs, Members, Community, More); Data, Settings and the account live under More. From v753 the Clubs and Members tabs open the Directory on that tab; merging them into one Directory tab is not decided. |

### Overview components (v752)

| Component | Spec |
|---|---|
| **Hero banner** | The only decorated card (see Decoration). `--ds-radius-card`, 26px 30px padding. Left: date and term week (14px muted), greeting (32px Montserrat 700), one plain sentence, then 3–4 headline numbers (22px figure, 13px muted label). Right: the health dial. On phone the dial goes under the text at 220px. |
| **Health dial** | Half-circle gauge: 61 tick marks (every 5th longer), lit ticks in `--ds-accent-2`, a 12px arc with a Light Loyal Blue gradient, the score (34px) and "Division health · ▲ N from <month>" under it. Tapping it opens the five parts with their scores. Built as one self-contained widget so it can be removed without touching the page. Formula in `OVERVIEW_HEALTH.md`. |
| **Summary note** | One card under the hero with a sparkle icon, a title ("Division summary") and at most two sentences written by rules from the data (never AI-generated), naming the weakest part first. Can be closed for the day. |
| **KPI grid** | One card split into equal cells by hairlines (4 across, 2 across under 1024px, 1 on phone). Cell: 30px neutral icon tile, label, "…" menu, `--ds-type-metric` figure with a muted total, a change pill, and a 90×28 sparkline in `--ds-accent` on the right. |
| **Change pill (Overview)** | Green up / red down with ▲ ▼ and "from <period>" or "vs last term". Neutral grey for counts with no good or bad direction ("7 due 15 Jan"). Left out when the data isn't there. |
| **Bar chart with tracks** | Every period has a full-height `--ds-panel-2` track behind its bar; bars `--ds-neutral-mark`; the current period in `--ds-accent` (Overview may use a gradient); future periods show the track only; an optional dashed comparison line ("Last term"); a value bubble above the current bar. Segmented control top right for the grouping. |
| **Progress ring** | 76px ring, 8px stroke, in the status colour of the goal (green on track, Happy Yellow check soon, red behind), the % inside, then the title, a change pill, one muted line and a 6px bar. |
| **Tick meter** | 12 small 3×14px bars in a row, lit in the row's status colour, followed by "a / b". Used in tables for "how full" values (renewed, roles filled). |
| **Status donut** | Ring split into status colours (Paid green, Due Happy Yellow, Lapsed red) with the total inside, a legend with bars on the right, and one row of per-area figures (a figure turns red only when it is the worst and below target). |
| **Goals table** | Table with a progress bar (90px, 6px, status colour) plus %, and a status pill on the right (On track / Done green, In progress yellow, Needs attention red). |
| **Funnel bars** | 3–5 vertical bars of falling height in steps of Light Loyal Blue (lightest first), each with its figure and label below. Only shown when the data for every step exists. |

---

### Directory components (v753)

| Component | Spec |
|---|---|
| **List and panel** | 360px list card beside a detail panel (300px list when the screen is narrow). The list card holds, top down: search pill with a blue "+" circle, filter chips with counts, menu pills, rows, and a muted footer line. The selected row has a 3px accent bar on the left and a raised fill. Phone (820px and under): the list fills the screen; a row opens the panel full screen with a back button. |
| **Summary line** | One row of figures above the list in place of summary tiles. The figure is 18px Montserrat in its status colour, the words muted. Longer explanations sit behind an ⓘ hover label. |
| **Row marks** | Small square-cornered labels (DCP n, CSP, R1, TLI1 x/y) in status colours; a warning in words under the name ("below 8", "no President"). Club rows lead with the club colour dot, member rows with an initials circle and end with a status dot. |
| **Detail header** | Icon or initials tile (hidden when the panel is narrow), name, one muted line, status pill, then pencil and ⋯ circles. Destructive actions sit inside ⋯. |
| **Facts and tiles** | Up to four icon facts between hairlines (2 across when narrow), then up to three tiles (1 across when narrow). |
| **Avatar stack** (shared) | Initials only, never photos. Three circles then "+N" (four show all), grey, a lighter Loyal Blue circle marks "you", the total in words beside it. Tapping opens the full list with roles. |

| **Officer row** | One line per officer: initials, name over the role, a TLI 1 and a TLI 2 mark under one column heading (icon and word; round icon marks when narrow), then the ⋯ menu. |

### Tasks & projects components (v757)

| Component | Spec |
|---|---|
| **Full-window list and panel** | On desktop (821px and wider) the list card and the detail panel fill the window height under the top bar; only the list rows and the panel scroll, so the page itself never scrolls. Use this for every list-and-panel screen. |
| **Grouped list** | Group headings in capitals (Overdue, This week, This month, Later), with a count. "Later" and "Past" start closed with "Show". Group by due date, by club or by type with a segmented control. |
| **Due pill** | Red when late, yellow within 7 days, neutral later, green when done. A late due date in the panel is also red. |
| **Short history** | A list of `[icon, text]` lines (icons from the dictionary), newest first, never dots. |

### Edit sheet (v753)

Every add and edit form is this one sheet. A screen rebuild includes its forms.

| Part | Spec |
|---|---|
| **Frame** | From the right, 560px, inset 12px; 820px and under it takes the full height from the bottom. A modal dialog: Esc, the backdrop and a page change close it. |
| **Head** | Eyebrow (where the record lives), title (the record's name, or "Add a …"), one muted line, a close circle. |
| **Body** | Sections with an icon and a title, a short note on the right where the source matters. Fields in two or three columns, one on a narrow phone. Explanations sit behind an ⓘ hover label. |
| **Controls** | Two to six choices are segments or a grid; yes/no is a switch; several names are chips; a staged choice shows a step bar. Good and bad choices take their status colour. |
| **Read-only facts** | Values that come from Toastmasters data are dashed tiles, never inputs. A club number from that data cannot be typed over. |
| **Foot** | Delete as a red icon on the left (only for a saved record), Clear as an icon where a form can be emptied, "N changes" in amber, Cancel, then one primary button named for the action. |
| **Leaving** | With unsaved changes, any way of closing asks "Discard your unsaved changes?". |
| **Help while typing** | A person's name suggests matching members. A new record that looks like an existing one says so in one amber card with the action that links them. |

### Meeting tool tabs and Community top bar (v773)

| Component | Spec |
|---|---|
| **Screen tabs in the top bar** | One segmented control centred in the top bar, the screen's picker or filters on the right; the page has no second title. Meetings: Overview, Agenda, Table Topics, Slides, Timer & Ballot, then a meeting picker ("● Club · day"). Community: Calendar, Map, Find a club, Recognition, Leaders, then the Area switch and WIB / WITA. Phone: tabs on their own full-width row, scrolling sideways if needed. Roles that had no section tabs (members, Area Director home) still have none. |
| **Three-column tool** | Choices on the left, the live result in the middle, output and checks on the right; one column under 820px with the output first. Outputs are icon circles. |
| **Checks list** | "Before you print · N": one line per missing item with a Fix or Assign button that lands on the field. |
| **Vote tally** | One row per candidate with − count +; counts are dots until shown; a candidate outside time is struck through, says why and cannot gain votes. |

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
- **Icon-only controls** have an `aria-label` and a tooltip with the same words, shown on hover, keyboard focus and long press.
- **Short labels.** Where a phone label is shortened, `aria-label` keeps the full text.
- **Text size.** Text can be zoomed to 200% without content being cut off.
- **Colour** is never the only signal: pair it with a word or icon.

---

## 9. Rebuilding an old screen

Old screens (markup from about v500 and earlier, kept alive by later patch layers) are replaced one at a time. Each rebuild is a normal numbered release.

1. **Inventory.** List what the old screen does (every button, field, handler and setting), what later layers changed, and which wording is newest. Nothing the owner uses may be lost.
2. **Rebuild.** A rebuild covers everything the screen can show: collapsed sections, "More options", Advanced and the pop-ups it opens. Nothing is carried over in its old layout. Write new markup for the whole screen in one `<section>`, styled only with `ds-` tokens and the components above, in `<style id="vNNN-<screen>">`. Call the existing engine functions directly. Keep element ids only where other code depends on them.
   Keep the screen's existing look unless the owner asks for a new one or approves a mockup; colour follows the colour map. A rebuild replaces the code, not the design.
3. **Delete.** Remove the old section markup and every style or script layer that existed only to rename, hide or restyle that screen. List what was removed in the HANDOFF entry.
4. **Engine untouched.** Data shapes, database keys, sync, permissions, and the slide, agenda, poster and PPTX renderers do not change in a UI rebuild.
5. **Check:**
   - test at the four widths, with empty data, saved data and fresh data;
   - no "null", "NaN" or "undefined", no overflow, no text under 13px (pills and eyebrows excepted);
   - the WhatsApp parser tests pass;
   - the same inputs give the same stored results as the previous version.
6. **Update this file** if the rebuild added or changed a component.

**Rebuild order** (owner, 29 Dec 2026, final order 30 Dec 2026). Every screen is rewritten from the ground up, one screen per release. No old markup is kept, and the old code is deleted.

1. Data hub (v750)
2. Sidebar and top bar shell (v751), then Overview (v752)
3. Directory: Clubs, Officers / Exco and Members on one screen with three tabs (v753)
4. Settings (owner, 30 Dec 2026: Settings first for v754)
5. Tasks and Projects
6. AD visit reports
7. Contest Tracker
8. Website sign-in speed and experience (GitHub Pages `docs/`, done by Opus)
9. IG Calendar Generator
10. TLI Training Center
11. Community: events, calendar and the Division G / District 87 maps
12. Meetings: agenda generator, timer and ballot in the Tools sidebar, with the meeting overview (moved out of Community, 30 Dec 2026)
13. Area Director home (owner, 30 Dec 2026: moved last, no AD uses it yet)

Already newer, no rebuild needed: the meeting workspace and stage buttons (v725+), the club profile sheet (v723), the slides and Table Topics tool, and the Presentation page (v749).

**Rebuild log**

| Screen | Version | Date | Notes |
|---|---|---|---|
| TLI training | v762 (built as v761 by Codex) | 30 Dec 2026 | Released in v762 with Opus polish (solid Area colour badges). Round and Area switches wrap on phones. Sessions use hdSheet, 24-hour times and the 820px breakpoint. Session controls, session list and panel, readiness checks, registration counts, club blocks and full-screen phone sheets. |
| IG calendar | v762 | 30 Dec 2026 | Top bar for period, date, copy and downloads. Setup, artwork and caption with event checklist share one screen. Layout swatches show artwork colours. Controls stack on phones. |
| Sidebar and top bar shell | v751 | 29 Dec 2026 | Built to the approved sidebar: groups, Recent, Data at the bottom, account menu with Settings; 232px; only the groups scroll on a short window. Deep navy added as a fourth theme. Until Directory is rebuilt the Division group lists Clubs, Officers and Members. |
| Contest Tracker | v762 (built as v760 by Codex) | 30 Dec 2026 | Released in v762 with Opus polish (Division G short club names on the board). Category controls wrap on phones. Event forms use hdSheet. Category switch in the top bar, one summary line, joint schedule cards with four readiness icons and separate Area podiums. Club, Area and Division placings use the shared Edit sheet with availability switches and a draft preview. Use Area colours for grouping, medal colours for places and tap controls alongside drag and drop. |
| Overview | v752 | 29 Dec 2026 | Built to the decorated mockup (v3b) with the figures the app records. Left out until the data exists: Term and Compare menus, sparklines and "from Nov" pills, monthly and last-term trend (the chart shows areas or clubs now against 1 July), guest-to-member funnel, Club contests card (TI payments takes its place), health arrow. A closed More row keeps renewals paid ahead and recognition progress. Page controls sit in the top bar, and at the top of the page on a phone. State classes are `st-good`, `st-soon`, `st-warn`, `st-bad`: plain `good`, `warn` and `bad` are restyled by old global rules. |
| Tasks & projects | v757 | 30 Dec 2026 | Built (as v755) to the approved Tasks & projects mockup: one screen with Tasks, Projects and Meetings; list with a panel on the right, full screen on a phone; per-type tile colours and due pills. Opus review added the full-window panels, icon history and the late due date. Released 30 Dec 2026. Notes and "Remind me later" on dashboard tasks work offline only until the database gets a private kind for them. |
| AD visit reports | v758 | 30 Dec 2026 | Built to the approved visit reports mockup: round switch and area filter in the top bar, a visit board with one tile per club, report list, and the report beside it (full screen on a phone). Draft tiles are yellow (status colour), not the mockup's blue. Released (v758; area colours as tokens and 13px text in v759). |
| Settings | v754 | 30 Dec 2026 | Built to the approved settings mockup: cards with a tinted icon tile each, rows with the control on the right, theme picture tiles, a switch, a storage meter; a list of sections first on a phone. Controls save as they are changed. Released. |
| Data | v750 | 29 Dec 2026 | First rebuild, to the owner-approved mockup: summary pill line, three stat tiles (Members, Officers, Visit reports), History rows, a closed Advanced row. Import opens under the tiles; Export & backup sits top right. New screens use `class="tab ds-screen"` so old text-restyling layers skip them. The page title replaces the shell header title. | Advanced and the import options rebuilt the same day. Still old: the Guided import wizard and the Erase confirmation.
| Directory | v753 | 30 Dec 2026 | Built to the Directory and edit-sheet mockups: Clubs, Officers and Members on one screen, list and panel, and one edit sheet for every add and edit form. The member edit sheet waits for its own mockup. Released. |
| Website sign-in | v756 | 30 Dec 2026 | Sign-in page in the app's dark colours, a "Welcome back" screen until the dashboard is ready, faster opening (stages 1 and 2 of the approved speed plan). Released. |
| Meetings tool tabs and Community top bar | v773 | 31 Dec 2026 | Built to the meetings and community mockups, not released. A restyle and re-house: the old panel markup stays and the parts not shown are hidden, because the parser, agenda, slides, timer and ballot engines read it. Not built: drag to move an agenda block, prompts from the theme, presenter view, Word of the Day and Club logo switches (no engine setting). |

---

## 10. Checklist for whoever builds a screen

This applies to every assistant (Claude, Codex or another). Reviews of v750–v757 kept finding the same misses, so check each one before saying a screen is done.

**Before you start**
- Read this whole file, the screen's approved mockup (in `project/mockups/` or the path the brief gives) and its brief. The mockup is the target; where the mockup and this file differ, ask.
- Inventory the old screen first (section 9, step 1). Every button, field and pop-up the owner uses must have a new home. Put the table in your report.
- Build on the newest released version: check origin/main, `project/HANDOFF.md` and the current release before you take a version number. One version number per build, with a changelog line.

**Look**
- The mockup's dashed yellow outlines are proposals; they are part of the target once the owner approved the mockup. `?clean` hides the outlines.
- Keep the screen's colours, and give each one a meaning from the colour map (status, data type, club, Area). No other colour, no plain all-blue restyle.
- Icon-only buttons for secondary actions, each with an `aria-label` and a hover label (also on focus and long press). Segmented choices and filter chips keep their words.
- One summary line under the top bar instead of KPI tiles. No hero banners on working screens.
- The top bar holds the screen's switches, filters and "+" (section 4, Shell); the page has no second title.
- Desktop list-and-panel screens fill the window (Tasks & projects components). Nothing scrolls sideways at 1024 or 390.
- No text under 13px except pills and eyebrows. No "null", "NaN", "undefined" or empty brackets.
- Club numbers without leading zeros. Online clubs show their link, never a venue or map. Dates day first, times 24-hour with the time zone.
- Every add or edit form is the Edit sheet.

**Behaviour**
- Call the existing engine functions; don't rewrite the rules, data shapes, keys or sync. The same inputs must give deep-equal stored data before and after.
- Role scope stays exactly as today: Area Directors see their own Area; read-only users get no edit controls, and the functions behind those controls refuse too, not only the hidden buttons.
- Every old link into the screen (Overview, Tasks "Opens", the bell, the calendar, slides) still lands on the right place.
- Delete the old markup and its patch layers; don't hide them.
- Anything that needs a database or website change is built behind a flag that stays off, and the report says exactly what is needed. Nobody changes Supabase, `docs/` or a release without the owner's approval.

**Checking**
- Test at 1024, 1280, 1440 and 390×844, in all four themes (at least Division G blue and deep navy in screenshots), with empty data, saved data and fresh data.
- Screenshots use the synthetic seed only. Built app files hold real member records: import the made-up data first, and never put real names in a screenshot, test or log.
- Test in a headless browser or the built-in browser pane; don't open windows on the owner's screen.
- Run the WhatsApp parser tests (0 failed), and run `git grep 'iVBORw0K''Ggo'` (the start of base64 PNG data, split in two so this line doesn't match itself). It must find nothing: no pictures in the repo.
- Report what you could not test, plainly.


### v775 · My Area and Club posters

My Area has one home for all Area Directors. Use the current Area for the badge, club edges and the existing health calculation. The Division Director can select an Area. Each goal block represents one club. A filled green block means done, blue means close or awaiting confirmation, and an outline means still needed. Use text for overdue counts and do not rely on colour alone. Only offer a President message when a phone number is available.

Club posters is a visual picker at every gallery size. A single design has a horizontal thumbnail and title. Multiple designs wrap in a grid with the selected design outlined. Use the live artwork for each thumbnail. Keep the full gallery and branding controls as disclosures. The primary action downloads the PNG. On mobile, keep search in the header clear of editing controls.

## Presentations (v777)

Use the Meetings Slides layout in the [approved mockup](mockups/presentations-mockup.html). Place the deck list beside a large live preview, with a thumbnail strip and actions below the preview. Keep the right column for data age and temporary slide switches. Omit the chooser for a single Area deck. On phones, drill into a deck and keep Present within easy reach.

Use labelled icon controls in a pill on the player. Keep the audience window free of controls, next-slide previews and clocks. Preserve the slide artwork, typography and colours across previews, projection and export. Dim skipped thumbnails only in the controls. The yellow data warning never disables Present.
