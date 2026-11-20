# Kenna

A personal iPhone CRM focused on memory and simple actions. It's a fresh start that replaces Been Awhile.

- Read `PRODUCT.md` for what Kenna is and the product rules already decided.
- Use the terms in `CONTEXT.md`.

## Stack

Expo SDK 58, Expo Router (routes in `src/app/`), TypeScript. Runs in Expo Go.

## Commands

Run Expo commands through `npx @expo/agent-cli` (see the `expo-overview` skill in home).

- `npx @expo/agent-cli install <pkg>`: add a package at the SDK-compatible version.
- `npx @expo/agent-cli dev --web --detach`: dev server; open `exp://<this machine's LAN IP>:8081` in Expo Go on the phone.
- `npx @expo/agent-cli dev --ios --go --tunnel --detach --wait-ready --no-open`: dev server reachable from Expo Go on any network (use this when the wifi blocks the LAN link). Open `exps://<Tunnel host>` it prints; it also serves the web build.
- `npx tsc --noEmit`: typecheck. Run before calling work done.

## Current state

People and Conversations are in-memory sample data (`src/domain/people.ts`). Real Contacts and on-device storage come next.

The UI is deliberately unstyled pending a new design: plain React Native components, system font, default colors, and only the layout styles needed to use it.
