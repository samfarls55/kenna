# Kenna

A personal iPhone CRM focused on memory and simple actions. It's a fresh start that replaces Been Awhile.

- Read `PRODUCT.md` for what Kenna is and the product rules already decided.
- Use the terms in `CONTEXT.md`.
- Follow `DESIGN.md` for anything visual: colors, type, spacing, icons, and where tokens and shared components live.

## Stack

Expo SDK 58, Expo Router (routes in `src/app/`), TypeScript. Runs in Expo Go.

## Commands

Run Expo commands through `npx @expo/agent-cli` (see the `expo-overview` skill in home).

- `npx @expo/agent-cli install <pkg>`: add a package at the SDK-compatible version.
- `npx @expo/agent-cli dev --web --detach`: dev server; open `exp://<this machine's LAN IP>:8081` in Expo Go on the phone.
- `npx @expo/agent-cli dev --ios --go --tunnel --detach --wait-ready --no-open`: dev server reachable from Expo Go on any network (use this when the wifi blocks the LAN link). Open `exps://<Tunnel host>` it prints; it also serves the web build.
- `npx tsc --noEmit`: typecheck. Run before calling work done.

## iOS check

Visual review in Kenna means the iOS check: `.github/workflows/ios-check.yml` builds the app for a real iOS simulator and runs every flow in `.maestro/` in light mode, dark mode, and the largest text size. Web screenshots don't count; the web build can't render `@expo/ui`. How the check works: `samfarls55/ios-check` (`AGENTS.md`).

- **When:** run it before handing work to Sam if the change touches UI, layout, a flow, native config or packages, or iOS system behavior (mic, speech, permissions, links, sheets, keyboard, text size). Skip it for copy, style-value-only changes, and logic covered by unit tests.
- **Before a run**, pass locally: `npx tsc --noEmit`, the unit tests, `npx expo-doctor`, `npx expo export --platform ios`.
- **Flows:** each ticket adds or updates a Maestro flow in `.maestro/` that walks its acceptance criteria. Select elements by `id` (add a `testID` to each component the flow touches), never by visible text. Follow every step with a numbered `takeScreenshot` (`03-person`). Use made-up data only: artifacts are public.
- **Run:** push the branch, then `gh workflow run ios-check --ref <branch>`. Find the run with `gh run list -w ios-check -b <branch>`, wait with `gh run watch <id>`, and get the screenshots with `gh run download <id> -n ios-check -D <dir>`. Look at them yourself.
- **Budget:** at most 2 runs per handoff. If the second fails, stop and hand off with what's failing, what you tried, and the likely cause. A failed flow leaves `hierarchy.json`, `app.log`, and `device.log` beside its screenshots.
- **Handoff:** state "iOS check: N of 2 runs used" and include the screenshots.

## Current state

People and Conversations are in-memory sample data (`src/domain/people.ts`). Real Contacts and on-device storage come next.

The design foundations are in place (`src/theme/`, brand fonts, light and dark colors, themed `Text` and `TextField`), and Today and People are designed. The other screens and most sheets still have their bare layouts and get designed one at a time.
