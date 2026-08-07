# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

VESTA is an Expo/React Native mobile app prototype for an AI-powered virtual try-on fashion platform. It's tested exclusively through **Expo Go** (no custom dev client / prebuild) on a physical phone via QR code — there is no simulator/emulator workflow in use.

## Commands

```
npm start          # expo start — launches Metro; scan the QR code in Expo Go
npm run android     # expo start --android
npm run ios         # expo start --ios
npm run web          # expo start --web
npx tsc --noEmit    # type-check the whole project (no separate lint/test runner is configured)
npx expo-doctor      # verify installed dependency versions match this SDK
```

There is no ESLint, Jest, or Prettier config in this repo — don't assume `npm run lint` or `npm test` exist.

If port 8081 is already taken by another process, pass `--port <n>` to the start script rather than killing the other process blindly.

## Dependency management (important — this SDK is pinned)

This project is pinned to **Expo SDK 54** (`react` 19.1.0, `react-native` 0.81.5). Always add packages with:

```
npx expo install <package>
```

not a bare `npm install <package>@latest` — the latter will pull a version meant for whatever the newest SDK is, which will not match Expo Go's bundled native binaries.

Two recurring gotchas from this exact setup:

- `npx expo install` frequently fails with an `ERESOLVE` conflict caused by an optional `react-dom`/`react-dom@19.2.x` peer pulled in transitively through `expo-router`/`@expo/devtools`. The fix used throughout this repo's history is to retry with `npm install <package>@<sdk-pinned-version> --legacy-peer-deps`.
- To find the exact SDK-54-correct version of a package (when `expo install` won't resolve it), check `node_modules/expo/bundledNativeModules.json` — that's the authoritative pin. Since the app only runs in Expo Go (not a custom dev client), a native module is only usable at all if it's listed there for this SDK version.
- After adding/removing a native module, do a full reload on the phone (not Fast Refresh) — new native modules aren't picked up by hot reload.

## Architecture

**Routing**: file-based via `expo-router`. `app/_layout.tsx` is the root: it loads the custom `Azonix` display font via `expo-font`'s `useFonts` and blocks rendering (shows a themed blank screen) until it's ready, then renders `<Stack headerShown: false>`. All actual screens live under `app/(tabs)/` (a route group, so `(tabs)` doesn't appear in the URL).

**Tab navigation is fully custom**, not the default expo-router/React Navigation tab bar. `app/(tabs)/_layout.tsx` passes `tabBar={(props) => <TabBar {...props} />}` to `<Tabs>`, and `components/TabBar.tsx` implements it as a `BottomTabBarProps`-driven component with **two visually separate floating groups**: a left rounded "pill" holding Home/Explore/Inbox/Profile (active tab gets a filled circular icon backdrop), and an independent floating circular Try On button to its right. When adding/removing/renaming a tab route, update `TAB_META` in `TabBar.tsx` to match — it's a separate lookup keyed by route name, not derived from `Tabs.Screen` options. `TabBar` renders `null` outright when the focused route is `try-on` (checked via `state.routes[state.index].name`), since that screen is a full-screen camera and needs the floating nav out of the way — easy to miss since the hide logic lives in `TabBar.tsx`, not in `try-on.tsx`.

**iOS Liquid Glass, gated by platform** — a pattern used consistently in `app/(tabs)/index.tsx` (top bar menu/notification buttons), `components/TabBar.tsx` (the pill and the Try On circle), and `app/(tabs)/try-on.tsx` (its own local `GlassIconButton` helper, used for the close/flash/expand/rotate/change/background controls): on iOS, interactive surfaces are wrapped in `<GlassView>` from `expo-glass-effect` (the real native `UIGlassEffect`/`UIVisualEffectView` API, confirmed bundled in this SDK's Expo Go build); on Android, the exact same element renders as its original flat-colored `View`/`LinearGradient` design. The gate is always a literal `Platform.OS === 'ios'` check (commonly hoisted to a local `IS_IOS` const) — never rely on `GlassView`'s own automatic fallback-to-plain-`View` behavior for cross-platform styling, since that fallback is unstyled and won't match Android's intended flat look. `GlassView` only actually renders glass on iOS 26+; older iOS silently gets a plain `View` from the library itself. Solid-color surfaces (e.g. the try-on bottom panel) intentionally opt out of this pattern and stay flat on both platforms — glass isn't used everywhere GlassView could technically apply.

**Theming**: all color values come from the single `Colors` object in `constants/theme.ts` (brand primary/secondary/accent plus semantic aliases like `text`, `textMuted`, `border`, `card`, `white`). Don't hardcode hex values in component styles — extend `theme.ts` instead. Note `Colors.background` is the page surface color (`#F6F2EE`, off-white) and is distinct from `Colors.white` (`#FFFFFF`, used for text/icons drawn on dark or colored surfaces) — the two are not interchangeable even though they look similar.

**Camera / try-on flow**: tapping Try On (bottom nav circle, or the Home CTA via `router.push('/try-on')`) goes straight into `app/(tabs)/try-on.tsx`'s own full-screen custom camera UI — no intermediate "open camera" screen. It's built on `expo-camera`'s `<CameraView>` (live preview, `useCameraPermissions()`, `takePictureAsync()`) rather than `expo-image-picker`'s native camera launcher, so the shutter, flash/rotate controls, item carousel, and bottom capture panel are all custom-drawn overlays on top of the live feed — and reuse the `IS_IOS` / `GlassView` pattern described above for the top controls and side rail. The live feed itself sits in an inset, rounded "camera card" floating on a `Colors.primary` (green) screen background, not full-bleed — and `expo-status-bar`'s `<StatusBar hidden />` is rendered for the whole screen (all branches: loading, camera, and captured-photo preview) for an immersive look, except the permission-request screen which keeps it visible. An expand/contract toggle in the top bar animates a single `Animated.Value` that drives the camera card growing to true fullscreen (margins/radius → 0) while the item carousel collapses and the bottom panel fades to transparent, leaving just the capture row floating over the feed — see `expandAnim` in `try-on.tsx` for the interpolations if extending this. Falling back to a gallery pick is handled by `expo-image-picker`'s `launchImageLibraryAsync()` (the "Change"/background/"See all" controls are UI-only placeholders — `comingSoon()` alerts — since there's no backend). Captured/picked photos only live in local component state for preview.

**Remote content**: both `app/(tabs)/index.tsx` ("From the community" / "Featured stores") and the Try On item carousel (`ITEMS` in `app/(tabs)/try-on.tsx`) use live network images (Unsplash photos, `i.pravatar.cc` avatars, Wikimedia-hosted brand logos), not bundled assets — they require network access to render and are illustrative/placeholder content, not a real backend integration.

## Known inconsistency to be aware of

`AGENTS.md` (imported by the existing `CLAUDE.md` via `@AGENTS.md`) instructs reading Expo docs for `v57.0.0`. That's stale/incorrect — this project is actually pinned to SDK 54, not 57. Don't follow that instruction; treat the SDK-54-pinned versions in `package.json` and `bundledNativeModules.json` as the source of truth.
