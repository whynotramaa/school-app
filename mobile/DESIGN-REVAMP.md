# Campus mobile UI revamp spec

Target: an app that reads like an Apple Design Award finalist (Opal, Superlist, Things, Structured). Calm, roomy, confident type, very few colors, data shown as designed objects, not as lists of rows.

References in `/tmp/claude-1000/-home-banana-Work-school-proj/fdb4ec8f-f821-45e7-9786-7f1e6782a013/scratchpad/refs/` (open them with the Read tool):
- `d0d7f3fc…jpg` Superlist welcome: big centered headline, doodle line art, stacked pill buttons.
- `61790dd3…jpg` Superlist "An email is on the way": big headline, hand-drawn arrows, resend link, outline secondary button, status toast pill at bottom.
- `5cb8a000…jpg` truck dashboard: top bar (menu circle, "Hello, Noah", bell + avatar), big white rounded card holding inset gray stat tiles where the number is big and the unit is small and gray ("68 %", "24 items"), dashed hairline separators, a three-column fact row, tick-mark progress bars, floating circular nav buttons raised off the bottom.
- `71bc6aae…jpg` delivery app: header with small gray label over a value, round search field, two big illustrated action tiles, section title + gray "See all", list cards with soft pill status, dark floating capsule tab bar with labels.

## Non-negotiables

- Keep the typography system: Matter (sans) and Season Mix (serif, display only). Season Mix has no italic.
- Brand blue `#349dff` and yellow `#FFFDB4` are accents only, never large backgrounds. Surfaces are neutral.
- Light mode is the default. Dark still works through `~/lib/appearance` (already written: `initAppearance()`, `setAppearance(pref)`, `useAppearance()`).
- No code comments, no docstrings. No tests. Do not run the app, do not take screenshots.
- Icon names must exist in `packages/core/src/icons.ts` (home calendar clock bell search filter sliders plus minus x chevron-right chevron-left chevron-down chevron-up arrow-right arrow-left more user wallet message send clipboard file chart grid menu edit trash info alert check-circle x-circle lock eye sort download upload pin phone star logout camera route shield settings sun moon monitor mail building layers heart award login sparkle refresh link copy printer arrow-up-right trend flag keyboard image idcard check users book cap bus megaphone ticket leaf door swap).
- Reuse `@campus/core` helpers. Never duplicate label maps.

## Spacing scale (use only these)

4, 8, 12, 16, 20, 24, 32, 40, 48. Page side padding 20. Gap between page sections 32. Card padding 20. Gap between a section title and its card 12. Inside text stacks: 4 between a label and its value, 8 between title and body. Rows minimum height 64. Never let two text blocks touch.

## Typography fix (the overlap bug)

On Android, Season Mix and Matter glyphs are taller than a 1.04 to 1.2 line height, so lines and siblings overlap. In `mobile/src/ui/theme.ts`, clamp the computed lineHeight: serif styles at least `size * 1.22`, sans headline/title at least `size * 1.3`, body at the token value. Add `includeFontPadding: false` and `textAlignVertical: "center"` only for Android via `Platform.select` on the base `Text`. Remove any `adjustsFontSizeToFit` from stat numbers; let them wrap or use a smaller style instead.

## Haptics

Too many. Rules: no haptic on ordinary button presses, row presses or tab switches. Keep haptics only for: success/error results of a submit (`useAct` style results), OTP verify success/error, long-press opening a row action menu, and toggles of an attendance mark. Button default `feedback` becomes `"none"`. Remove `screenListeners` tab haptic.

## Surfaces and components

