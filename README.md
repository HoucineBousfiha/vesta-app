# VESTA

VESTA is an AI-powered fashion platform concept that lets users see how clothes look on them before buying. Using computer vision and generative AI, VESTA takes a user's photo and realistically merges selected clothing items onto their body — respecting size, posture, lighting, and fabric behavior.

This repo is the mobile app prototype, built with **Expo** and **React Native**.

## Tech stack

- [Expo](https://expo.dev) SDK 54 / React Native 0.81
- [Expo Router](https://docs.expo.dev/router/introduction/) for file-based navigation
- TypeScript
- [`expo-glass-effect`](https://www.npmjs.com/package/expo-glass-effect) for the native iOS Liquid Glass UI (Android keeps a flat, themed design)
- [`expo-camera`](https://docs.expo.dev/versions/latest/sdk/camera/) for the custom Try On camera view, with [`expo-image-picker`](https://docs.expo.dev/versions/latest/sdk/imagepicker/) as the gallery-picker fallback

## Getting started

```bash
npm install
npm start
```

Scan the QR code with the **Expo Go** app on your phone (iOS or Android) to run it — no simulator/emulator setup required.

Other scripts:

```bash
npm run android   # expo start --android
npm run ios       # expo start --ios
npm run web       # expo start --web
```

## App structure

- **Home** — greeting header, "Try On" / "Shop" call-to-action buttons, a "From the community" feed, and a "Featured stores" carousel.
- **Explore** / **Inbox** — placeholder screens for future discovery and messaging features.
- **Try On** — a full-screen custom camera view (built on `expo-camera`, not the native camera launcher) with a shutter, flash/rotate controls, and an item picker for outfit visualization.
- **Profile** — the user's wardrobe, organized into clothing categories.

Navigation uses a custom bottom bar: a rounded pill grouping Home/Explore/Inbox/Profile, and a separate floating circular button for Try On. On iOS it renders with the native Liquid Glass material; on Android it falls back to a flat, brand-colored design.

See [CLAUDE.md](./CLAUDE.md) for architecture notes and development conventions.
