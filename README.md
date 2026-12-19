> [!WARNING]
> **Important Notice**
>
> <img src="https://tr.rbxcdn.com/180DAY-589a2a91e1960be2906fa5c624eaf722/930/480/Image/Png/noFilter" alt="Important AMLR notice" width="280" />
>
> This extention is in danger, in the 15th of december 39 forsaken moddeds got taken down

> [!NOTE]
>
>
>
>
> if you are too lazy to install the extention, you can use it online here! https://sites.google.com/view/amlr-launcher-online/ or you can just use the EXE file over at realases!
# AMLR — Forsaken Mod Manager

A mod manager, private server launcher, and community mod shop for Roblox (**Forsaken**) that lets players manage mods, browse or publish mods in a shared community Mod Shop, override target Place IDs on launch, launch into private servers, and jump back into recently played mods.

## Features

- **My Mods Manager:** Toggle installed mods on/off, remove mods, view place icons, favorite mods (`♥ Favorite`), filter by favorites or tags, and see which Place ID will be launched.
- **Private Server Support:** Paste a Roblox private server URL (`?code=...&type=Server`, `linkCode`, or `accessCode`) or raw code in the manager footer to launch enabled mods directly into your private server.
- **Mod Links & Tags:** Attach external links (`Label | https://...`) and comma-separated tags (such as `Standalone fangame`) when publishing or editing mods, with clickable badges and tag filtering.
- **Achievements:** Track progress and unlock milestones (*First Mod Installed*, *Mod Collector*, *Standalone Creator*, *Into the Fog*, and *Favorite Curator*) inside the **Achievements** tab.
- **Developer Profiles & Live Avatars:** Click any developer's name to view their profile modal with their Roblox avatar headshot, stats, and favorited mods.
- **Community Mod Shop (Shared Database Sync):**
  - Browse and download mods published by any AMLR user via live Supabase synchronization.
  - Publish mods directly from the shop using your detected Roblox username as the developer.
  - Edit or unpublish your own published mods (syncing edits straight to the shared shop), or export mod entries as JSON.
  - Add credits when a mod's target place belongs to someone else (with automatic place-owner checks).
  - Admin featuring support for `heitorm20003` to highlight and pin featured mods across all users.
- **Custom Place ID & Launch Hook:** Intercepts **Play** and **Jogar** buttons to launch via `roblox://` deep links with custom Place IDs and `launchData`.
- **Multi-Mod Launch Picker:** Opens a selection modal when more than one mod is enabled so you can launch a specific mod or launch all enabled mods.
- **Changelog & What's New Popup:** Automatically displays an **AMLR Changelog** modal after extension updates and adds a **What's New** button in the manager header to view release notes anytime.
- **Page & Home Integration:**
  - Runs on the Roblox Home page and the Forsaken game page (`Place ID: 18687417158`).
  - Adds a **Mods** button right beside the Play/Jogar button to reopen the manager anytime.
  - Adds an **AMRL continue** section below **Continue / Continuar** on the home page for quick relaunches of recent mods.

## Tech Stack

- Chrome Extension (**Manifest V3**) and Userscript (**Tampermonkey / Violentmonkey**)
- Vanilla JavaScript (`content.js`, `manifest.json`, or userscript)
- **Supabase** (Postgres REST API) for shared cross-user Mod Shop storage and live updates
- `chrome.storage.local` (or `GM_getValue` / `GM_setValue` with `localStorage` fallback in userscript mode) for installed mods, local fallback cache, recent play history, favorites, achievements, and seen changelog version tracking

## Installation

### Chrome Extension (Unpacked)
1. Clone or download this repository.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Click **Load unpacked** and select the AMLR extension folder.
4. Refresh Roblox to load the overlay, **Mods** button, and play hook.

### Userscript (Tampermonkey / Violentmonkey)
1. Install **Tampermonkey** or **Violentmonkey** in your browser.
2. Create a new script, paste the v1.4.0 userscript code, and save.
3. Open Roblox Home or the Forsaken game page.