- Canvas `bgCanvas` (#f6f6f7). Cards are white, radius 24, no border in light mode (use a very soft shadow: shadowColor #18181b, opacity 0.04, radius 12, offset y 4, elevation 1); keep the 1px `borderSubtle` border in dark mode.
- Inset tiles inside a card: `bgSecondary`, radius 16, padding 16.
- Separators inside cards: 1px `borderSubtle`, inset 20 from the left edge so they start at the text, not the card edge. Optional dashed variant for fact rows (`borderStyle: "dashed"`).
- Icons sit with no background tile anywhere in lists and menus. 22px, stroke color `textSecondary` (or a module color only when it carries meaning, e.g. error).
- `Row`: no icon tile, icon 22px plain, padding 20 horizontal, 16 vertical, min height 64, title `label1`, subtitle `body3` `textSecondary`, value right-aligned `title3` with tabular numbers.
- `Section` header: title `title1` (20), optional description under it, action on the right is a plain text link "See all" in `textTertiary` `label2`, not a button.
- `Stat`: drop the tinted module glyph. Layout: label `label2` `textSecondary` on top, then the value big (`headline2`, 28) with an optional unit rendered beside it in `title2` `textTertiary` (e.g. "92" + "%", "1,20,000" with "Rs" prefix small). Add a `unit` prop and a `prefix` prop. Hint `body3` `textTertiary` below. Stat used inside a white card renders as an inset gray tile; on the canvas it renders as a white card.
- Money: show `Rs` as a small gray prefix and the digits large. Provide a `Money` text helper in the UI kit built on `formatPaisa` (split the currency symbol from the digits).
- `Pill`: softer. Neutral pills use `bgSecondary` with 1px `borderSubtle`, text `label3`. Status tones keep their tint but drop the icon by default (icon only for error/overdue).
- `Progress`: tick-mark bar like the truck reference. A row of thin vertical ticks (2px wide, 14px tall, gap 3) filling the width; filled ticks `brand`, rest `borderModerate`. Keep the same props.
- `Empty`: plain 32px line icon in `textTertiary`, no tinted circle.
- `Avatar`: neutral `bgSecondary` background with `textSecondary` initials.
- Buttons: primary is ink, height 56 for `lg`, 48 for `md`, pill radius. Secondary is white with 1px `borderModerate`.

## Navigation

- Floating tab bar: custom `tabBar` for the tabs layout. A capsule floating 12px above the bottom safe area, side margins 20, height 68, radius 34, background `inkFill` (#18181b light), soft shadow. Four items, each icon 24 + label `label3`. Inactive items `#ffffff` at 55% opacity. Active item: icon and label full white plus a small 4px `highlight` (#FFFDB4) dot under the label. Smooth 200ms opacity transition, no haptic. All tab screens must add bottom padding of `insets.bottom + 68 + 12 + 24` so nothing hides behind the bar. Export that number as `TAB_BAR_SPACE` hook `useTabBarSpace()` from the UI kit.
- Tab screens hide the native header. Each tab screen draws its own top bar inside the scroll content:
  - Home: left a 44px avatar circle, then a two-line stack, small `body3` `textTertiary` Bikram Sambat date over `title1` "Hello, {first name}". Right: two 44px white circle icon buttons (search, bell that goes to notices), soft shadow like cards.
  - Other tabs: a large page title in `moment2` (Season Mix 30) with 8px top padding, plus optional right-side circle buttons.
- Pushed (stack) screens keep the native header, `bgCanvas` background, no shadow, title in Matter 600 17. Remove `headerLargeTitle` usage.

## Screens

### Splash
Native splash: `splash-icon.png` on #f6f6f7 (light) only; set app.json `userInterfaceStyle` to `"automatic"` but splash dark config removed. After fonts and session load, an in-app splash overlay: the Campus mark (a 64px rounded square, radius 20, `highlight` yellow, with "C" in Season Mix ink) centered on canvas; it scales 1 to 0.92 then the overlay fades out over 400ms with `EASE_OUT`. Respect reduced motion (just fade).

### Onboarding (first launch only, before login)
Three pages in a horizontal paging `ScrollView` (or Reanimated FlatList), stored seen-flag in SecureStore key `campus.onboarded`. Each page: centered layout like the Superlist reference. Season Mix headline 40 centered, max two lines; a short Matter body line in `textSecondary`; a hand-drawn line-art illustration made with `react-native-svg` paths in `textTertiary`/`borderIntense` strokes (doodles: circles, crosses, squiggles, a small bus, a book, a check), with one accent stroke in `brand`. Pages:
1. "Your whole school, in one place" / "Attendance, fees, exams and notices for every role."
2. "Today, at a glance" / "See what needs you first, the moment you open it."
3. "Parents stay in the loop" / "Notices, homework and bus updates reach every home."
Bottom: page dots (active dot is an 18px wide ink capsule, others 6px `borderModerate`), a primary ink `lg` button "Continue" (last page: "Get started"), and a ghost "Skip" in the top right. On finish, set the flag and go to login.

### Login (Superlist welcome reference)
Centered: Campus mark, then Season Mix 40 headline "Welcome to Campus", a doodle band illustration, then `body1` `textSecondary` two short lines "Built for schools. / Designed for people.", then the email field (large, 56 tall, radius 16, white) and primary ink button "Continue with email". Keep the email validation and the existing `authClient.emailOtp.sendVerificationOtp` call.

### OTP (Superlist "email on the way" reference)
Mark, Season Mix headline "Check your email", two hand-drawn arrows (svg) pointing down in `brand`, `body1` "We sent a 6-digit code to" + the email in `label1` on its own line. Six separate digit boxes (48x56, radius 14, white, 1px `borderModerate`, active box `inkFill` 1.5px border) driven by one hidden `TextInput` with `oneTimeCode` autofill; auto-verify at 6 digits. Under it: "Didn't get it? **Resend code**" (resend has a 30s countdown), then an outline button "Use another email". On resend success, show a bottom status pill (white, `bgSecondary` border, green dot + "A new code is on its way to …"). Haptic only on verify success/error.

### Welcome (no school yet)
Same centered visual language: mark, Season Mix headline, body copy, invites as white cards with an "Accept" ink small button, "Set up a new school" form in a white card with roomy fields, ghost sign-out at the bottom.

### Home (staff, every role; and student)
Order: top bar, then a hero "Today" card, then sections as white cards.
- Hero card (white, radius 24, padding 20): title row (`title1` "Today" + a soft pill with the role or "On duty"), small `body3` date line, then a grid of inset gray stat tiles (2 columns, gap 12) using big-number + small-unit. Owner: Collected this month, Outstanding, Enrollment, Last month. Leadership: Attendance submitted ("12/14" with "sections"), Present % , Staff absent, Substitutions. Accountant, teacher, office, transport: their existing numbers. Each tile is tappable.
- Teacher "My sections today": a white card, tick-mark progress for roll calls, then rows with soft status pills.
- Collections trend: white card, the `Columns` chart restyled (bars radius 8, inactive `bgSecondary`, current month `brand`, month labels `label3` `textTertiary`, the current value printed large above the chart with Rs prefix).
- Admissions funnel: horizontal bars restyled as tick bars or slim 6px bars with the count on the right.
- Pending approvals / incidents: a single white card with a three-column fact row (label small gray on top, value big below, centered, separated by hairlines) like the truck reference "Truck ID / Dock / Started", instead of rows with numbers.
- Absent staff: avatars row (overlapping 36px avatars with names under) or rows with avatars, never plain text rows.
- Setup steps: white card with tick progress and checklist rows (check-circle in `success` for done, an empty 20px ring for not done).
- Student home: identity card (avatar 56, name `title1`, section + roll `body3`, "ID card" small secondary button on the right), attendance + fees tiles, "Today" timetable as a vertical timeline (time column `label2` `textTertiary` 64 wide, a 2px rail with dots, subject `label1`, teacher/room `body3`), homework due as cards with a date chip, notices and events as compact rows.
- Driver: a large card with a bus line illustration and a primary "Open trips" button.

### Explore (menu tab)
Not a list of lists. Page title "Explore" in Season Mix. A round search field (white, 52 tall, radius 26, search icon) that filters modules by label. Then per section: section title `title2`, then a 2-column grid of white tiles (radius 20, padding 16, min height 104). Each tile: plain 26px line icon top-left in `textPrimary` (no background), label `label1` bottom-left, optional one-line `body3` `textTertiary` description from the nav keywords (first two keywords, capitalized). The first section's first two items render as bigger "featured" tiles (min height 132). Press scale 0.97, no haptic.

### Notices tab
Page title "Notices" in Season Mix plus a circle "+" button for publishers. Filter chips as a horizontal scroll of soft pills. Each notice is its own white card (gap 12 between cards): a small date chip and audience label in `label3` `textTertiary` on top, title `title3`, an opened count as a tick progress for publishers, emergency notices with a 3px left accent in `error` and an "Emergency" pill. Publisher shortcuts (Consent slips, Gallery) become two compact white tiles side by side with plain icons. Emergency broadcast stays a danger button.

### You (account tab)
Centered profile header: avatar 88, name `headline3`, email `body3`, role + school as a soft pill. Then white grouped cards: Schools (switcher, when more than one), Appearance (a `Segmented` with Light, Dark, System bound to `useAppearance`/`setAppearance`), Account (signed-in devices, open on the web), and a separate card with Sign out in `errorText`. Plain icons, no tiles.

## Motion

Entering: `FadeInDown` 320ms `EASE_OUT` with 40ms stagger per section, max 5 staggered items. Press: scale 0.97. Respect `useReducedMotion`. Nothing loops.

## Illustration layer (added 2026-12-01)

The layout above stays. Playfulness comes from objects and texture, never from tinted surfaces.

- `Art` (`src/ui/art.tsx`) draws soft 3D module objects in the Airbnb category-icon style, keyed by Pika icon name (clipboard, cap, calendar, book, file, wallet, megaphone, message, ticket, bus, users, user, door, shield, award, chart, trend, check-circle, grid, route, leaf, clock, settings, eye, idcard, edit, image, lock, search, sun, moon). Unknown names fall back to the line icon. Objects stand alone. Never put them on a colored tile.
- `Halftone` is the one shader: a dot field fading out of a card corner. Use it on hero cards, featured tiles and emergency notices only, at 0.3 to 0.35 opacity, in `brand` or `error`. Its parent needs `overflow: "hidden"`.
- `Spot` is a module object on a plotter line ground with a few doodle marks. `Empty` and the driver card use it.
- Line icons stay for rows, menus, buttons and the tab bar.
- `Section`, `Stat`/`Tile` and `FactRow` items take an `art` name and show the object beside the title, label or count.
- `DateStamp` is a Bikram Sambat day and month block for dated cards (notices, homework, events).
- Do not put a row of shortcut icons above the Home hero. The user rejected it.
- `Wallpaper` is a sparse school doodle pattern (2.6 stroke, 3% opacity). `Canvas` draws it behind every screen through `screenLayout` on the root and app stacks; tab scenes and pages stay transparent. Do not give a screen its own `bgCanvas` background.
- No handwritten fonts. Pecita was tried and removed; copy stays plain and professional.
- `subjectArt(name)` maps a subject name to its object (math, flask, nepali, english, globe, palette, heart, ball, laptop, music, coins, scroll, atom, leaf, fallback book). Use it wherever a subject appears.
- `Avatar` without a photo draws a cartoon mascot (`Face`): eight male and eight female archetypes (scientist, astronaut, painter, pilot, musician, athlete, scholar, explorer), picked from the person's `gender` and a name hash, both sets when gender is unknown. Pass `gender` whenever the loader has it. Archetypes only, never likenesses of real people.
- Motion: `Art pop` springs an object in, `useWiggle` tilts an object while its card is pressed, `Count` counts numbers up. All respect reduced motion.
- Loading is `SkeletonList` (shimmer, shaped like a hero card and a row card). Errors use `Problem` (offline, 403, 404, server), `app/+not-found.tsx` and the root `ErrorBoundary`.
- Timetable periods render as `PeriodCard` (time column, subject object, Now state with halftone).
