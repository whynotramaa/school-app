@AGENTS.md

# UI rules

## 1. Spacing is never cramped

- Every label, input, helper text and control reads as its own item. Nothing touches, nothing overlaps.
- Minimums: 8px label to input, 24px between fields in a form, 20px between columns, 24px card padding (32px from `sm`), 40px between page sections with a divider.
- Settings and long forms use the two-column pattern: title and one-line description on the left, fields in a card on the right. Follow `src/app/app/setup/profile-form.tsx`.
- Use the Tailwind spacing scale. No one-off pixel gaps.

## 2. Component CSS never fights layout utilities

- `src/campus/campus.css` is imported into the `components` layer, so Tailwind utilities (`flex`, `gap-*`, `p-*`, `outline-none`) always win over `.cp-*` rules. Keep it that way.
- New global CSS that sets `display`, `padding`, `margin`, `gap`, `translate` or `outline` on a class also used with utilities goes in `@layer components`.
- Never use a `translate-*` utility on an element that centers itself with the `translate` property; it overwrites both axes.
- After a layout or spacing change, take a screenshot of the page and check it before reporting done.

## 3. Page rhythm (4px grid)

- Page header: `pt-8 pb-6`, from `sm` `pt-10 pb-8`. Page body: `py-8`, from `sm` `py-10`. Gutter `px-5`, from `sm` `px-8`.
- Sections stand 48px apart (`mb-12`). Title to content is 20px. Tile and card grids use `gap-6`.
- Stat tiles share one height (`.cp-stat`, `min-height` 168px, 24px padding). Never add a row to one tile only, and never let a delta line change a tile's height.
- Money in charts and axes uses `formatCompactPaisa` (Rs 54 lakh). Full figures use `formatPaisa`.
- Long student lists get a `SearchField`.

## 4. Controls and icons

- Never use a native `<select>`. `Select` from `@/campus` is a themed listbox that follows light and dark mode and searches past eight options. It keeps a hidden native select so forms and `onChange` still work.
- Every nav item has its own icon. Check `packages/core/src/nav.ts` for a duplicate before adding one.
- Collapsed sidebar items show a tooltip (`nav-tip`). The first one waits 450ms. Moving to the next within 900ms shows it at once.
- Kanban boards drag cards between columns. The timetable never drags.
- Check roles against `docs/roles.md` before adding a nav item or an action. An owner or principal gets class tools only with the teacher role (`ctx.teaches`).

