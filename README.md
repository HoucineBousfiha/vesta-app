# VESTA

VESTA is an AI-powered fashion platform concept that lets users see how clothes look on them before buying. Using computer vision and generative AI, VESTA takes a user's photo and realistically merges selected clothing items onto their body — respecting size, posture, lighting, and fabric behavior.

This repo is the mobile app prototype, built with **Expo** and **React Native**.

## Tech stack

- [Expo](https://expo.dev) SDK 54 / React Native 0.81
- [Expo Router](https://docs.expo.dev/router/introduction/) for file-based navigation
- TypeScript
- [`expo-glass-effect`](https://www.npmjs.com/package/expo-glass-effect) for the native iOS Liquid Glass UI (Android keeps a flat, themed design)
- [`expo-camera`](https://docs.expo.dev/versions/latest/sdk/camera/) for the custom Try On camera view, with [`expo-image-picker`](https://docs.expo.dev/versions/latest/sdk/imagepicker/) as the gallery-picker fallback
- [Supabase](https://supabase.com) for the database, authentication (email/password, and Google/Apple OAuth via a browser redirect), Storage, Realtime, and Edge Functions
- [TanStack React Query](https://tanstack.com/query/latest) with an AsyncStorage persister for cache-first, instant-feeling data loads
- [fashn.ai](https://fashn.ai) for the actual AI virtual try-on generation, called from a Supabase Edge Function (never directly from the app — see below)

## Getting started

```bash
npm install
```

### Set up Supabase

1. Create a project at [supabase.com](https://supabase.com) (free tier is fine).
2. In your project, go to **Settings > API** and copy the **Project URL** and **anon/public key**.
3. Copy `.env.example` to `.env` and paste those two values in.
4. In the Supabase dashboard, go to **SQL Editor > New query**, paste the contents of `supabase/schema.sql`, and run it. This creates the `profiles` table, the community tables (`posts`, `post_likes`, `post_comments`), a `notifications` table (populated automatically by triggers — never written to directly by the app) wired into Supabase Realtime for live like/comment alerts, a `body_photos` table for the virtual try-on feature, a `try_on_results` table for try-on history, a public `posts` Storage bucket for post images, private `body-photos` and `try-on-results` Storage buckets, Row Level Security policies for all of it, and a trigger that provisions a profile row whenever someone signs up. The script is idempotent — safe to re-run any time it changes.

### Set up Google sign-in (optional)

1. In the [Google Cloud Console](https://console.cloud.google.com), create a project (or use an existing one), then go to **APIs & Services > OAuth consent screen** and configure it (External user type is fine for testing; add your own email as a test user while it's not yet published).
2. Go to **APIs & Services > Credentials > Create Credentials > OAuth client ID**, application type **Web application**.
3. Under **Authorized redirect URIs**, add your Supabase project's callback URL: `https://<your-project-ref>.supabase.co/auth/v1/callback` (find `<your-project-ref>` in your Supabase project URL).
4. Copy the generated **Client ID** and **Client secret**.
5. In the Supabase dashboard, go to **Authentication > Sign In / Providers > Google**, enable it, and paste the Client ID and secret in.
6. Still in Supabase, go to **Authentication > URL Configuration** and add these to **Redirect URLs**: `vesta-app://**` and `exp://**`. The second one is specifically for testing in Expo Go — it uses a dynamic `exp://<your-local-ip>:<port>/--/...` URL that changes with your network, so a wildcard is needed rather than one fixed entry.

Apple sign-in uses the same "Continue with Apple" button and code path (`components/OAuthButton.tsx`, `signInWithOAuth('apple')` in `contexts/AuthContext.tsx`) but isn't wired into the sign-in/sign-up screens yet — it needs an Apple Developer Program membership to configure a Services ID in Apple's developer portal, which is enabled the same way as Google above (**Authentication > Providers > Apple** in Supabase).

### Set up Try On AI (fashn.ai)

The actual "put this garment on this person" generation is done by [fashn.ai](https://fashn.ai)'s virtual try-on API, called from two Supabase Edge Functions (`supabase/functions/try-on-submit`, `supabase/functions/try-on-status`) — never directly from the app, since that would mean shipping a paid API key inside the client bundle. See `CLAUDE.md`'s Try On AI section for how the two functions fit together.

1. Sign up at [fashn.ai](https://fashn.ai), then go to the [API dashboard](https://app.fashn.ai/api) and create an API key.
2. Install the Supabase CLI (already used ad hoc via `npx supabase`, no global install required) and log in: `npx supabase login`. This project is already linked to its Supabase project (`supabase/.temp/linked-project.json`), so `npx supabase link` shouldn't be needed unless you're pointing at a different project.
3. Set the key as a function secret (never committed, never sent to the client):
   ```bash
   npx supabase secrets set FASHN_API_KEY=your-key-here
   ```
4. Deploy both functions:
   ```bash
   npx supabase functions deploy try-on-submit
   npx supabase functions deploy try-on-status
   ```
5. Re-run this deploy step any time either function's code changes — there's no auto-deploy from this repo.

Until this is set up, tapping "Use Photo" in Try On will fail with a try-on-specific error (not a crash) once you have a front body photo — see the Try On bullet below for the body-photo prerequisite.

### Run the app

```bash
npm start
```

Scan the QR code with the **Expo Go** app on your phone (iOS or Android) to run it — no simulator/emulator setup required. If you edit `.env`, restart Metro (env vars are only read at bundler startup).

Other scripts:

```bash
npm run android   # expo start --android
npm run ios       # expo start --ios
npm run web       # expo start --web
```

## App structure

The app is **guest-first**: browsing Home/Explore/Inbox/Wardrobe doesn't require an account, and posts/comments in the community feed are visible to everyone. Signing in unlocks personalization (a dynamic greeting) and is required to actually use Try On or to post/like/comment. Account management (sign in/out, and a "Profile settings" page — coming later) lives in the side menu, not a bottom-nav tab.

- **Sign In** / **Sign Up** — email/password authentication, plus "Continue with Google" (Apple pending Developer Program setup; Google OAuth itself is a known limitation while testing in Expo Go — see `CLAUDE.md`). Presented as swipe-to-dismiss bottom sheets, reachable either as a forced step (tapping something that requires an account) or voluntarily from a guest prompt. Creating a new account (email/password) is followed by a one-time, skippable "Add a body photo" step before landing on Home.
- **Home** — greeting header (dynamic once signed in, e.g. "Hello, Jordan 👋"; generic for guests), "Try On" / "Shop" call-to-action buttons, a "From the community" carousel of the most recent posts, and a "Featured stores" carousel.
- **Explore** — the full community feed: every post, newest first, with like/comment counts and a floating button to share a new post (pick a photo, then post — no caption). Tap a post to open it and read/add comments.
- **Notifications** — the bell icon (top bar on every tab) gets a live red dot the instant someone likes or comments on one of your posts, in real time via Supabase Realtime — no polling, no separate server. Tap it for the full list.
- **Inbox** — placeholder screen for a future messaging feature.
- **Try On** — a full-screen custom camera view (built on `expo-camera`, not the native camera launcher) with a shutter, flash/rotate controls, and an item picker for outfit visualization. Requires sign-in — tapping it while signed out goes straight to the Sign In sheet instead of the camera. Capture or pick a garment photo, tap **Use Photo**, and it's sent (paired with your saved front body photo — added via Try-On Setup) to fashn.ai's virtual try-on API through a Supabase Edge Function; a short generation wait follows, then the full (uncropped) result replaces the preview with **Try Again** or **Post** — posting shares the generated image to Explore, same as a regular post. Requires a front body photo first — you'll be prompted to add one if you don't have one yet. A clock icon in the top bar opens **Try-On History** — every generated look is saved automatically, browsable as a grid, with the same Post option plus the ability to delete old ones.
- **Wardrobe** — clothing organized into categories (Tops, Bottoms, etc.); no account info here anymore.

**Side menu**: tapping the menu button (top-left on Home) slides the whole app right, revealing a drawer with your name/avatar up top (or a "Sign In" prompt as a guest), grouped links (Account, General, Support), and Sign In/Out at the bottom. Every other screen (Explore, Inbox, Wardrobe) has a consistent top bar with the same menu button, the page name, and a notification button — Home keeps its own top bar with the VESTA logo instead, and Try On keeps its own camera-specific controls.

**Profile** — reachable from the side menu's user card or its "Profile" row (requires sign-in). Shows your avatar and email, lets you edit your display name inline, and has two shortcut rows: **Try-On Setup** (your body photo status, e.g. "2 of 3 photos added") and **Try-On History** (how many looks you've saved) — tapping either opens its own dedicated screen.

**Try-On Setup** — capture or pick a front photo (required) plus optional side/back photos, stored privately per-user. Reachable from Profile, or directly from Try On itself if you try to generate a look without one yet.

Navigation uses a custom bottom bar: a rounded pill grouping Home/Explore/Inbox/Wardrobe, and a separate floating circular button for Try On. On iOS it renders with the native Liquid Glass material; on Android it falls back to a flat, brand-colored design.

See [CLAUDE.md](./CLAUDE.md) for architecture notes and development conventions.
