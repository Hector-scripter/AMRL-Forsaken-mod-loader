# AMLR — Forsaken Mod Manager

A Manifest V3 browser extension for Roblox (**Forsaken**) that lets players manage mods, browse or publish mods in a shared community Mod Shop, override target Place IDs on launch, and jump back into recently played mods.

## Features

- **My Mods Manager:** Toggle installed mods on/off, remove mods, view place icons, and see which Place ID will be launched.
- **Community Mod Shop (Shared Database Sync):**
  - Browse and download mods published by any AMLR user via live Supabase synchronization.
  - Publish mods directly from the shop using your detected Roblox username as the developer.
  - Edit or unpublish your own published mods (syncing edits straight to the shared shop), or export mod entries as JSON.
  - Add credits when a mod's target place belongs to someone else (with automatic place-owner checks).
  - Admin featuring support for `heitorm20003` to highlight and pin featured mods across all users.
- **Custom Place ID & Launch Hook:** Intercepts **Play** and **Jogar** buttons to launch via `roblox://` deep links with custom Place IDs and `launchData`.
- **Multi-Mod Launch Picker:** Opens a selection modal when more than one mod is enabled so you can launch a specific mod or launch all enabled mods.
- **Changelog & What's New Popup:** Automatically displays an **AMLR Changelog** modal after extension updates and adds a **What's New** button in the manager header to view release notes anytime.
- **Sidebar & Home Integration:**
  - Injects an **AMLR** button into the Roblox navigation sidebar (ignoring Sandbox, Themes, RoValra Store, and BetterBLOX mode).
  - Adds a **Mods** button right beside the Play/Jogar button to reopen the manager anytime.
  - Adds an **AMRL continue** section below **Continue / Continuar** on the home page for quick relaunches of recent mods.

## Tech Stack

- Chrome Extension (**Manifest V3**)
- Vanilla JavaScript (`content.js`, `manifest.json`)
- **Supabase** (Postgres REST API) for shared cross-user Mod Shop storage and live updates
- `chrome.storage.local` for installed mods, local fallback cache, recent play history, and seen changelog version tracking

## Installation (Unpacked)

1. Clone or download this repository.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Click **Load unpacked** and select the AMLR extension folder.
4. Refresh Roblox to load the overlay, sidebar button, and play hook.
