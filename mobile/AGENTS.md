This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Layout and keyboard rules

- All layout numbers come from `LAYOUT` in `packages/core/src/tokens.ts` (4px grid). Gutter 20, safe-area to top bar 8, bar height 44, bar to content 24, sections 32, fields 24, card padding 24, tab bar 60, docked with a hairline top border. Never type a one-off padding or gap in a screen.
- Screens use `Page` or `ListPage`. They apply the safe-area inset, gutters and tab bar clearance. Do not add top padding inside a screen.
- Every screen with a text input scrolls inside `KeyboardAwareScrollView` (`Page` and `Sheet` already do). Docked inputs use `KeyboardAvoidingView` from `react-native-keyboard-controller`, never the React Native one.
- Scanners close the moment a code is read and report the result as a toast on the screen underneath.
- Any list of more than six students gets a search field.
- Icons are Rune Icons only, through `Icon`. Add one by mapping a name in `packages/core/scripts/icons.mjs` and running `pnpm --filter @campus/core icons`. One glyph per meaning, never the same glyph twice in a view, no sparkles. Icons mark destinations, actions and state, not subjects or decoration.
- Avatars are Inkfolk drawings through `Avatar`. Never initials.
- No shadows or elevation. Surfaces are separated by a 1px hairline border.
- Numbers are sans and tabular (`num`). The serif is for page titles, sign-in headlines and the name on the ID card.
- Home shows only what someone acts on today. Hide a row when its count is zero.
- Pastels come from `HUES` in `packages/core/src/tokens.ts` through `src/ui/hue.tsx`, and always mean something: a subject, a class, a destination or a mark. A selected control on a tinted row uses the `solid` tone, never the row's own tint.
