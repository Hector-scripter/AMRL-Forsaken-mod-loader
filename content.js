(() => {
  const EXTENSION_VERSION = "1.4.0";
  const GITHUB_REPO_URL = "https://github.com/Hector-scripter/AMRL-Forsaken-mod-loader/tree/main";
  const DANGER_ALERT_IMAGE_URL =
    "https://tr.rbxcdn.com/180DAY-589a2a91e1960be2906fa5c624eaf722/930/480/Image/Png/noFilter";
  const DANGER_ALERT_MESSAGE =
    "This extention is in danger, in the 15th of december 39 forsaken moddeds got taken down";
  const DANGER_ALERT_STORAGE_KEY = "amlrDismissedDangerAlert_39forsaken";
  const BANNED_USERNAMES = ["hytok0"];

  const CHANGELOG_ENTRIES = [
    {
      version: "1.4.0",
      date: "New Update",
      highlights: [
        "Private Server Support: Paste any Roblox private server link or linkCode/accessCode in the manager footer to launch enabled mods directly into your private server.",
        "Mod Links: Developers can attach external links (wikis, Discord servers, guides, or repos) to mods, displayed as clickable badges on mod cards.",
        "Mod Tags: Add comma-separated tags or quick-add 'Standalone fangame' when publishing or editing mods, view tag badges on mod cards, and filter by tag.",
        "Achievements: Track unlocked milestones and launch/install/publish progress inside the Achievements tab.",
        "Developer Profiles & Live Avatars: Click any mod developer's name to view their Roblox headshot, stats, and favorited mods."
      ]
    },
    {
      version: "1.3.0",
      date: "Previous Update",
      highlights: [
        "Mod Place Badges: Automatically fetches badges from each mod's target Place ID and displays them on mod cards with links to Roblox badge pages.",
        "Favorite Mods: Bookmark your favorite mods with the heart button in My Mods or Mod Shop to pin them to the top.",
        "Favorites Filter: Toggle 'Favorites Only' in My Mods to quickly view just your favorited mods."
      ]
    },
    {
      version: "1.2.0",
      date: "Previous Update",
      highlights: [
        "Place Events on Mods: Automatically fetches active and upcoming Roblox events from each mod's target Place ID and displays them right on mod cards.",
        "Direct Event Links: Click any event badge on a mod card to view the official Roblox event page.",
        "Page-Specific Scope: AMLR now runs exclusively on the Roblox Home page and the Forsaken game page.",
        "Cleaner Navigation: Removed the sidebar shortcut button; access AMLR via the Mods button beside Play on Forsaken or Open Menu in AMRL continue."
      ]
    },
    {
      version: "1.1.0",
      date: "Previous Update",
      highlights: [
        "Shared Mod Shop: Published mods now sync across all users via the live database.",
        "Live Editing & Featuring: Authors can edit their published mods directly, and featured mods stay pinned at the top.",
        "AMRL Continue Row: Quickly relaunch recently played mods straight from the Roblox Home page.",
        "Multi-Mod Launch Picker: Choose a single mod or launch all enabled mods together when clicking Play."
      ]
    },
    {
      version: "1.0.0",
      date: "Initial Release",
      highlights: [
        "Added AMLR Forsaken Manager panel, local mod toggling, target Place ID redirection, and Mod Shop publishing."
      ]
    }
  ];

  const ACHIEVEMENT_DEFINITIONS = [
    {
      id: "first-install",
      title: "First Mod Installed",
      description: "Install at least 1 mod from the Mod Shop.",
      icon: "📦",
      goal: 1
    },
    {
      id: "mod-collector",
      title: "Mod Collector",
      description: "Have 3 or more mods installed in My Mods.",
      icon: "🎒",
      goal: 3
    },
    {
      id: "standalone-creator",
      title: "Standalone Creator",
      description: "Publish a mod tagged with 'Standalone fangame'.",
      icon: "🛠️",
      goal: 1
    },
    {
      id: "first-launch",
      title: "Into the Fog",
      description: "Launch a game or mod through AMLR at least once.",
      icon: "🚀",
      goal: 1
    },
    {
      id: "favorite-curator",
      title: "Favorite Curator",
      description: "Favorite at least 2 mods.",
      icon: "♥",
      goal: 2
    }
  ];

  const DEFAULT_PLACE_ID = "18687417158";
  const SHOP_CATALOG_URL = "";
  const FEATURE_ADMIN_USERNAME = "heitorm20003";
  const MAX_RECENT_ITEMS = 12;

  const SUPABASE_URL = "https://agnjmpiikzfxsqmoqsma.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_byearH-TOqEq_doBiHeZ_g_ECe3Bpvo";

  const DEFAULT_INSTALLED_MODS = [];

  let activeTab = "installed";
  let showOnlyFavorites = false;
  let selectedTagFilter = "";
  let remoteShopMods = [];
  let cachedRobloxUsername = null;
  let editingModId = null;
  let lastCheckedHref = "";
  const placeDetailsCache = new Map();
  const placeIconCache = new Map();
  const placeEventsCache = new Map();
  const placeBadgesCache = new Map();
  const badgeIconCache = new Map();
  const devUserCache = new Map();
  const devAvatarCache = new Map();

  const AMLR_BANNER = [
    "  █████╗ ███╗   ███╗██╗     ██████╗ ",
    " ██╔══██╗████╗ ████║██║     ██╔══██╗",
    " ███████║██╔████╔██║██║     ██████╔╝",
    " ██╔══██║██║╚██╔╝██║██║     ██╔══██╗",
    " ██║  ██║██║ ╚═╝ ██║███████╗██║  ██║",
    " ╚═╝  ╚═╝╚═╝     ╚═╝╚══════╝╚═╝  ╚═╝"
  ].join("\n");

  console.log(`${AMLR_BANNER}\nAMLR started!`);

  function parsePrivateServerInput(rawInput) {
    const trimmed = String(rawInput || "").trim();
    if (!trimmed) {
      return { raw: "", type: "", code: "", placeId: "" };
    }

    if (/^https?:\/\//i.test(trimmed) || /^roblox:\/\//i.test(trimmed)) {
      try {
        const normalizedUrlStr = trimmed.replace(/^roblox:\/\//i, "https://roblox.local/");
        const parsed = new URL(normalizedUrlStr);
        const params = parsed.searchParams;

        const pathPlaceMatch = parsed.pathname.match(/\/games\/(\d+)/i);
        const extractedPlaceId =
          params.get("placeId") || (pathPlaceMatch ? pathPlaceMatch[1] : "");

        const accessCode =
          params.get("accessCode") || params.get("reservedServerAccessCode");
        if (accessCode && accessCode.trim()) {
          return {
            raw: trimmed,
            type: "accessCode",
            code: accessCode.trim(),
            placeId: /^\d+$/.test(String(extractedPlaceId || "")) ? String(extractedPlaceId) : ""
          };
        }

        const linkCode =
          params.get("privateServerLinkCode") || params.get("linkCode");
        if (linkCode && linkCode.trim()) {
          return {
            raw: trimmed,
            type: "linkCode",
            code: linkCode.trim(),
            placeId: /^\d+$/.test(String(extractedPlaceId || "")) ? String(extractedPlaceId) : ""
          };
        }

        const shareCode = params.get("code");
        const shareType = (params.get("type") || "").toLowerCase();
        if (
          shareCode &&
          shareCode.trim() &&
          (parsed.pathname.toLowerCase().includes("share") || shareType === "server")
        ) {
          return {
            raw: trimmed,
            type: "shareCode",
            code: shareCode.trim(),
            placeId: /^\d+$/.test(String(extractedPlaceId || "")) ? String(extractedPlaceId) : ""
          };
        }
      } catch (_) {}
    }

    const cleanedCode = trimmed.replace(/^["']+|["']+$/g, "").trim();
    if (/^[a-zA-Z0-9_-]{6,120}$/.test(cleanedCode)) {
      const type = /^[0-9a-f]{32}$/i.test(cleanedCode) ? "shareCode" : "linkCode";
      return {
        raw: trimmed,
        type,
        code: cleanedCode,
        placeId: ""
      };
    }

    return { raw: trimmed, type: "", code: "", placeId: "" };
  }

  function getPrivateServerConfig(callback) {
    chrome.storage.local.get(
      { amlrPrivateServerConfig: { raw: "", type: "", code: "", placeId: "" } },
      (data) => {
        const cfg = data.amlrPrivateServerConfig || {};
        callback({
          raw: String(cfg.raw || ""),
          type: String(cfg.type || ""),
          code: String(cfg.code || ""),
          placeId: String(cfg.placeId || "")
        });
      }
    );
  }

  function savePrivateServerConfig(rawInput, callback) {
    const parsed = parsePrivateServerInput(rawInput);
    chrome.storage.local.set({ amlrPrivateServerConfig: parsed }, () => {
      if (callback) callback(parsed);
    });
  }

  function normalizeTags(input) {
    const rawList = Array.isArray(input)
      ? input
      : typeof input === "string"
        ? input.split(",")
        : [];
    const seen = new Set();
    const result = [];
    rawList.forEach((item) => {
      const cleaned = String(item || "")
        .trim()
        .replace(/\s+/g, " ");
      if (!cleaned) return;
      const key = cleaned.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      result.push(cleaned);
    });
    return result;
  }

  function inferLinkLabel(urlObj, customLabel) {
    const trimmedLabel = String(customLabel || "")
      .trim()
      .replace(/\s+/g, " ");
    if (trimmedLabel) return trimmedLabel;

    const host = urlObj.hostname.replace(/^www\./i, "").toLowerCase();
    const path = urlObj.pathname.toLowerCase();
    if (host.includes("fandom.com") || host.includes("wiki") || path.includes("/wiki")) {
      return "Wiki";
    }
    if (host.includes("discord.gg") || host.includes("discord.com")) return "Discord";
    if (host.includes("youtube.com") || host.includes("youtu.be")) return "YouTube";
    if (host.includes("github.com")) return "GitHub";
    if (host.includes("roblox.com")) return "Roblox";
    if (host.includes("trello.com")) return "Trello";
    return host;
  }

  function normalizeModLinks(input) {
    let entries = [];
    if (Array.isArray(input)) {
      entries = input;
    } else if (typeof input === "string") {
      const trimmed = input.trim();
      if (trimmed.startsWith("[")) {
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) entries = parsed;
        } catch (_) {
          entries = trimmed.split(/[\n,]+/);
        }
      } else {
        entries = trimmed.split(/[\n,]+/);
      }
    }

    const seenUrls = new Set();
    const result = [];

    entries.forEach((entry) => {
      let rawLabel = "";
      let rawUrl = "";

      if (entry && typeof entry === "object") {
        rawLabel = String(entry.label || entry.title || entry.name || "").trim();
        rawUrl = String(entry.url || entry.href || entry.link || "").trim();
      } else if (typeof entry === "string") {
        const cleanStr = entry.trim();
        if (!cleanStr) return;
        const pipeIdx = cleanStr.indexOf("|");
        if (pipeIdx > 0) {
          rawLabel = cleanStr.slice(0, pipeIdx).trim();
          rawUrl = cleanStr.slice(pipeIdx + 1).trim();
        } else {
          rawUrl = cleanStr;
        }
      }

      if (!rawUrl) return;
      if (!/^https?:\/\//i.test(rawUrl) && /^[a-z0-9.-]+\.[a-z]{2,}/i.test(rawUrl)) {
        rawUrl = `https://${rawUrl}`;
      }

      try {
        const parsedUrl = new URL(rawUrl);
        if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") return;
        const href = parsedUrl.href;
        const dedupeKey = href.toLowerCase();
        if (seenUrls.has(dedupeKey)) return;
        seenUrls.add(dedupeKey);
        result.push({
          label: inferLinkLabel(parsedUrl, rawLabel),
          url: href
        });
      } catch (_) {}
    });

    return result.slice(0, 6);
  }

  function formatLinksForInput(links) {
    return normalizeModLinks(links)
      .map((item) => `${item.label} | ${item.url}`)
      .join(", ");
  }

  function isBannedUsername(username) {
    if (typeof username !== "string") return false;
    const normalized = username.trim().replace(/^@/, "").toLowerCase();
    return Boolean(normalized) && BANNED_USERNAMES.includes(normalized);
  }

  function isHomePage() {
    const path = window.location.pathname.toLowerCase();
    return path === "/" || path === "/home" || /^\/[a-z]{2}(?:-[a-z]{2})?\/home\/?$/.test(path);
  }

  function isForsakenPage() {
    const path = window.location.pathname.toLowerCase();
    return new RegExp(
      `^(?:\\/[a-z]{2}(?:-[a-z]{2})?)?\\/games\\/${DEFAULT_PLACE_ID}(?:\\/|$)`
    ).test(path);
  }

  function isAllowedAmlrPage() {
    return isHomePage() || isForsakenPage();
  }

  function cleanupInjectedAmlrUi() {
    [
      "amlr-ext-panel",
      "amlr-continue-section",
      "amlr-open-mods-btn",
      "amlr-mod-picker-modal",
      "amlr-changelog-modal",
      "amlr-dev-profile-modal",
      "amlr-danger-modal"
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });
  }

  function enforceBanIfNeeded(username) {
    if (isBannedUsername(username)) {
      cleanupInjectedAmlrUi();
      return true;
    }
    return false;
  }

  function hasSupabaseConfig() {
    return Boolean(
      SUPABASE_URL &&
        SUPABASE_ANON_KEY &&
        /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(SUPABASE_URL.trim())
    );
  }

  function getSupabaseHeaders(extra = {}) {
    const key = SUPABASE_ANON_KEY.trim();
    const headers = {
      apikey: key,
      ...extra
    };
    if (key.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${key}`;
    }
    return headers;
  }

  function mapDbRowToMod(row, isRemote = true) {
    return {
      id: String(row.id),
      name: String(row.name || ""),
      version: String(row.version || "1.0"),
      author: String(row.author || "Unknown"),
      credits: row.credits ? String(row.credits).trim() : "",
      description: String(row.description || ""),
      tags: normalizeTags(row.tags),
      links: normalizeModLinks(row.links),
      placeId: row.place_id
        ? String(row.place_id).trim()
        : row.placeId
          ? String(row.placeId).trim()
          : "",
      featured: Boolean(row.featured),
      isRemote
    };
  }

  function mapModToDbPayload(mod, options = { includeTags: true, includeLinks: true }) {
    const payload = {
      id: String(mod.id),
      name: String(mod.name),
      version: String(mod.version || "1.0"),
      author: String(mod.author || "Unknown"),
      credits: String(mod.credits || "").trim(),
      description: String(mod.description || ""),
      place_id: mod.placeId ? String(mod.placeId).trim() : "",
      featured: Boolean(mod.featured)
    };
    if (options.includeTags) {
      payload.tags = normalizeTags(mod.tags);
    }
    if (options.includeLinks) {
      payload.links = normalizeModLinks(mod.links);
    }
    return payload;
  }

  async function fetchSupabaseMods() {
    if (!hasSupabaseConfig()) return null;
    const baseUrl = SUPABASE_URL.trim().replace(/\/+$/, "");
    const url = `${baseUrl}/rest/v1/mods?select=*&order=featured.desc,created_at.desc`;
    const res = await fetch(url, {
      method: "GET",
      headers: getSupabaseHeaders(),
      cache: "no-store"
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Supabase GET failed (${res.status}): ${errText}`);
    }
    const rows = await res.json();
    if (!Array.isArray(rows)) return [];
    return rows
      .filter((r) => r && r.id && r.name && !isBannedUsername(r.author))
      .map((r) => mapDbRowToMod(r, true));
  }

  async function insertSupabaseMod(mod) {
    if (isBannedUsername(mod?.author)) {
      throw new Error("Banned user cannot publish mods.");
    }
    if (!hasSupabaseConfig()) return null;
    const baseUrl = SUPABASE_URL.trim().replace(/\/+$/, "");
    const url = `${baseUrl}/rest/v1/mods`;

    const attempts = [
      { includeTags: true, includeLinks: true },
      { includeTags: true, includeLinks: false },
      { includeTags: false, includeLinks: true },
      { includeTags: false, includeLinks: false }
    ];

    let lastErr = "";
    for (const opts of attempts) {
      const res = await fetch(url, {
        method: "POST",
        headers: getSupabaseHeaders({
          "Content-Type": "application/json",
          Prefer: "return=representation"
        }),
        body: JSON.stringify(mapModToDbPayload(mod, opts))
      });

      if (res.ok) {
        const created = await res.json();
        return Array.isArray(created) && created[0]
          ? {
              ...mapDbRowToMod(created[0], true),
              tags: normalizeTags(created[0].tags || mod.tags),
              links: normalizeModLinks(created[0].links || mod.links)
            }
          : mod;
      }

      lastErr = await res.text().catch(() => "");
      if (res.status !== 400 && !lastErr.includes("tags") && !lastErr.includes("links")) {
        throw new Error(`Supabase POST failed (${res.status}): ${lastErr}`);
      }
    }

    throw new Error(`Supabase POST failed: ${lastErr}`);
  }

  async function updateSupabaseMod(modId, updates) {
    if (isBannedUsername(updates?.author)) {
      throw new Error("Banned user cannot update mods.");
    }
    if (!hasSupabaseConfig()) return null;
    const baseUrl = SUPABASE_URL.trim().replace(/\/+$/, "");
    const url = `${baseUrl}/rest/v1/mods?id=eq.${encodeURIComponent(String(modId))}`;

    const buildBody = ({ includeTags, includeLinks }) => {
      const body = {};
      if (typeof updates.name !== "undefined") body.name = String(updates.name);
      if (typeof updates.version !== "undefined") body.version = String(updates.version);
      if (typeof updates.author !== "undefined") body.author = String(updates.author);
      if (typeof updates.credits !== "undefined") body.credits = String(updates.credits).trim();
      if (typeof updates.description !== "undefined") body.description = String(updates.description);
      if (includeTags && typeof updates.tags !== "undefined") {
        body.tags = normalizeTags(updates.tags);
      }
      if (includeLinks && typeof updates.links !== "undefined") {
        body.links = normalizeModLinks(updates.links);
      }
      if (typeof updates.placeId !== "undefined") {
        body.place_id = updates.placeId ? String(updates.placeId).trim() : "";
      }
      if (typeof updates.featured !== "undefined") body.featured = Boolean(updates.featured);
      return body;
    };

    const attempts = [
      { includeTags: true, includeLinks: true },
      { includeTags: true, includeLinks: false },
      { includeTags: false, includeLinks: true },
      { includeTags: false, includeLinks: false }
    ];

    let lastErr = "";
    for (const opts of attempts) {
      const body = buildBody(opts);
      if (Object.keys(body).length === 0) return null;

      const res = await fetch(url, {
        method: "PATCH",
        headers: getSupabaseHeaders({
          "Content-Type": "application/json",
          Prefer: "return=representation"
        }),
        body: JSON.stringify(body)
      });

      if (res.ok) {
        const updated = await res.json();
        return Array.isArray(updated) && updated[0] ? mapDbRowToMod(updated[0], true) : null;
      }

      lastErr = await res.text().catch(() => "");
      if (res.status !== 400 && !lastErr.includes("tags") && !lastErr.includes("links")) {
        throw new Error(`Supabase PATCH failed (${res.status}): ${lastErr}`);
      }
    }

    throw new Error(`Supabase PATCH failed: ${lastErr}`);
  }

  function isFeatureAdmin(username) {
    return (
      typeof username === "string" &&
      username.trim().toLowerCase() === FEATURE_ADMIN_USERNAME.toLowerCase()
    );
  }

  function getInstalledMods(callback) {
    chrome.storage.local.get({ amlrInstalledMods: DEFAULT_INSTALLED_MODS }, (data) => {
      const filtered = (data.amlrInstalledMods || [])
        .filter((m) => m.id !== "amlr-core" && !isBannedUsername(m.author))
        .map((m) => ({
          ...m,
          tags: normalizeTags(m.tags),
          links: normalizeModLinks(m.links)
        }));
      if (filtered.length !== (data.amlrInstalledMods || []).length) {
        chrome.storage.local.set({ amlrInstalledMods: filtered }, () => callback(filtered));
      } else {
        callback(filtered);
      }
    });
  }

  function saveInstalledMods(mods, callback) {
    chrome.storage.local.set({ amlrInstalledMods: mods }, () => {
      if (callback) callback();
    });
  }

  function getUserPublishedMods(callback) {
    chrome.storage.local.get({ amlrPublishedShopMods: [] }, (data) => {
      const filtered = (data.amlrPublishedShopMods || [])
        .filter((m) => !isBannedUsername(m.author))
        .map((m) => ({
          ...m,
          tags: normalizeTags(m.tags),
          links: normalizeModLinks(m.links)
        }));
      callback(filtered);
    });
  }

  function saveUserPublishedMods(mods, callback) {
    chrome.storage.local.set({ amlrPublishedShopMods: mods }, () => {
      if (callback) callback();
    });
  }

  function getFeaturedModIds(callback) {
    chrome.storage.local.get({ amlrFeaturedModIds: [] }, (data) => {
      callback(data.amlrFeaturedModIds || []);
    });
  }

  function saveFeaturedModIds(ids, callback) {
    chrome.storage.local.set({ amlrFeaturedModIds: ids }, () => {
      if (callback) callback();
    });
  }

  function getFavoriteModIds(callback) {
    chrome.storage.local.get({ amlrFavoriteModIds: [] }, (data) => {
      callback(Array.isArray(data.amlrFavoriteModIds) ? data.amlrFavoriteModIds : []);
    });
  }

  function toggleFavoriteMod(modId, callback) {
    const cleanId = String(modId || "");
    if (!cleanId) return;
    getFavoriteModIds((favIds) => {
      const exists = favIds.includes(cleanId);
      const nextIds = exists
        ? favIds.filter((id) => id !== cleanId)
        : [...favIds, cleanId];
      chrome.storage.local.set({ amlrFavoriteModIds: nextIds }, () => {
        if (callback) callback(!exists, nextIds);
      });
    });
  }

  function getAchievementStats(callback) {
    chrome.storage.local.get(
      { amlrAchievementStats: { launchCount: 0, unlockedIds: [] } },
      (data) => {
        const stats = data.amlrAchievementStats || {};
        callback({
          launchCount: Number(stats.launchCount) || 0,
          unlockedIds: Array.isArray(stats.unlockedIds) ? stats.unlockedIds : []
        });
      }
    );
  }

  function evaluateAchievements(installedMods, publishedMods, favoriteIds, launchCount) {
    const standaloneCount = [...publishedMods, ...remoteShopMods].filter((m) =>
      normalizeTags(m.tags).some((t) => t.toLowerCase() === "standalone fangame")
    ).length;

    return ACHIEVEMENT_DEFINITIONS.map((ach) => {
      let progress = 0;
      if (ach.id === "first-install" || ach.id === "mod-collector") {
        progress = installedMods.length;
      } else if (ach.id === "standalone-creator") {
        progress = standaloneCount;
      } else if (ach.id === "first-launch") {
        progress = launchCount;
      } else if (ach.id === "favorite-curator") {
        progress = favoriteIds.length;
      }
      const unlocked = progress >= ach.goal;
      return {
        ...ach,
        progress: Math.min(progress, ach.goal),
        rawProgress: progress,
        unlocked
      };
    });
  }

  function syncAchievementsState(incrementLaunch = false, callback) {
    getInstalledMods((installedMods) => {
      getUserPublishedMods((publishedMods) => {
        getFavoriteModIds((favoriteIds) => {
          getAchievementStats((stats) => {
            const nextLaunchCount = incrementLaunch ? stats.launchCount + 1 : stats.launchCount;
            const evaluated = evaluateAchievements(
              installedMods,
              publishedMods,
              favoriteIds,
              nextLaunchCount
            );
            const newlyUnlocked = evaluated
              .filter((a) => a.unlocked && !stats.unlockedIds.includes(a.id))
              .map((a) => a.title);
            const allUnlockedIds = Array.from(
              new Set([
                ...stats.unlockedIds,
                ...evaluated.filter((a) => a.unlocked).map((a) => a.id)
              ])
            );

            chrome.storage.local.set(
              {
                amlrAchievementStats: {
                  launchCount: nextLaunchCount,
                  unlockedIds: allUnlockedIds
                }
              },
              () => {
                if (newlyUnlocked.length > 0) {
                  const statusEl = document.getElementById("amlr-launch-status");
                  if (statusEl) {
                    statusEl.textContent = `🏆 Achievement unlocked: ${newlyUnlocked.join(", ")}!`;
                  }
                }
                if (callback) callback(evaluated, newlyUnlocked);
              }
            );
          });
        });
      });
    });
  }

  function getRecentHistory(callback) {
    chrome.storage.local.get({ amlrRecentHistory: [] }, (data) => {
      callback(data.amlrRecentHistory || []);
    });
  }

  function recordRecentModLaunch(mods, targetPlaceId, launchUrl, isPrivateServer, callback) {
    const enabledMods = (mods || []).filter((m) => m.enabled);
    const entry =
      enabledMods.length > 0
        ? {
            id: enabledMods[enabledMods.length - 1].id || enabledMods[enabledMods.length - 1].name,
            name: enabledMods[enabledMods.length - 1].name,
            version: enabledMods[enabledMods.length - 1].version || "1.0",
            author: enabledMods[enabledMods.length - 1].author || "Unknown",
            placeId: targetPlaceId,
            activeModIds: enabledMods.map((m) => m.id || m.name),
            launchUrl,
            isPrivateServer: Boolean(isPrivateServer),
            playedAt: Date.now()
          }
        : {
            id: "place-" + targetPlaceId,
            name: `Forsaken (Place ${targetPlaceId})`,
            version: "1.0",
            author: "Roblox",
            placeId: targetPlaceId,
            activeModIds: [],
            launchUrl,
            isPrivateServer: Boolean(isPrivateServer),
            playedAt: Date.now()
          };

    getRecentHistory((history) => {
      const deduped = history.filter(
        (item) =>
          !(
            item.id === entry.id &&
            item.placeId === entry.placeId &&
            Boolean(item.isPrivateServer) === Boolean(entry.isPrivateServer)
          )
      );
      const updated = [entry, ...deduped].slice(0, MAX_RECENT_ITEMS);
      chrome.storage.local.set({ amlrRecentHistory: updated }, () => {
        syncAchievementsState(true, () => {
          renderAmrlContinueSection();
          if (callback) callback();
        });
      });
    });
  }

  async function detectRobloxUsername() {
    if (cachedRobloxUsername) {
      enforceBanIfNeeded(cachedRobloxUsername);
      return cachedRobloxUsername;
    }

    const userMeta = document.querySelector('meta[name="user-data"]');
    if (userMeta) {
      const metaName = userMeta.getAttribute("data-name");
      if (metaName && metaName.trim()) {
        cachedRobloxUsername = metaName.trim();
        enforceBanIfNeeded(cachedRobloxUsername);
        return cachedRobloxUsername;
      }
    }

    try {
      const res = await fetch("https://users.roblox.com/v1/users/authenticated", {
        credentials: "include"
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.name) {
          cachedRobloxUsername = String(data.name).trim();
          enforceBanIfNeeded(cachedRobloxUsername);
          return cachedRobloxUsername;
        }
      }
    } catch (_) {}

    const profileLink = document.querySelector(
      "#nav-profile .font-header-2, a[href*='/users/'][href*='/profile']"
    );
    if (profileLink && profileLink.textContent.trim()) {
      cachedRobloxUsername = profileLink.textContent.trim().replace(/^@/, "");
      enforceBanIfNeeded(cachedRobloxUsername);
      return cachedRobloxUsername;
    }

    return null;
  }

  async function fetchRobloxUserByUsername(username) {
    const cleanName = String(username || "").trim().replace(/^@/, "");
    if (!cleanName || ["unknown", "anonymous", "roblox"].includes(cleanName.toLowerCase())) {
      return null;
    }
    const cacheKey = cleanName.toLowerCase();
    if (devUserCache.has(cacheKey)) return devUserCache.get(cacheKey);

    try {
      const res = await fetch("https://users.roblox.com/v1/usernames/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          usernames: [cleanName],
          excludeBannedUsers: false
        })
      });
      if (res.ok) {
        const json = await res.json();
        const match = Array.isArray(json?.data) ? json.data[0] : null;
        if (match && match.id) {
          const info = {
            id: String(match.id),
            name: String(match.name || cleanName),
            displayName: String(match.displayName || match.name || cleanName)
          };
          devUserCache.set(cacheKey, info);
          return info;
        }
      }
    } catch (_) {}

    devUserCache.set(cacheKey, null);
    return null;
  }

  async function fetchRobloxAvatarUrl(username) {
    const cleanName = String(username || "").trim().replace(/^@/, "");
    if (!cleanName) return null;
    const cacheKey = cleanName.toLowerCase();
    if (devAvatarCache.has(cacheKey)) return devAvatarCache.get(cacheKey);

    const userInfo = await fetchRobloxUserByUsername(cleanName);
    if (!userInfo || !userInfo.id) {
      devAvatarCache.set(cacheKey, null);
      return null;
    }

    try {
      const url = `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${encodeURIComponent(userInfo.id)}&size=150x150&format=Png&isCircular=false`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        const entry = Array.isArray(json?.data) ? json.data[0] : null;
        const avatarUrl = entry?.imageUrl || null;
        devAvatarCache.set(cacheKey, avatarUrl);
        return avatarUrl;
      }
    } catch (_) {}

    devAvatarCache.set(cacheKey, null);
    return null;
  }

  function closeDeveloperProfileModal() {
    const modal = document.getElementById("amlr-dev-profile-modal");
    if (modal) modal.remove();
  }

  async function openDeveloperProfileModal(devName) {
    if (!isAllowedAmlrPage() || enforceBanIfNeeded(cachedRobloxUsername)) return;
    closeDeveloperProfileModal();

    const cleanDev = String(devName || "Unknown").trim() || "Unknown";

    getInstalledMods((installedMods) => {
      getUserPublishedMods((publishedMods) => {
        getFavoriteModIds(async (favoriteIds) => {
          const [userInfo, avatarUrl] = await Promise.all([
            fetchRobloxUserByUsername(cleanDev),
            fetchRobloxAvatarUrl(cleanDev)
          ]);

          const modMap = new Map();
          [...remoteShopMods, ...publishedMods, ...installedMods].forEach((m) => {
            if (!m || !m.id || isBannedUsername(m.author)) return;
            const authorMatches =
              String(m.author || "").trim().toLowerCase() === cleanDev.toLowerCase();
            if (authorMatches) {
              modMap.set(String(m.id), m);
            }
          });

          const devMods = Array.from(modMap.values());
          const favoritedDevMods = devMods.filter((m) => favoriteIds.includes(String(m.id)));
          const allFavoritedMods = [];
          const seenFavIds = new Set();
          [...installedMods, ...publishedMods, ...remoteShopMods].forEach((m) => {
            if (!m || !m.id || isBannedUsername(m.author)) return;
            const idStr = String(m.id);
            if (favoriteIds.includes(idStr) && !seenFavIds.has(idStr)) {
              seenFavIds.add(idStr);
              allFavoritedMods.push(m);
            }
          });

          const installedCount = installedMods.filter(
            (m) => String(m.author || "").trim().toLowerCase() === cleanDev.toLowerCase()
          ).length;

          const uniquePlaces = Array.from(
            new Set(
              devMods
                .map((m) => String(m.placeId || "").trim())
                .filter((p) => /^\d+$/.test(p))
            )
          );

          const modal = document.createElement("div");
          modal.id = "amlr-dev-profile-modal";
          modal.style.cssText = [
            "position:fixed",
            "inset:0",
            "background:rgba(6,8,14,0.78)",
            "display:flex",
            "align-items:center",
            "justify-content:center",
            "z-index:1000002",
            "padding:16px",
            "font-family:system-ui,-apple-system,sans-serif"
          ].join(";");

          const avatarHtml = avatarUrl
            ? `<img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(cleanDev)} Roblox avatar" style="width:68px;height:68px;border-radius:14px;object-fit:cover;border:2px solid #3b82f6;background:#12151d;flex-shrink:0;" />`
            : `<div style="width:68px;height:68px;border-radius:14px;border:2px solid #333c52;background:#1e2436;color:#93c5fd;font-size:22px;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0;">${escapeHtml(cleanDev.slice(0, 2).toUpperCase())}</div>`;

          const robloxProfileLinkHtml = userInfo?.id
            ? `<a href="https://www.roblox.com/users/${encodeURIComponent(userInfo.id)}/profile" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:5px;font-size:12px;color:#60a5fa;text-decoration:none;font-weight:600;">@${escapeHtml(userInfo.name)} · View Roblox Profile ↗</a>`
            : `<div style="margin-top:5px;font-size:11px;color:#94a3b8;">Roblox account not linked or not found</div>`;

          const displayHeading = userInfo?.displayName
            ? `${userInfo.displayName} <span style="font-size:13px;color:#94a3b8;font-weight:500;">(${escapeHtml(cleanDev)})</span>`
            : escapeHtml(cleanDev);

          const favListSource =
            favoritedDevMods.length > 0 ? favoritedDevMods : allFavoritedMods;
          const favSectionTitle =
            favoritedDevMods.length > 0
              ? `Favorited Mods by ${escapeHtml(cleanDev)} (${favoritedDevMods.length})`
              : `Your Favorited Mods (${allFavoritedMods.length})`;

          const favModsHtml =
            favListSource.length === 0
              ? `<div style="font-size:12px;color:#94a3b8;padding:10px;background:#181c28;border-radius:8px;border:1px solid #262c3d;">No favorited mods yet.</div>`
              : favListSource
                  .map((fm) => {
                    const isFav = favoriteIds.includes(String(fm.id));
                    return `
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;background:#181c28;border:1px solid #2c344a;border-radius:8px;padding:9px 11px;margin-bottom:7px;">
                        <div style="min-width:0;">
                          <div style="font-size:13px;font-weight:700;color:#ffffff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">♥ ${escapeHtml(fm.name)} <span style="color:#8b96ad;font-weight:400;">v${escapeHtml(fm.version || "1.0")}</span></div>
                          <div style="font-size:11px;color:#93c5fd;margin-top:2px;">Dev: ${escapeHtml(fm.author || "Unknown")}${fm.placeId ? ` · Place ${escapeHtml(fm.placeId)}` : ""}</div>
                        </div>
                        <button type="button" data-dev-fav-id="${escapeHtml(String(fm.id))}" style="border:1px solid ${isFav ? "#f43f5e" : "#374151"};border-radius:6px;padding:4px 9px;font-size:11px;font-weight:700;cursor:pointer;color:${isFav ? "#fda4af" : "#cbd5e1"};background:${isFav ? "#3b1725" : "#232836"};flex-shrink:0;">${isFav ? "♥ Favorited" : "♡ Favorite"}</button>
                      </div>
                    `;
                  })
                  .join("");

          modal.innerHTML = `
            <div style="width:460px;max-width:100%;max-height:82vh;display:flex;flex-direction:column;background:#141720;color:#f0f2f7;border:1px solid #333c52;border-radius:14px;padding:16px;box-shadow:0 20px 48px rgba(0,0,0,0.82);">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
                <strong style="font-size:17px;color:#ffffff;">Developer Profile</strong>
                <button id="amlr-dev-profile-close" type="button" style="background:#262b3a;color:#fff;border:none;border-radius:8px;padding:5px 11px;font-size:13px;font-weight:600;cursor:pointer;">✕</button>
              </div>

              <div style="display:flex;align-items:center;gap:12px;background:#1b2030;border:1px solid #2b334a;border-radius:12px;padding:12px;margin-bottom:12px;">
                ${avatarHtml}
                <div style="min-width:0;flex:1;">
                  <div style="font-size:17px;font-weight:700;color:#ffffff;line-height:1.25;">${displayHeading}</div>
                  ${robloxProfileLinkHtml}
                </div>
              </div>

              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px;">
                <div style="background:#181c28;border:1px solid #283044;border-radius:9px;padding:9px;text-align:center;">
                  <div style="font-size:17px;font-weight:800;color:#93c5fd;">${devMods.length}</div>
                  <div style="font-size:11px;color:#94a3b8;margin-top:2px;">Known Mods</div>
                </div>
                <div style="background:#181c28;border:1px solid #283044;border-radius:9px;padding:9px;text-align:center;">
                  <div style="font-size:17px;font-weight:800;color:#6ee7b7;">${installedCount}</div>
                  <div style="font-size:11px;color:#94a3b8;margin-top:2px;">Installed</div>
                </div>
                <div style="background:#181c28;border:1px solid #283044;border-radius:9px;padding:9px;text-align:center;">
                  <div style="font-size:17px;font-weight:800;color:#fda4af;">${favoritedDevMods.length}</div>
                  <div style="font-size:11px;color:#94a3b8;margin-top:2px;">Dev Favorited</div>
                </div>
              </div>

              <div style="font-size:12px;color:#9fb0cc;margin-bottom:10px;">
                Target Places: <strong style="color:#e2e8f0;">${uniquePlaces.length > 0 ? escapeHtml(uniquePlaces.join(", ")) : "Default / None"}</strong>
              </div>

              <div style="font-size:13px;font-weight:700;color:#ffffff;margin-bottom:8px;">${favSectionTitle}</div>
              <div style="overflow-y:auto;flex:1;padding-right:2px;">
                ${favModsHtml}
              </div>
            </div>
          `;

          document.body.appendChild(modal);

          modal.addEventListener("click", (e) => {
            if (e.target === modal) closeDeveloperProfileModal();
          });
          modal.querySelector("#amlr-dev-profile-close")?.addEventListener("click", closeDeveloperProfileModal);

          modal.querySelectorAll("[data-dev-fav-id]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const targetId = btn.getAttribute("data-dev-fav-id");
              if (!targetId) return;
              toggleFavoriteMod(targetId, () => {
                openDeveloperProfileModal(cleanDev);
                renderPanelContent();
              });
            });
          });
        });
      });
    });
  }

  function buildDevLinkHtml(authorName, prefix = "by ", colorHex = "#93c5fd") {
    const safeAuthor = String(authorName || "Unknown").trim() || "Unknown";
    return `<button type="button" class="amlr-dev-profile-btn" data-dev-name="${escapeHtml(safeAuthor)}" title="Open Developer Profile for ${escapeHtml(safeAuthor)}" style="display:inline-flex;align-items:center;gap:4px;background:none;border:none;padding:0;color:${colorHex};font-size:12px;font-weight:600;cursor:pointer;text-decoration:underline;text-underline-offset:2px;">${escapeHtml(prefix)}${escapeHtml(safeAuthor)}</button>`;
  }

  function buildModTagsHtml(tags) {
    const normalized = normalizeTags(tags);
    if (normalized.length === 0) return "";
    const badges = normalized
      .map((tag) => {
        const isActive =
          selectedTagFilter && selectedTagFilter.toLowerCase() === tag.toLowerCase();
        return `<button type="button" class="amlr-mod-tag-chip" data-tag-value="${escapeHtml(tag)}" title="Filter by tag: ${escapeHtml(tag)}" style="display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;cursor:pointer;border:1px solid ${isActive ? "#38bdf8" : "#2e5c52"};background:${isActive ? "#0c4a6e" : "#15332d"};color:${isActive ? "#e0f2fe" : "#6ee7b7"};"># ${escapeHtml(tag)}</button>`;
      })
      .join("");
    return `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;">${badges}</div>`;
  }

  function buildModLinksHtml(links) {
    const normalized = normalizeModLinks(links);
    if (normalized.length === 0) return "";
    const linkBadges = normalized
      .map(
        (item) =>
          `<a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(item.url)}" style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700;text-decoration:none;border:1px solid #3b5998;background:#1b2845;color:#93c5fd;">🔗 ${escapeHtml(item.label)} ↗</a>`
      )
      .join("");
    return `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;">${linkBadges}</div>`;
  }

  function bindTagFilterChips(containerEl) {
    if (!containerEl) return;
    containerEl.querySelectorAll(".amlr-mod-tag-chip").forEach((chip) => {
      chip.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const tagVal = chip.getAttribute("data-tag-value") || "";
        if (!tagVal) return;
        selectedTagFilter =
          selectedTagFilter.toLowerCase() === tagVal.toLowerCase() ? "" : tagVal;
        renderPanelContent();
      });
    });
  }

  async function fetchPlaceDetails(placeId) {
    const cleanId = String(placeId || "").trim();
    if (!/^\d+$/.test(cleanId)) return null;
    if (placeDetailsCache.has(cleanId)) return placeDetailsCache.get(cleanId);

    try {
      const res = await fetch(
        `https://games.roblox.com/v1/games/multiget-place-details?placeIds=${encodeURIComponent(cleanId)}`,
        { credentials: "include" }
      );
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list) && list.length > 0) {
          const info = {
            ownerName: list[0].builder || list[0].universeName || null,
            universeId: list[0].universeId ? String(list[0].universeId) : null,
            placeName: list[0].name || null
          };
          placeDetailsCache.set(cleanId, info);
          return info;
        }
      }
    } catch (_) {}

    placeDetailsCache.set(cleanId, null);
    return null;
  }

  async function fetchPlaceOwner(placeId) {
    const details = await fetchPlaceDetails(placeId);
    return details ? details.ownerName : null;
  }

  function getEffectiveIconPlaceId(placeId) {
    const clean = String(placeId || "").trim();
    return /^\d+$/.test(clean) ? clean : DEFAULT_PLACE_ID;
  }

  async function fetchPlaceIconsBatch(placeIds) {
    const uniqueIds = Array.from(
      new Set(
        (placeIds || [])
          .map((id) => getEffectiveIconPlaceId(id))
          .filter((id) => /^\d+$/.test(id) && !placeIconCache.has(id))
      )
    );

    if (uniqueIds.length === 0) return;

    for (let i = 0; i < uniqueIds.length; i += 50) {
      const chunk = uniqueIds.slice(i, i + 50);
      try {
        const url = `https://thumbnails.roblox.com/v1/places/gameicons?placeIds=${chunk.join(",")}&size=150x150&format=Png&isCircular=false`;
        const res = await fetch(url);
        if (res.ok) {
          const json = await res.json();
          const items = Array.isArray(json?.data) ? json.data : [];
          const foundMap = new Map();
          items.forEach((entry) => {
            if (entry && typeof entry.targetId !== "undefined") {
              foundMap.set(String(entry.targetId), entry.imageUrl || null);
            }
          });
          chunk.forEach((id) => {
            placeIconCache.set(id, foundMap.get(id) || null);
          });
        }
      } catch (_) {
        chunk.forEach((id) => {
          if (!placeIconCache.has(id)) placeIconCache.set(id, null);
        });
      }
    }
  }

  async function fetchBadgeIconsBatch(badgeIds) {
    const uniqueIds = Array.from(
      new Set(
        (badgeIds || [])
          .map((id) => String(id || "").trim())
          .filter((id) => /^\d+$/.test(id) && !badgeIconCache.has(id))
      )
    );

    if (uniqueIds.length === 0) return;

    for (let i = 0; i < uniqueIds.length; i += 100) {
      const chunk = uniqueIds.slice(i, i + 100);
      try {
        const url = `https://thumbnails.roblox.com/v1/badges/icons?badgeIds=${chunk.join(",")}&size=150x150&format=Png&isCircular=false`;
        const res = await fetch(url);
        if (res.ok) {
          const json = await res.json();
          const items = Array.isArray(json?.data) ? json.data : [];
          const foundMap = new Map();
          items.forEach((entry) => {
            if (entry && typeof entry.targetId !== "undefined") {
              foundMap.set(String(entry.targetId), entry.imageUrl || null);
            }
          });
          chunk.forEach((id) => {
            badgeIconCache.set(id, foundMap.get(id) || null);
          });
        }
      } catch (_) {
        chunk.forEach((id) => {
          if (!badgeIconCache.has(id)) badgeIconCache.set(id, null);
        });
      }
    }
  }

  async function fetchBadgesForPlace(placeId) {
    const effectiveId = getEffectiveIconPlaceId(placeId);
    if (!/^\d+$/.test(effectiveId)) return [];
    if (placeBadgesCache.has(effectiveId)) return placeBadgesCache.get(effectiveId);

    try {
      const details = await fetchPlaceDetails(effectiveId);
      const universeId = details?.universeId;
      if (!universeId) {
        placeBadgesCache.set(effectiveId, []);
        return [];
      }

      const url = `https://badges.roblox.com/v1/universes/${encodeURIComponent(universeId)}/badges?limit=25&sortOrder=Asc`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) {
        placeBadgesCache.set(effectiveId, []);
        return [];
      }

      const json = await res.json();
      const rawBadges = Array.isArray(json?.data) ? json.data : [];
      const parsedBadges = rawBadges
        .filter((b) => b && b.id && b.name)
        .map((b) => ({
          id: String(b.id),
          name: String(b.name),
          description: String(b.description || ""),
          enabled: b.enabled !== false,
          url: `https://www.roblox.com/badges/${encodeURIComponent(String(b.id))}`
        }));

      await fetchBadgeIconsBatch(parsedBadges.map((b) => b.id));
      placeBadgesCache.set(effectiveId, parsedBadges);
      return parsedBadges;
    } catch (_) {
      placeBadgesCache.set(effectiveId, []);
      return [];
    }
  }

  async function fetchBadgesForPlacesBatch(placeIds) {
    const uniqueIds = Array.from(
      new Set(
        (placeIds || [])
          .map((id) => getEffectiveIconPlaceId(id))
          .filter((id) => /^\d+$/.test(id) && !placeBadgesCache.has(id))
      )
    );
    if (uniqueIds.length === 0) return;
    await Promise.all(uniqueIds.map((id) => fetchBadgesForPlace(id)));
  }

  function buildPlaceBadgesHtml(placeId) {
    const effectiveId = getEffectiveIconPlaceId(placeId);
    const badges = placeBadgesCache.get(effectiveId) || [];
    if (badges.length === 0) return "";

    const shown = badges.slice(0, 3);
    const extraCount = badges.length - shown.length;

    const itemsHtml = shown
      .map((badge) => {
        const iconUrl = badgeIconCache.get(badge.id);
        const iconEl = iconUrl
          ? `<img src="${escapeHtml(iconUrl)}" alt="${escapeHtml(badge.name)}" style="width:18px;height:18px;border-radius:4px;object-fit:cover;flex-shrink:0;" />`
          : `<span style="font-size:12px;line-height:1;flex-shrink:0;">🏅</span>`;

        return `
          <a href="${escapeHtml(badge.url)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(badge.name)}${badge.description ? ` — ${escapeHtml(badge.description)}` : ""}" style="display:inline-flex;align-items:center;gap:6px;margin-top:5px;margin-right:5px;padding:4px 8px;border-radius:6px;background:#1a293a;border:1px solid #2b4c6e;color:#bae6fd;font-size:11px;font-weight:600;text-decoration:none;max-width:100%;">
            ${iconEl}
            <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(badge.name)}</span>
          </a>
        `;
      })
      .join("");

    const moreHtml =
      extraCount > 0
        ? `<div style="font-size:11px;color:#7dd3fc;margin-top:3px;">+${extraCount} more place badge${extraCount > 1 ? "s" : ""}</div>`
        : "";

    return `<div style="margin-top:4px;display:flex;flex-wrap:wrap;align-items:center;">${itemsHtml}${moreHtml}</div>`;
  }

  async function fetchEventsForPlace(placeId) {
    const effectiveId = getEffectiveIconPlaceId(placeId);
    if (!/^\d+$/.test(effectiveId)) return [];
    if (placeEventsCache.has(effectiveId)) return placeEventsCache.get(effectiveId);

    try {
      const details = await fetchPlaceDetails(effectiveId);
      const universeId = details?.universeId;
      if (!universeId) {
        placeEventsCache.set(effectiveId, []);
        return [];
      }

      const url = `https://apis.roblox.com/virtual-events/v1/universes/${encodeURIComponent(universeId)}/virtual-events?fromUtc=${encodeURIComponent(new Date().toISOString())}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) {
        placeEventsCache.set(effectiveId, []);
        return [];
      }

      const json = await res.json();
      const rawEvents = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
      const now = Date.now();

      const parsedEvents = rawEvents
        .filter((ev) => ev && (ev.title || ev.displayTitle))
        .map((ev) => {
          const startMs = ev.eventTime?.startUtc ? Date.parse(ev.eventTime.startUtc) : null;
          const endMs = ev.eventTime?.endUtc ? Date.parse(ev.eventTime.endUtc) : null;
          const isLive =
            ev.eventStatus === "active" ||
            (startMs && endMs && now >= startMs && now <= endMs);

          return {
            id: String(ev.id || ""),
            title: String(ev.displayTitle || ev.title || "Place Event"),
            startUtc: ev.eventTime?.startUtc || null,
            endUtc: ev.eventTime?.endUtc || null,
            isLive,
            url: ev.id
              ? `https://www.roblox.com/events/${encodeURIComponent(String(ev.id))}`
              : `https://www.roblox.com/games/${encodeURIComponent(effectiveId)}`
          };
        })
        .filter((ev) => !ev.endUtc || Date.parse(ev.endUtc) >= now);

      placeEventsCache.set(effectiveId, parsedEvents);
      return parsedEvents;
    } catch (_) {
      placeEventsCache.set(effectiveId, []);
      return [];
    }
  }

  async function fetchEventsForPlacesBatch(placeIds) {
    const uniqueIds = Array.from(
      new Set(
        (placeIds || [])
          .map((id) => getEffectiveIconPlaceId(id))
          .filter((id) => /^\d+$/.test(id) && !placeEventsCache.has(id))
      )
    );
    if (uniqueIds.length === 0) return;
    await Promise.all(uniqueIds.map((id) => fetchEventsForPlace(id)));
  }

  function formatEventDateShort(isoStr) {
    if (!isoStr) return "";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  function buildPlaceEventsHtml(placeId) {
    const effectiveId = getEffectiveIconPlaceId(placeId);
    const events = placeEventsCache.get(effectiveId) || [];
    if (events.length === 0) return "";

    const shown = events.slice(0, 2);
    const extraCount = events.length - shown.length;

    const badges = shown
      .map((ev) => {
        const statusLabel = ev.isLive
          ? `<span style="color:#4ade80;font-weight:700;">● LIVE</span>`
          : `<span style="color:#c4b5fd;">📅 ${escapeHtml(formatEventDateShort(ev.startUtc) || "Upcoming")}</span>`;

        return `
          <a href="${escapeHtml(ev.url)}" target="_blank" rel="noopener noreferrer" title="Open Roblox Event: ${escapeHtml(ev.title)}" style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:5px;padding:4px 8px;border-radius:6px;background:#241e38;border:1px solid #4c3d75;color:#ede9fe;font-size:11px;text-decoration:none;">
            <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600;">🎉 ${escapeHtml(ev.title)}</span>
            <span style="flex-shrink:0;">${statusLabel}</span>
          </a>
        `;
      })
      .join("");

    const moreHtml =
      extraCount > 0
        ? `<div style="font-size:11px;color:#c4b5fd;margin-top:3px;">+${extraCount} more place event${extraCount > 1 ? "s" : ""}</div>`
        : "";

    return `<div style="margin-top:4px;">${badges}${moreHtml}</div>`;
  }

  function renderModIconHtml(placeId, sizePx = 46) {
    const effectiveId = getEffectiveIconPlaceId(placeId);
    const iconUrl = placeIconCache.get(effectiveId);
    if (iconUrl) {
      return `<img src="${escapeHtml(iconUrl)}" alt="Place ${escapeHtml(effectiveId)} icon" style="width:${sizePx}px;height:${sizePx}px;border-radius:8px;object-fit:cover;border:1px solid #333c52;flex-shrink:0;background:#12151d;" />`;
    }
    return `<div style="width:${sizePx}px;height:${sizePx}px;border-radius:8px;border:1px solid #333c52;background:#12151d;color:#93c5fd;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0;">MOD</div>`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function closeDangerModal(persistDismiss = true) {
    const modal = document.getElementById("amlr-danger-modal");
    if (modal) modal.remove();
    if (persistDismiss) {
      chrome.storage.local.set({ [DANGER_ALERT_STORAGE_KEY]: true });
    }
  }

  function openDangerModal() {
    if (!isAllowedAmlrPage() || enforceBanIfNeeded(cachedRobloxUsername)) return;
    if (document.getElementById("amlr-danger-modal")) return;

    const modal = document.createElement("div");
    modal.id = "amlr-danger-modal";
    modal.style.cssText = [
      "position:fixed",
      "inset:0",
      "background:rgba(6,8,14,0.8)",
      "display:flex",
      "align-items:center",
      "justify-content:center",
      "z-index:1000003",
      "padding:16px",
      "font-family:system-ui,-apple-system,sans-serif"
    ].join(";");

    modal.innerHTML = `
      <div style="width:540px;max-width:100%;max-height:90vh;display:flex;flex-direction:column;background:#141720;color:#f0f2f7;border:2px solid #dc2626;border-radius:14px;padding:16px;box-shadow:0 20px 50px rgba(220,38,38,0.35);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:11px;font-weight:800;letter-spacing:0.5px;background:#7f1d1d;color:#fecaca;border:1px solid #ef4444;padding:3px 8px;border-radius:6px;">⚠ WARNING</span>
            <strong style="font-size:16px;color:#fca5a5;">Important Notice</strong>
          </div>
          <button id="amlr-danger-close" type="button" style="background:#262b3a;color:#fff;border:none;border-radius:8px;padding:5px 11px;font-size:13px;font-weight:600;cursor:pointer;">✕</button>
        </div>
        <div style="overflow-y:auto;flex:1;">
          <div style="border-radius:10px;overflow:hidden;border:1px solid #3f2027;background:#0f1117;margin-bottom:12px;display:flex;justify-content:center;align-items:center;">
            <img src="${escapeHtml(DANGER_ALERT_IMAGE_URL)}" alt="Important AMLR notice" style="display:block;width:100%;height:auto;max-height:55vh;object-fit:contain;" />
          </div>
          <div style="font-size:15px;font-weight:700;line-height:1.45;color:#fee2e2;background:#261419;border:1px solid #7f1d1d;border-radius:10px;padding:12px;">
            ${escapeHtml(DANGER_ALERT_MESSAGE)}
          </div>
        </div>
        <div style="margin-top:12px;padding-top:10px;border-top:1px solid #262b3a;display:flex;justify-content:flex-end;">
          <button id="amlr-danger-ack" type="button" style="border:none;border-radius:8px;padding:8px 18px;font-size:13px;font-weight:700;background:#dc2626;color:#fff;cursor:pointer;">Understood</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeDangerModal(true);
    });
    modal.querySelector("#amlr-danger-close")?.addEventListener("click", () => closeDangerModal(true));
    modal.querySelector("#amlr-danger-ack")?.addEventListener("click", () => closeDangerModal(true));
  }

  function checkAndShowDangerAlert() {
    if (!isAllowedAmlrPage() || enforceBanIfNeeded(cachedRobloxUsername)) return;
    chrome.storage.local.get({ [DANGER_ALERT_STORAGE_KEY]: false }, (data) => {
      if (!data[DANGER_ALERT_STORAGE_KEY] && isAllowedAmlrPage() && !isBannedUsername(cachedRobloxUsername)) {
        openDangerModal();
      }
    });
  }

  function closeChangelogModal() {
    const modal = document.getElementById("amlr-changelog-modal");
    if (modal) modal.remove();
    chrome.storage.local.set({ amlrLastSeenChangelogVersion: EXTENSION_VERSION });
  }

  function openChangelogModal() {
    if (!isAllowedAmlrPage() || enforceBanIfNeeded(cachedRobloxUsername)) return;
    if (document.getElementById("amlr-changelog-modal")) return;

    const modal = document.createElement("div");
    modal.id = "amlr-changelog-modal";
    modal.style.cssText = [
      "position:fixed",
      "inset:0",
      "background:rgba(6,8,14,0.75)",
      "display:flex",
      "align-items:center",
      "justify-content:center",
      "z-index:1000001",
      "padding:16px",
      "font-family:system-ui,-apple-system,sans-serif"
    ].join(";");

    const releasesHtml = CHANGELOG_ENTRIES.map((release, idx) => {
      const isLatest = idx === 0;
      const itemsHtml = release.highlights
        .map(
          (line) =>
            `<li style="margin-bottom:6px;line-height:1.4;color:#cbd5e1;font-size:13px;">${escapeHtml(line)}</li>`
        )
        .join("");

      return `
        <div style="background:${isLatest ? "#1e2436" : "#181c28"};border:1px solid ${isLatest ? "#3b82f6" : "#2a3042"};border-radius:10px;padding:12px 14px;margin-bottom:10px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
            <div style="display:flex;align-items:center;gap:8px;">
              <strong style="font-size:15px;color:#ffffff;">v${escapeHtml(release.version)}</strong>
              ${
                isLatest
                  ? `<span style="font-size:10px;font-weight:700;letter-spacing:0.4px;background:#1d4ed8;color:#dbeafe;padding:2px 7px;border-radius:5px;">LATEST</span>`
                  : ""
              }
            </div>
            <span style="font-size:12px;color:#93c5fd;">${escapeHtml(release.date)}</span>
          </div>
          <ul style="margin:0;padding-left:18px;">
            ${itemsHtml}
          </ul>
        </div>
      `;
    }).join("");

    modal.innerHTML = `
      <div style="width:460px;max-width:100%;max-height:80vh;display:flex;flex-direction:column;background:#141720;color:#f0f2f7;border:1px solid #333c52;border-radius:14px;padding:16px;box-shadow:0 18px 44px rgba(0,0,0,0.78);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <div>
            <strong style="font-size:17px;color:#ffffff;">AMLR Changelog</strong>
            <div style="font-size:12px;color:#9fb0cc;margin-top:2px;">Recent updates & improvements</div>
          </div>
          <button id="amlr-changelog-close" type="button" style="background:#262b3a;color:#fff;border:none;border-radius:8px;padding:5px 11px;font-size:13px;font-weight:600;cursor:pointer;">✕</button>
        </div>
        <div style="overflow-y:auto;flex:1;padding-right:2px;">
          ${releasesHtml}
        </div>
        <div style="margin-top:10px;padding-top:10px;border-top:1px solid #262b3a;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <button id="amlr-changelog-missed-update" type="button" style="border:1px solid #35415e;border-radius:8px;padding:8px 12px;font-size:12px;font-weight:600;background:#1e2436;color:#93c5fd;cursor:pointer;">think you missed out on an update?</button>
          <button id="amlr-changelog-gotit" type="button" style="border:none;border-radius:8px;padding:8px 18px;font-size:13px;font-weight:700;background:#3559e0;color:#fff;cursor:pointer;">Got it</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeChangelogModal();
    });
    modal.querySelector("#amlr-changelog-close")?.addEventListener("click", closeChangelogModal);
    modal.querySelector("#amlr-changelog-missed-update")?.addEventListener("click", () => {
      window.open(GITHUB_REPO_URL, "_blank", "noopener,noreferrer");
    });
    modal.querySelector("#amlr-changelog-gotit")?.addEventListener("click", closeChangelogModal);
  }

  function checkAndShowChangelogOnUpdate() {
    if (!isAllowedAmlrPage() || enforceBanIfNeeded(cachedRobloxUsername)) return;
    chrome.storage.local.get({ amlrLastSeenChangelogVersion: "" }, (data) => {
      if (data.amlrLastSeenChangelogVersion !== EXTENSION_VERSION && isAllowedAmlrPage() && !isBannedUsername(cachedRobloxUsername)) {
        openChangelogModal();
      }
    });
  }

  function resolveTargetPlaceId(mods, psConfig = null) {
    const enabledWithPlace = (mods || []).filter(
      (m) => m.enabled && m.placeId && /^\d+$/.test(String(m.placeId).trim())
    );
    if (enabledWithPlace.length > 0) {
      return String(enabledWithPlace[enabledWithPlace.length - 1].placeId).trim();
    }
    if (psConfig && psConfig.placeId && /^\d+$/.test(String(psConfig.placeId).trim())) {
      return String(psConfig.placeId).trim();
    }
    return DEFAULT_PLACE_ID;
  }

  function buildPlaceLaunchUrl(mods, psConfig = null) {
    const targetPlaceId = resolveTargetPlaceId(mods, psConfig);
    const activeModIds = (mods || []).filter((m) => m.enabled).map((m) => m.id || m.name);
    const hasPs = Boolean(psConfig && psConfig.code && psConfig.type);

    if (hasPs && psConfig.type === "shareCode" && activeModIds.length === 0) {
      return `roblox://navigation/share_links?code=${encodeURIComponent(psConfig.code)}&type=Server`;
    }

    const queryParts = [`placeId=${encodeURIComponent(targetPlaceId)}`];
    if (hasPs) {
      if (psConfig.type === "accessCode") {
        queryParts.push(`accessCode=${encodeURIComponent(psConfig.code)}`);
      } else {
        queryParts.push(`linkCode=${encodeURIComponent(psConfig.code)}`);
      }
    }

    if (activeModIds.length > 0) {
      const payload = JSON.stringify({ m: activeModIds });
      queryParts.push(`launchData=${encodeURIComponent(payload)}`);
    }

    return `roblox://experiences/start?${queryParts.join("&")}`;
  }

  function triggerLaunchWithMods(mods) {
    if (enforceBanIfNeeded(cachedRobloxUsername)) return;
    getPrivateServerConfig((psConfig) => {
      const targetPlaceId = resolveTargetPlaceId(mods, psConfig);
      const launchUrl = buildPlaceLaunchUrl(mods, psConfig);
      const isPrivateServer = Boolean(psConfig && psConfig.code);
      const statusEl = document.getElementById("amlr-launch-status");
      if (statusEl) {
        statusEl.textContent = isPrivateServer
          ? `Launching Private Server (Place ID ${targetPlaceId})...`
          : `Launching Place ID ${targetPlaceId}...`;
      }
      recordRecentModLaunch(mods, targetPlaceId, launchUrl, isPrivateServer, () => {
        window.location.href = launchUrl;
      });
    });
  }

  function closeModPickerModal() {
    const modal = document.getElementById("amlr-mod-picker-modal");
    if (modal) modal.remove();
  }

  async function openModPickerModal(enabledMods) {
    if (!isAllowedAmlrPage() || enforceBanIfNeeded(cachedRobloxUsername)) return;
    closeModPickerModal();
    await fetchPlaceIconsBatch(enabledMods.map((m) => m.placeId));

    getPrivateServerConfig((psConfig) => {
      const hasPs = Boolean(psConfig && psConfig.code);
      const modal = document.createElement("div");
      modal.id = "amlr-mod-picker-modal";
      modal.style.cssText = [
        "position:fixed",
        "inset:0",
        "background:rgba(6,8,14,0.72)",
        "display:flex",
        "align-items:center",
        "justify-content:center",
        "z-index:1000000",
        "padding:16px",
        "font-family:system-ui,-apple-system,sans-serif"
      ].join(";");

      const cardsHtml = enabledMods
        .map((mod, idx) => {
          const modPlaceId =
            mod.placeId && /^\d+$/.test(String(mod.placeId).trim())
              ? String(mod.placeId).trim()
              : resolveTargetPlaceId([mod], psConfig);

          return `
            <div data-pick-idx="${idx}" style="display:flex;align-items:center;justify-content:space-between;gap:12px;background:#1e2330;border:1px solid #2e364d;border-radius:10px;padding:11px 12px;margin-bottom:10px;cursor:pointer;transition:border-color 0.15s ease;">
              <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                ${renderModIconHtml(modPlaceId, 46)}
                <div style="min-width:0;">
                  <div style="font-size:15px;font-weight:700;color:#ffffff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(mod.name)} <span style="color:#8b96ad;font-weight:400;">v${escapeHtml(mod.version || "1.0")}</span></div>
                  <div style="font-size:12px;color:#93c5fd;margin-top:2px;">Dev: ${escapeHtml(mod.author || "Unknown")} · Place ${escapeHtml(modPlaceId)}${hasPs ? " · 🔒 Private" : ""}</div>
                </div>
              </div>
              <button type="button" class="amlr-pick-launch-btn" style="border:none;border-radius:8px;padding:8px 13px;font-size:13px;font-weight:700;background:#2e8a57;color:#fff;cursor:pointer;flex-shrink:0;">Launch</button>
            </div>
          `;
        })
        .join("");

      const psNoticeHtml = hasPs
        ? `<div style="font-size:12px;color:#c4b5fd;background:#241e38;border:1px solid #4c3d75;border-radius:8px;padding:6px 10px;margin-bottom:10px;">🔒 Private Server active — your selection will launch into the configured private server.</div>`
        : "";

      modal.innerHTML = `
        <div id="amlr-mod-picker-box" style="width:460px;max-width:100%;max-height:80vh;display:flex;flex-direction:column;background:#141720;color:#f0f2f7;border:1px solid #333c52;border-radius:14px;padding:16px;box-shadow:0 18px 44px rgba(0,0,0,0.75);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:17px;">Choose Enabled Mod to Launch</strong>
            <button id="amlr-picker-close" type="button" style="background:#262b3a;color:#fff;border:none;border-radius:8px;padding:5px 11px;font-size:13px;font-weight:600;cursor:pointer;">✕</button>
          </div>
          <div style="font-size:12px;color:#9fb0cc;margin-bottom:10px;">You have ${enabledMods.length} mods enabled. Select which mod you want to launch:</div>
          ${psNoticeHtml}
          <div style="overflow-y:auto;flex:1;padding-right:2px;">
            ${cardsHtml}
          </div>
          <div style="display:flex;gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid #262b3a;">
            <button id="amlr-picker-launch-all" type="button" style="flex:1;border:none;border-radius:8px;padding:9px 12px;font-size:13px;font-weight:700;background:#3559e0;color:#fff;cursor:pointer;">Launch All Enabled</button>
            <button id="amlr-picker-cancel" type="button" style="border:none;border-radius:8px;padding:9px 14px;font-size:13px;font-weight:600;background:#2c3244;color:#e2e8f0;cursor:pointer;">Cancel</button>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModPickerModal();
      });
      modal.querySelector("#amlr-picker-close")?.addEventListener("click", closeModPickerModal);
      modal.querySelector("#amlr-picker-cancel")?.addEventListener("click", closeModPickerModal);

      modal.querySelector("#amlr-picker-launch-all")?.addEventListener("click", () => {
        closeModPickerModal();
        triggerLaunchWithMods(enabledMods);
      });

      modal.querySelectorAll("[data-pick-idx]").forEach((rowEl) => {
        const idx = Number(rowEl.getAttribute("data-pick-idx"));
        const chosenMod = enabledMods[idx];
        if (!chosenMod) return;

        rowEl.addEventListener("mouseenter", () => {
          rowEl.style.borderColor = "#60a5fa";
        });
        rowEl.addEventListener("mouseleave", () => {
          rowEl.style.borderColor = "#2e364d";
        });

        const launchSingle = (e) => {
          e.preventDefault();
          e.stopPropagation();
          closeModPickerModal();
          triggerLaunchWithMods([{ ...chosenMod, enabled: true }]);
        };

        rowEl.addEventListener("click", launchSingle);
        rowEl.querySelector(".amlr-pick-launch-btn")?.addEventListener("click", launchSingle);
      });
    });
  }

  function handlePlayRequest(mods) {
    if (enforceBanIfNeeded(cachedRobloxUsername)) return;
    const enabledMods = (mods || []).filter((m) => m.enabled);
    if (enabledMods.length > 1) {
      openModPickerModal(enabledMods);
    } else {
      triggerLaunchWithMods(mods);
    }
  }

  function findContinueSectionAnchor() {
    if (!isHomePage()) return null;

    const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4, a, span, div")).filter((el) => {
      if (
        el.closest(
          "#amlr-ext-panel, #amlr-continue-section, #amlr-mod-picker-modal, #amlr-changelog-modal, #amlr-dev-profile-modal, #amlr-danger-modal"
        )
      ) {
        return false;
      }
      const txt = (el.textContent || "").trim().toLowerCase();
      if (txt !== "continue" && txt !== "continuar") return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && rect.height < 80;
    });

    for (const heading of headings) {
      let section = heading.closest("section, [data-testid*='carousel' i], [class*='game-carousel' i]");
      if (section && section.parentElement) {
        return section;
      }

      let cur = heading.parentElement;
      for (let i = 0; i < 5 && cur && cur.parentElement; i++) {
        const hasCards = cur.querySelectorAll("a[href*='/games/'], [class*='game-card' i]").length >= 1;
        if (hasCards) {
          return cur;
        }
        cur = cur.parentElement;
      }
    }

    return null;
  }

  function renderAmrlContinueSection() {
    if (!isHomePage() || enforceBanIfNeeded(cachedRobloxUsername)) {
      const existingSection = document.getElementById("amlr-continue-section");
      if (existingSection) existingSection.remove();
      return;
    }

    const anchor = findContinueSectionAnchor();
    if (!anchor || !anchor.parentElement) return;

    let sectionEl = document.getElementById("amlr-continue-section");
    if (!sectionEl) {
      sectionEl = document.createElement("section");
      sectionEl.id = "amlr-continue-section";
      sectionEl.style.cssText = [
        "margin:18px 0 24px 0",
        "padding:14px 16px",
        "background:#141720",
        "border:1px solid #2a3042",
        "border-radius:12px",
        "color:#f0f2f7",
        "font-family:system-ui,-apple-system,sans-serif"
      ].join(";");
      anchor.insertAdjacentElement("afterend", sectionEl);
    } else if (anchor.nextElementSibling !== sectionEl) {
      anchor.insertAdjacentElement("afterend", sectionEl);
    }

    getRecentHistory(async (history) => {
      const validHistory = history.filter((item) => !isBannedUsername(item.author));
      await fetchPlaceIconsBatch(validHistory.map((item) => item.placeId));

      const cardsHtml =
        validHistory.length === 0
          ? `<div style="font-size:13px;color:#9aa5bd;padding:10px 0;">No recent AMRL mods played yet. Launch a mod with Play / Jogar on Forsaken and it will appear here.</div>`
          : validHistory
              .map(
                (item, idx) => `
                <div data-recent-idx="${idx}" style="min-width:225px;max-width:245px;background:#1e2330;border:1px solid ${item.isPrivateServer ? "#5b468c" : "#2e364d"};border-radius:10px;padding:12px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;cursor:pointer;flex-shrink:0;transition:border-color 0.15s ease;">
                  <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                    ${renderModIconHtml(item.placeId, 44)}
                    <div style="min-width:0;">
                      <div style="font-size:14px;font-weight:700;color:#ffffff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(item.name)}</div>
                      <div style="font-size:12px;color:#93c5fd;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Dev: ${escapeHtml(item.author || "Unknown")} · v${escapeHtml(item.version || "1.0")}</div>
                    </div>
                  </div>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:4px;">
                    <span style="font-size:11px;background:${item.isPrivateServer ? "#241e38" : "#2a3550"};color:${item.isPrivateServer ? "#c4b5fd" : "#93c5fd"};padding:2px 7px;border-radius:5px;">${item.isPrivateServer ? "🔒 Private" : `Place ${escapeHtml(item.placeId)}`}</span>
                    <button type="button" class="amlr-recent-play-btn" style="border:none;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:700;background:#2e8a57;color:#fff;cursor:pointer;">Play</button>
                  </div>
                </div>
              `
              )
              .join("");

      sectionEl.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <h2 style="margin:0;font-size:18px;font-weight:700;color:#ffffff;">AMRL continue</h2>
            <span style="font-size:11px;background:#25335c;color:#93c5fd;padding:2px 7px;border-radius:5px;font-weight:600;">Recent Mods</span>
          </div>
          <div style="display:flex;gap:8px;">
            <button id="amlr-continue-open-menu" type="button" style="border:1px solid #3b445e;border-radius:7px;padding:5px 10px;font-size:12px;font-weight:600;background:#232836;color:#e2e8f0;cursor:pointer;">Open Menu</button>
            ${
              validHistory.length > 0
                ? `<button id="amlr-continue-clear" type="button" style="border:none;border-radius:7px;padding:5px 10px;font-size:12px;font-weight:600;background:#3a2329;color:#fca5a5;cursor:pointer;">Clear</button>`
                : ""
            }
          </div>
        </div>
        <div style="display:flex;gap:10px;overflow-x:auto;padding-bottom:4px;">
          ${cardsHtml}
        </div>
      `;

      sectionEl.querySelector("#amlr-continue-open-menu")?.addEventListener("click", () => {
        openOverlay();
      });

      sectionEl.querySelector("#amlr-continue-clear")?.addEventListener("click", () => {
        chrome.storage.local.set({ amlrRecentHistory: [] }, () => {
          renderAmrlContinueSection();
        });
      });

      sectionEl.querySelectorAll("[data-recent-idx]").forEach((cardEl) => {
        const idx = Number(cardEl.getAttribute("data-recent-idx"));
        const item = validHistory[idx];
        if (!item) return;

        cardEl.addEventListener("mouseenter", () => {
          cardEl.style.borderColor = "#60a5fa";
        });
        cardEl.addEventListener("mouseleave", () => {
          cardEl.style.borderColor = item.isPrivateServer ? "#5b468c" : "#2e364d";
        });

        const launchRecent = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const relaunchUrl =
            item.launchUrl ||
            (item.activeModIds && item.activeModIds.length > 0
              ? `roblox://experiences/start?placeId=${encodeURIComponent(item.placeId)}&launchData=${encodeURIComponent(
                  JSON.stringify({ m: item.activeModIds })
                )}`
              : `roblox://experiences/start?placeId=${encodeURIComponent(item.placeId)}`);

          recordRecentModLaunch(
            [
              {
                id: item.id,
                name: item.name,
                version: item.version || "1.0",
                author: item.author || "Unknown",
                placeId: item.placeId,
                enabled: true
              }
            ],
            item.placeId,
            relaunchUrl,
            Boolean(item.isPrivateServer),
            () => {
              window.location.href = relaunchUrl;
            }
          );
        };

        cardEl.addEventListener("click", launchRecent);
        cardEl.querySelector(".amlr-recent-play-btn")?.addEventListener("click", launchRecent);
      });
    });
  }

  async function refreshRemoteShop() {
    if (!isAllowedAmlrPage() || enforceBanIfNeeded(cachedRobloxUsername)) return;
    let loadedFromDb = false;

    if (hasSupabaseConfig()) {
      try {
        const dbMods = await fetchSupabaseMods();
        if (Array.isArray(dbMods)) {
          remoteShopMods = dbMods;
          loadedFromDb = true;
          renderPanelContent();
        }
      } catch (err) {
        console.error("AMLR Supabase fetch failed:", err);
      }
    }

    if (!loadedFromDb && SHOP_CATALOG_URL) {
      try {
        const res = await fetch(SHOP_CATALOG_URL, { cache: "no-store" });
        if (!res.ok) return;
        const remoteList = await res.json();
        if (Array.isArray(remoteList)) {
          remoteShopMods = remoteList
            .filter((item) => item && item.name && !isBannedUsername(item.author))
            .map((item) => ({
              id: item.id || item.name.toLowerCase().replace(/\s+/g, "-"),
              name: String(item.name),
              version: String(item.version || "1.0"),
              author: String(item.author || "Unknown"),
              credits: item.credits ? String(item.credits).trim() : "",
              description: String(item.description || ""),
              tags: normalizeTags(item.tags),
              links: normalizeModLinks(item.links),
              placeId: item.placeId ? String(item.placeId).trim() : "",
              featured: Boolean(item.featured),
              isRemote: true
            }));
          renderPanelContent();
        }
      } catch (_) {}
    }
  }

  async function openOverlay() {
    if (!isAllowedAmlrPage()) return;

    const currentUser = await detectRobloxUsername();
    if (enforceBanIfNeeded(currentUser)) return;

    const existing = document.getElementById("amlr-ext-panel");
    if (existing) {
      existing.style.display = "flex";
      renderPanelContent();
      refreshRemoteShop();
      return;
    }

    const panel = document.createElement("div");
    panel.id = "amlr-ext-panel";
    panel.style.cssText = [
      "position:fixed",
      "right:20px",
      "bottom:20px",
      "width:460px",
      "max-width:calc(100vw - 40px)",
      "max-height:660px",
      "display:flex",
      "flex-direction:column",
      "background:#141720",
      "color:#f0f2f7",
      "border:1px solid #2e3445",
      "border-radius:14px",
      "padding:16px",
      "z-index:999999",
      "font-family:system-ui,-apple-system,sans-serif",
      "box-shadow:0 14px 36px rgba(0,0,0,0.65)"
    ].join(";");

    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;gap:8px;">
        <div style="display:flex;align-items:center;gap:8px;min-width:0;">
          <strong style="font-size:17px;letter-spacing:0.3px;">AMLR Forsaken Manager</strong>
          <span style="font-size:11px;color:#93c5fd;background:#1e263b;padding:2px 6px;border-radius:5px;">v${escapeHtml(EXTENSION_VERSION)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
          <button id="amlr-danger-btn" title="View Important Notice" style="background:#3a181e;color:#fca5a5;border:1px solid #991b1b;border-radius:8px;padding:6px 9px;font-size:12px;font-weight:700;cursor:pointer;">⚠ Notice</button>
          <button id="amlr-changelog-btn" title="View Changelog" style="background:#232836;color:#93c5fd;border:1px solid #35415e;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:600;cursor:pointer;">What's New</button>
          <button id="amlr-close-btn" title="Close menu" style="background:#262b3a;color:#fff;border:none;border-radius:8px;padding:6px 12px;font-size:14px;font-weight:600;cursor:pointer;">✕</button>
        </div>
      </div>
      <div style="display:flex;gap:6px;margin-bottom:14px;">
        <button id="amlr-tab-installed" style="flex:1;padding:9px 6px;border:none;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;color:#fff;background:#3559e0;">My Mods</button>
        <button id="amlr-tab-shop" style="flex:1;padding:9px 6px;border:none;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;color:#cfd6e6;background:#232836;">Mod Shop</button>
        <button id="amlr-tab-achievements" style="flex:1;padding:9px 6px;border:none;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;color:#cfd6e6;background:#232836;">Achievements</button>
      </div>
      <div id="amlr-body" style="overflow-y:auto;flex:1;padding-right:4px;"></div>
      <div style="margin-top:12px;padding-top:10px;border-top:1px solid #262b3a;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;">
          <span style="font-size:12px;font-weight:600;color:#c4b5fd;">🔒 Private Server (Optional)</span>
          <span id="amlr-ps-badge" style="font-size:11px;color:#94a3b8;">Public Server</span>
        </div>
        <div style="display:flex;gap:6px;">
          <input id="amlr-ps-input" type="text" placeholder="Paste private server link or linkCode / accessCode" style="flex:1;box-sizing:border-box;padding:7px 9px;border-radius:7px;border:1px solid #374151;background:#11141c;color:#fff;font-size:12px;" />
          <button id="amlr-ps-clear-btn" type="button" title="Clear private server" style="border:1px solid #374151;border-radius:7px;padding:0 10px;font-size:12px;font-weight:600;background:#232836;color:#cbd5e1;cursor:pointer;">Clear</button>
        </div>
      </div>
      <div id="amlr-target-info" style="margin-top:8px;font-size:12px;color:#9fb0cc;"></div>
      <div id="amlr-launch-status" style="margin-top:4px;font-size:12px;color:#6ee7b7;"></div>
    `;

    document.body.appendChild(panel);

    const psInputEl = document.getElementById("amlr-ps-input");
    const psClearBtn = document.getElementById("amlr-ps-clear-btn");

    getPrivateServerConfig((psCfg) => {
      if (psInputEl) psInputEl.value = psCfg.raw || "";
      updatePrivateServerFooterUi(psCfg);
    });

    psInputEl?.addEventListener("input", () => {
      savePrivateServerConfig(psInputEl.value, (savedCfg) => {
        updatePrivateServerFooterUi(savedCfg);
      });
    });

    psClearBtn?.addEventListener("click", () => {
      if (psInputEl) psInputEl.value = "";
      savePrivateServerConfig("", (savedCfg) => {
        updatePrivateServerFooterUi(savedCfg);
      });
    });

    document.getElementById("amlr-danger-btn").addEventListener("click", () => {
      openDangerModal();
    });
    document.getElementById("amlr-changelog-btn").addEventListener("click", () => {
      openChangelogModal();
    });
    document.getElementById("amlr-close-btn").addEventListener("click", () => {
      panel.style.display = "none";
    });
    document.getElementById("amlr-tab-installed").addEventListener("click", () => {
      activeTab = "installed";
      editingModId = null;
      renderPanelContent();
    });
    document.getElementById("amlr-tab-shop").addEventListener("click", () => {
      activeTab = "shop";
      renderPanelContent();
      refreshRemoteShop();
    });
    document.getElementById("amlr-tab-achievements").addEventListener("click", () => {
      activeTab = "achievements";
      editingModId = null;
      renderPanelContent();
    });

    renderPanelContent();
    refreshRemoteShop();
  }

  function updatePrivateServerFooterUi(psCfg) {
    const badgeEl = document.getElementById("amlr-ps-badge");
    const targetInfo = document.getElementById("amlr-target-info");

    getInstalledMods((installedMods) => {
      const targetPlaceId = resolveTargetPlaceId(installedMods, psCfg);
      const hasValidPs = Boolean(psCfg && psCfg.code && psCfg.type);
      const hasRawInput = Boolean(psCfg && psCfg.raw);

      if (badgeEl) {
        if (hasValidPs) {
          badgeEl.style.color = "#4ade80";
          badgeEl.textContent = `Active (${psCfg.type})`;
        } else if (hasRawInput) {
          badgeEl.style.color = "#fca5a5";
          badgeEl.textContent = "Invalid link/code";
        } else {
          badgeEl.style.color = "#94a3b8";
          badgeEl.textContent = "Public Server";
        }
      }

      if (targetInfo) {
        targetInfo.textContent = hasValidPs
          ? `Target Launch: Place ID ${targetPlaceId} · Private Server (${psCfg.type})`
          : `Target Launch Place ID: ${targetPlaceId}`;
      }
    });
  }

  function toggleOverlay() {
    if (!isAllowedAmlrPage() || enforceBanIfNeeded(cachedRobloxUsername)) return;
    const existing = document.getElementById("amlr-ext-panel");
    if (!existing || existing.style.display === "none") {
      openOverlay();
    } else {
      existing.style.display = "none";
    }
  }

  function injectModsButtonBesidePlay() {
    if (!isForsakenPage() || enforceBanIfNeeded(cachedRobloxUsername)) {
      const existingBtn = document.getElementById("amlr-open-mods-btn");
      if (existingBtn) existingBtn.remove();
      return;
    }

    if (document.getElementById("amlr-open-mods-btn")) return;

    const playBtn =
      document.querySelector("[data-testid='play-button']") ||
      document.querySelector(".btn-common-play-game-lg") ||
      Array.from(document.querySelectorAll("button, a, [role='button']")).find((el) => {
        if (el.closest("#amlr-ext-panel")) return false;
        const txt = (el.innerText || el.getAttribute("aria-label") || "").trim().toLowerCase();
        return txt === "play" || txt === "jogar";
      });

    if (!playBtn) return;

    const container =
      playBtn.closest(".game-play-button-container, .play-button-container") || playBtn.parentElement;
    if (!container) return;

    const modsBtn = document.createElement("button");
    modsBtn.id = "amlr-open-mods-btn";
    modsBtn.type = "button";
    modsBtn.textContent = "Mods";
    modsBtn.style.cssText = [
      "margin-left:10px",
      "padding:0 18px",
      "height:" + (playBtn.offsetHeight > 30 ? playBtn.offsetHeight + "px" : "48px"),
      "background:#232836",
      "color:#ffffff",
      "border:1px solid #3b445e",
      "border-radius:8px",
      "font-size:16px",
      "font-weight:700",
      "cursor:pointer",
      "display:inline-flex",
      "align-items:center",
      "justify-content:center",
      "flex-shrink:0",
      "transition:background 0.15s ease"
    ].join(";");

    modsBtn.addEventListener("mouseenter", () => {
      modsBtn.style.background = "#3559e0";
    });
    modsBtn.addEventListener("mouseleave", () => {
      modsBtn.style.background = "#232836";
    });
    modsBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleOverlay();
    });

    const parentStyle = window.getComputedStyle(container);
    if (parentStyle.display === "block") {
      container.style.display = "flex";
      container.style.alignItems = "center";
    }

    container.appendChild(modsBtn);
  }

  function updateTabStyles() {
    const tabInstalled = document.getElementById("amlr-tab-installed");
    const tabShop = document.getElementById("amlr-tab-shop");
    const tabAchievements = document.getElementById("amlr-tab-achievements");
    if (!tabInstalled || !tabShop || !tabAchievements) return;

    tabInstalled.style.background = activeTab === "installed" ? "#3559e0" : "#232836";
    tabInstalled.style.color = activeTab === "installed" ? "#fff" : "#cfd6e6";
    tabShop.style.background = activeTab === "shop" ? "#3559e0" : "#232836";
    tabShop.style.color = activeTab === "shop" ? "#fff" : "#cfd6e6";
    tabAchievements.style.background = activeTab === "achievements" ? "#3559e0" : "#232836";
    tabAchievements.style.color = activeTab === "achievements" ? "#fff" : "#cfd6e6";
  }

  function buildCreditsBadge(credits) {
    if (!credits || !String(credits).trim()) return "";
    return `<div style="font-size:12px;color:#fcd34d;margin-top:4px;">Credits: ${escapeHtml(credits)}</div>`;
  }

  function buildFavoriteButtonHtml(isFav) {
    return `<button type="button" class="amlr-fav-btn" title="${isFav ? "Unfavorite mod" : "Favorite mod"}" style="border:1px solid ${isFav ? "#f43f5e" : "#374151"};border-radius:7px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;color:${isFav ? "#fda4af" : "#cbd5e1"};background:${isFav ? "#3b1725" : "#232836"};">${isFav ? "♥ Favorited" : "♡ Favorite"}</button>`;
  }

  function bindDeveloperProfileButtons(containerEl) {
    if (!containerEl) return;
    containerEl.querySelectorAll(".amlr-dev-profile-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const devName = btn.getAttribute("data-dev-name") || "Unknown";
        openDeveloperProfileModal(devName);
      });
    });
  }

  function renderPanelContent() {
    const body = document.getElementById("amlr-body");
    if (!body) return;

    updateTabStyles();

    getInstalledMods((installedMods) => {
      getUserPublishedMods((publishedMods) => {
        getFeaturedModIds((featuredIds) => {
          getFavoriteModIds((favoriteIds) => {
            getPrivateServerConfig(async (psCfg) => {
              const currentUsername = await detectRobloxUsername();
              if (enforceBanIfNeeded(currentUsername)) return;

              const canFeature = isFeatureAdmin(currentUsername);

              const allCandidatePlaceIds = [
                ...installedMods.map((m) => m.placeId),
                ...publishedMods.map((m) => m.placeId),
                ...remoteShopMods.map((m) => m.placeId)
              ];
              await Promise.all([
                fetchPlaceIconsBatch(allCandidatePlaceIds),
                fetchEventsForPlacesBatch(allCandidatePlaceIds),
                fetchBadgesForPlacesBatch(allCandidatePlaceIds)
              ]);

              body.innerHTML = "";
              updatePrivateServerFooterUi(psCfg);

              if (activeTab === "achievements") {
                syncAchievementsState(false, (achievementsList) => {
                  const unlockedCount = achievementsList.filter((a) => a.unlocked).length;
                  const summaryBanner = document.createElement("div");
                  summaryBanner.style.cssText =
                    "background:#1b2030;border:1px solid #2b334a;border-radius:10px;padding:10px 12px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;";
                  summaryBanner.innerHTML = `
                    <div>
                      <div style="font-size:14px;font-weight:700;color:#ffffff;">🏆 Achievements</div>
                      <div style="font-size:12px;color:#94a3b8;margin-top:2px;">Complete actions in AMLR to unlock badges</div>
                    </div>
                    <span style="font-size:12px;font-weight:800;background:#1e3a8a;color:#bfdbfe;padding:4px 9px;border-radius:6px;">${unlockedCount} / ${achievementsList.length} Unlocked</span>
                  `;
                  body.appendChild(summaryBanner);

                  achievementsList.forEach((ach) => {
                    const pct = Math.round((ach.progress / Math.max(ach.goal, 1)) * 100);
                    const achCard = document.createElement("div");
                    achCard.style.cssText = ach.unlocked
                      ? "background:#182824;border:1px solid #10b981;border-radius:10px;padding:11px 12px;margin-bottom:9px;"
                      : "background:#1e2330;border:1px solid #2a3042;border-radius:10px;padding:11px 12px;margin-bottom:9px;";

                    achCard.innerHTML = `
                      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
                        <div style="display:flex;align-items:flex-start;gap:10px;min-width:0;flex:1;">
                          <div style="width:36px;height:36px;border-radius:8px;background:${ach.unlocked ? "#065f46" : "#262c3d"};color:#fff;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;">${escapeHtml(ach.icon)}</div>
                          <div style="min-width:0;flex:1;">
                            <div style="font-size:14px;font-weight:700;color:#ffffff;">${escapeHtml(ach.title)}</div>
                            <div style="font-size:12px;color:#a5b0c6;margin-top:2px;">${escapeHtml(ach.description)}</div>
                            <div style="margin-top:7px;height:6px;background:#11141c;border-radius:999px;overflow:hidden;">
                              <div style="height:100%;width:${pct}%;background:${ach.unlocked ? "#10b981" : "#3b82f6"};"></div>
                            </div>
                          </div>
                        </div>
                        <span style="font-size:11px;font-weight:700;padding:3px 8px;border-radius:6px;flex-shrink:0;background:${ach.unlocked ? "#064e3b" : "#272e3f"};color:${ach.unlocked ? "#6ee7b7" : "#94a3b8"};">${ach.unlocked ? "Unlocked" : `${ach.progress}/${ach.goal}`}</span>
                      </div>
                    `;
                    body.appendChild(achCard);
                  });
                });
                return;
              }

              if (activeTab === "installed") {
                if (installedMods.length === 0) {
                  body.innerHTML = `<div style="font-size:14px;color:#9aa5bd;text-align:center;padding:24px 0;">No mods installed. Open the Mod Shop tab to download or publish mods.</div>`;
                  return;
                }

                const favCount = installedMods.filter((m) => favoriteIds.includes(String(m.id))).length;
                const availableTags = Array.from(
                  new Set(installedMods.flatMap((m) => normalizeTags(m.tags)))
                );

                const filterBar = document.createElement("div");
                filterBar.style.cssText =
                  "display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;gap:8px;flex-wrap:wrap;";

                const tagSelectHtml =
                  availableTags.length > 0
                    ? `<select id="amlr-tag-filter-select" style="border:1px solid #374151;border-radius:7px;padding:4px 8px;font-size:12px;background:#1e2330;color:#e2e8f0;cursor:pointer;">
                        <option value="">All Tags</option>
                        ${availableTags
                          .map(
                            (t) =>
                              `<option value="${escapeHtml(t)}" ${
                                selectedTagFilter.toLowerCase() === t.toLowerCase() ? "selected" : ""
                              }># ${escapeHtml(t)}</option>`
                          )
                          .join("")}
                      </select>`
                    : "";

                filterBar.innerHTML = `
                  <span style="font-size:12px;color:#9fb0cc;">${installedMods.length} installed · ${favCount} favorited</span>
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    ${tagSelectHtml}
                    <button id="amlr-filter-favs-btn" type="button" style="border:1px solid ${showOnlyFavorites ? "#f43f5e" : "#374151"};border-radius:7px;padding:4px 10px;font-size:12px;font-weight:600;cursor:pointer;color:${showOnlyFavorites ? "#fda4af" : "#cbd5e1"};background:${showOnlyFavorites ? "#3b1725" : "#1e2330"};">
                      ${showOnlyFavorites ? "♥ Showing Favorites" : "♡ Favorites Only"}
                    </button>
                  </div>
                `;
                filterBar.querySelector("#amlr-filter-favs-btn").addEventListener("click", () => {
                  showOnlyFavorites = !showOnlyFavorites;
                  renderPanelContent();
                });
                filterBar.querySelector("#amlr-tag-filter-select")?.addEventListener("change", (e) => {
                  selectedTagFilter = e.target.value || "";
                  renderPanelContent();
                });
                body.appendChild(filterBar);

                const sortedInstalled = installedMods
                  .map((mod, originalIndex) => ({
                    mod,
                    originalIndex,
                    isFav: favoriteIds.includes(String(mod.id))
                  }))
                  .filter((entry) => {
                    if (showOnlyFavorites && !entry.isFav) return false;
                    if (selectedTagFilter) {
                      const modTags = normalizeTags(entry.mod.tags).map((t) => t.toLowerCase());
                      if (!modTags.includes(selectedTagFilter.toLowerCase())) return false;
                    }
                    return true;
                  })
                  .sort((a, b) => {
                    if (a.isFav === b.isFav) return a.originalIndex - b.originalIndex;
                    return a.isFav ? -1 : 1;
                  });

                if (sortedInstalled.length === 0) {
                  const emptyFav = document.createElement("div");
                  emptyFav.style.cssText =
                    "font-size:13px;color:#9aa5bd;text-align:center;padding:20px 0;";
                  emptyFav.textContent = selectedTagFilter
                    ? `No installed mods match tag "${selectedTagFilter}".`
                    : "No favorited mods yet. Click ♡ Favorite on any mod to pin it here.";
                  body.appendChild(emptyFav);
                  return;
                }

                sortedInstalled.forEach(({ mod, originalIndex, isFav }) => {
                  const card = document.createElement("div");
                  card.style.cssText = isFav
                    ? "background:#222436;padding:12px;border-radius:10px;margin-bottom:10px;border:1px solid #9f1239;"
                    : "background:#1e2330;padding:12px;border-radius:10px;margin-bottom:10px;border:1px solid #2a3042;";

                  const placeBadge = mod.placeId
                    ? `<span style="display:inline-block;margin-top:6px;font-size:12px;background:#2a3550;color:#93c5fd;padding:3px 8px;border-radius:5px;">Place ID: ${escapeHtml(mod.placeId)}</span>`
                    : "";

                  card.innerHTML = `
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                      <div style="display:flex;align-items:flex-start;gap:10px;min-width:0;flex:1;">
                        ${renderModIconHtml(mod.placeId, 48)}
                        <div style="min-width:0;flex:1;">
                          <div style="font-size:15px;font-weight:600;">${escapeHtml(mod.name)} <span style="color:#8b96ad;font-weight:400;">v${escapeHtml(mod.version)}</span></div>
                          <div style="margin-top:2px;">${buildDevLinkHtml(mod.author || "Unknown", "by ", "#8b96ad")}</div>
                          <div style="font-size:13px;color:#a5b0c6;margin-top:4px;line-height:1.35;">${escapeHtml(mod.description)}</div>
                          ${buildModTagsHtml(mod.tags)}
                          ${buildModLinksHtml(mod.links)}
                          ${buildCreditsBadge(mod.credits)}
                          ${placeBadge}
                          ${buildPlaceBadgesHtml(mod.placeId)}
                          ${buildPlaceEventsHtml(mod.placeId)}
                        </div>
                      </div>
                      <div style="display:flex;flex-direction:column;gap:6px;flex-shrink:0;">
                        <button class="amlr-toggle-btn" style="border:none;border-radius:7px;padding:7px 12px;font-size:13px;font-weight:600;cursor:pointer;color:#fff;background:${mod.enabled ? "#2e8a57" : "#8a363e"};">${mod.enabled ? "Enabled" : "Disabled"}</button>
                        ${buildFavoriteButtonHtml(isFav)}
                        <button class="amlr-remove-btn" style="border:none;border-radius:7px;padding:5px 10px;font-size:12px;cursor:pointer;color:#cbd5e1;background:#2c3244;">Remove</button>
                      </div>
                    </div>
                  `;

                  card.querySelector(".amlr-toggle-btn").addEventListener("click", () => {
                    installedMods[originalIndex].enabled = !installedMods[originalIndex].enabled;
                    saveInstalledMods(installedMods, renderPanelContent);
                  });

                  card.querySelector(".amlr-fav-btn").addEventListener("click", () => {
                    toggleFavoriteMod(mod.id, (nowFav) => {
                      syncAchievementsState(false, () => {
                        const statusEl = document.getElementById("amlr-launch-status");
                        if (statusEl) {
                          statusEl.textContent = nowFav
                            ? `Added "${mod.name}" to favorites!`
                            : `Removed "${mod.name}" from favorites.`;
                        }
                        renderPanelContent();
                      });
                    });
                  });

                  card.querySelector(".amlr-remove-btn").addEventListener("click", () => {
                    installedMods.splice(originalIndex, 1);
                    saveInstalledMods(installedMods, renderPanelContent);
                  });

                  bindDeveloperProfileButtons(card);
                  bindTagFilterChips(card);
                  body.appendChild(card);
                });
              } else {
                const mergedMap = new Map();
                remoteShopMods.forEach((rMod) => {
                  if (isBannedUsername(rMod.author)) return;
                  mergedMap.set(rMod.id, {
                    ...rMod,
                    tags: normalizeTags(rMod.tags),
                    links: normalizeModLinks(rMod.links),
                    isLocalPublished: false,
                    featured: Boolean(rMod.featured) || featuredIds.includes(rMod.id),
                    isFav: favoriteIds.includes(String(rMod.id))
                  });
                });
                publishedMods.forEach((m) => {
                  if (isBannedUsername(m.author)) return;
                  const existing = mergedMap.get(m.id);
                  mergedMap.set(m.id, {
                    ...(existing || {}),
                    ...m,
                    tags: normalizeTags(m.tags || existing?.tags),
                    links: normalizeModLinks(m.links || existing?.links),
                    isLocalPublished: true,
                    featured:
                      Boolean(m.featured) || Boolean(existing?.featured) || featuredIds.includes(m.id),
                    isFav: favoriteIds.includes(String(m.id))
                  });
                });

                const combinedShop = Array.from(mergedMap.values()).sort((a, b) => {
                  if (a.featured !== b.featured) return a.featured ? -1 : 1;
                  if (a.isFav !== b.isFav) return a.isFav ? -1 : 1;
                  return 0;
                });

                const shopTags = Array.from(
                  new Set(combinedShop.flatMap((m) => normalizeTags(m.tags)))
                );
                if (shopTags.length > 0) {
                  const shopFilterRow = document.createElement("div");
                  shopFilterRow.style.cssText =
                    "display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;gap:8px;flex-wrap:wrap;";
                  shopFilterRow.innerHTML = `
                    <span style="font-size:12px;color:#9fb0cc;">${combinedShop.length} shop mod${combinedShop.length === 1 ? "" : "s"}</span>
                    <select id="amlr-shop-tag-filter" style="border:1px solid #374151;border-radius:7px;padding:4px 8px;font-size:12px;background:#1e2330;color:#e2e8f0;cursor:pointer;">
                      <option value="">All Tags</option>
                      ${shopTags
                        .map(
                          (t) =>
                            `<option value="${escapeHtml(t)}" ${
                              selectedTagFilter.toLowerCase() === t.toLowerCase() ? "selected" : ""
                            }># ${escapeHtml(t)}</option>`
                        )
                        .join("")}
                    </select>
                  `;
                  shopFilterRow
                    .querySelector("#amlr-shop-tag-filter")
                    .addEventListener("change", (e) => {
                      selectedTagFilter = e.target.value || "";
                      renderPanelContent();
                    });
                  body.appendChild(shopFilterRow);
                }

                const filteredShop = selectedTagFilter
                  ? combinedShop.filter((m) =>
                      normalizeTags(m.tags).some(
                        (t) => t.toLowerCase() === selectedTagFilter.toLowerCase()
                      )
                    )
                  : combinedShop;

                if (filteredShop.length === 0) {
                  const emptyMsg = document.createElement("div");
                  emptyMsg.style.cssText =
                    "font-size:13px;color:#9aa5bd;text-align:center;padding:12px 0 14px;";
                  emptyMsg.textContent = selectedTagFilter
                    ? `No shop mods match tag "${selectedTagFilter}".`
                    : "No mods published yet. Publish your own mod below!";
                  body.appendChild(emptyMsg);
                } else {
                  filteredShop.forEach((shopMod) => {
                    const alreadyInstalled = installedMods.some((m) => m.id === shopMod.id);
                    const matchesUser =
                      currentUsername &&
                      shopMod.author &&
                      shopMod.author.toLowerCase() === currentUsername.toLowerCase();
                    const canEditOrUnpublish =
                      Boolean(matchesUser) ||
                      Boolean(
                        shopMod.isLocalPublished &&
                          (!shopMod.author || shopMod.author === "Anonymous" || !currentUsername)
                      );

                    const card = document.createElement("div");
                    card.style.cssText = shopMod.featured
                      ? "background:#232638;padding:12px;border-radius:10px;margin-bottom:10px;border:1px solid #eab308;box-shadow:0 0 12px rgba(234,179,8,0.15);"
                      : shopMod.isFav
                        ? "background:#222436;padding:12px;border-radius:10px;margin-bottom:10px;border:1px solid #9f1239;"
                        : "background:#1e2330;padding:12px;border-radius:10px;margin-bottom:10px;border:1px solid #2a3042;";

                    const featuredBadge = shopMod.featured
                      ? `<span style="display:inline-block;margin-bottom:5px;font-size:11px;font-weight:700;letter-spacing:0.4px;background:#422006;color:#facc15;border:1px solid #ca8a04;padding:2px 8px;border-radius:5px;">★ FEATURED</span>`
                      : "";

                    const placeBadge = shopMod.placeId
                      ? `<span style="display:inline-block;margin-top:6px;font-size:12px;background:#2a3550;color:#93c5fd;padding:3px 8px;border-radius:5px;">Redirects to Place: ${escapeHtml(shopMod.placeId)}</span>`
                      : "";

                    const featureBtnHtml = canFeature
                      ? `<button class="amlr-feature-btn" style="border:none;border-radius:7px;padding:5px 10px;font-size:12px;font-weight:600;cursor:pointer;color:${shopMod.featured ? "#1f2937" : "#facc15"};background:${shopMod.featured ? "#facc15" : "#3a3118"};">${shopMod.featured ? "Unfeature" : "★ Feature"}</button>`
                      : "";

                    const editBtnHtml = canEditOrUnpublish
                      ? `<button class="amlr-edit-btn" style="border:none;border-radius:7px;padding:5px 10px;font-size:12px;font-weight:600;cursor:pointer;color:#e0e7ff;background:#313b5c;">Edit</button>`
                      : "";

                    const deleteShopBtnHtml = shopMod.isLocalPublished
                      ? `<button class="amlr-unpublish-btn" style="border:none;border-radius:7px;padding:5px 10px;font-size:12px;cursor:pointer;color:#fca5a5;background:#3a2329;">Unpublish</button>`
                      : "";

                    card.innerHTML = `
                      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                        <div style="display:flex;align-items:flex-start;gap:10px;min-width:0;flex:1;">
                          ${renderModIconHtml(shopMod.placeId, 48)}
                          <div style="min-width:0;flex:1;">
                            ${featuredBadge}
                            <div style="font-size:15px;font-weight:600;">${escapeHtml(shopMod.name)} <span style="color:#8b96ad;font-weight:400;">v${escapeHtml(shopMod.version)}</span></div>
                            <div style="margin-top:2px;">${buildDevLinkHtml(shopMod.author, "Dev: ", "#93c5fd")}</div>
                            <div style="font-size:13px;color:#a5b0c6;margin-top:4px;line-height:1.35;">${escapeHtml(shopMod.description)}</div>
                            ${buildModTagsHtml(shopMod.tags)}
                            ${buildModLinksHtml(shopMod.links)}
                            ${buildCreditsBadge(shopMod.credits)}
                            ${placeBadge}
                            ${buildPlaceBadgesHtml(shopMod.placeId)}
                            ${buildPlaceEventsHtml(shopMod.placeId)}
                          </div>
                        </div>
                        <div style="display:flex;flex-direction:column;gap:6px;flex-shrink:0;">
                          <button class="amlr-install-btn" ${alreadyInstalled ? "disabled" : ""} style="border:none;border-radius:8px;padding:8px 14px;font-size:13px;font-weight:600;cursor:${alreadyInstalled ? "default" : "pointer"};color:#fff;background:${alreadyInstalled ? "#3b4254" : "#2563eb"};">
                            ${alreadyInstalled ? "Installed" : "Download"}
                          </button>
                          ${buildFavoriteButtonHtml(shopMod.isFav)}
                          ${featureBtnHtml}
                          ${editBtnHtml}
                          ${deleteShopBtnHtml}
                        </div>
                      </div>
                    `;

                    if (!alreadyInstalled) {
                      card.querySelector(".amlr-install-btn").addEventListener("click", () => {
                        installedMods.push({
                          id: shopMod.id,
                          name: shopMod.name,
                          version: shopMod.version,
                          author: shopMod.author,
                          credits: shopMod.credits || "",
                          description: shopMod.description,
                          tags: normalizeTags(shopMod.tags),
                          links: normalizeModLinks(shopMod.links),
                          placeId: shopMod.placeId || "",
                          enabled: true
                        });
                        saveInstalledMods(installedMods, () => {
                          syncAchievementsState(false, () => {
                            activeTab = "installed";
                            renderPanelContent();
                          });
                        });
                      });
                    }

                    card.querySelector(".amlr-fav-btn").addEventListener("click", () => {
                      toggleFavoriteMod(shopMod.id, (nowFav) => {
                        syncAchievementsState(false, () => {
                          const statusEl = document.getElementById("amlr-launch-status");
                          if (statusEl) {
                            statusEl.textContent = nowFav
                              ? `Added "${shopMod.name}" to favorites!`
                              : `Removed "${shopMod.name}" from favorites.`;
                          }
                          renderPanelContent();
                        });
                      });
                    });

                    if (canFeature) {
                      card.querySelector(".amlr-feature-btn").addEventListener("click", async () => {
                        const currentlyFeatured = shopMod.featured;
                        const nextFeatured = !currentlyFeatured;
                        const nextFeaturedIds = nextFeatured
                          ? Array.from(new Set([...featuredIds, shopMod.id]))
                          : featuredIds.filter((id) => id !== shopMod.id);

                        const updatedPublished = publishedMods.map((m) =>
                          m.id === shopMod.id ? { ...m, featured: nextFeatured } : m
                        );
                        remoteShopMods = remoteShopMods.map((m) =>
                          m.id === shopMod.id ? { ...m, featured: nextFeatured } : m
                        );

                        try {
                          await updateSupabaseMod(shopMod.id, { featured: nextFeatured });
                        } catch (err) {
                          console.error("AMLR Supabase feature update failed:", err);
                        }

                        saveFeaturedModIds(nextFeaturedIds, () => {
                          saveUserPublishedMods(updatedPublished, () => {
                            const statusEl = document.getElementById("amlr-launch-status");
                            if (statusEl) {
                              statusEl.textContent = nextFeatured
                                ? `Featured "${shopMod.name}"!`
                                : `Removed "${shopMod.name}" from Featured.`;
                            }
                            renderPanelContent();
                            refreshRemoteShop();
                          });
                        });
                      });
                    }

                    if (canEditOrUnpublish) {
                      card.querySelector(".amlr-edit-btn").addEventListener("click", () => {
                        editingModId = shopMod.id;
                        if (!publishedMods.some((m) => m.id === shopMod.id)) {
                          publishedMods.push({
                            id: shopMod.id,
                            name: shopMod.name,
                            version: shopMod.version,
                            author: shopMod.author,
                            credits: shopMod.credits || "",
                            description: shopMod.description,
                            tags: normalizeTags(shopMod.tags),
                            links: normalizeModLinks(shopMod.links),
                            placeId: shopMod.placeId || "",
                            featured: Boolean(shopMod.featured)
                          });
                          saveUserPublishedMods(publishedMods);
                        }
                        renderPanelContent();
                        const formEl = document.getElementById("amlr-publish-form");
                        if (formEl) {
                          formEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
                        }
                      });
                    }

                    if (shopMod.isLocalPublished) {
                      card.querySelector(".amlr-unpublish-btn").addEventListener("click", () => {
                        if (editingModId === shopMod.id) {
                          editingModId = null;
                        }
                        const updatedPublished = publishedMods.filter((m) => m.id !== shopMod.id);
                        const nextFeaturedIds = featuredIds.filter((id) => id !== shopMod.id);
                        saveFeaturedModIds(nextFeaturedIds, () => {
                          saveUserPublishedMods(updatedPublished, renderPanelContent);
                        });
                      });
                    }

                    bindDeveloperProfileButtons(card);
                    bindTagFilterChips(card);
                    body.appendChild(card);
                  });
                }

                const modBeingEdited = editingModId
                  ? publishedMods.find((m) => m.id === editingModId) ||
                    remoteShopMods.find((m) => m.id === editingModId) ||
                    null
                  : null;
                if (editingModId && !modBeingEdited) {
                  editingModId = null;
                }

                const publishBox = document.createElement("div");
                publishBox.id = "amlr-publish-form";
                publishBox.style.cssText = modBeingEdited
                  ? "background:#1c2233;padding:12px;border-radius:10px;border:1px solid #60a5fa;margin-top:8px;"
                  : "background:#191d28;padding:12px;border-radius:10px;border:1px dashed #374151;margin-top:8px;";

                const adminBadge = canFeature
                  ? ` <span style="font-size:11px;background:#422006;color:#facc15;padding:1px 6px;border-radius:4px;margin-left:4px;">★ Feature Admin</span>`
                  : "";

                const devDisplay = currentUsername
                  ? `<div style="font-size:12px;color:#6ee7b7;margin-bottom:8px;">Dev (Roblox Username): ${buildDevLinkHtml(currentUsername, "", "#6ee7b7")}${adminBadge}</div>`
                  : `<input id="amlr-pub-author" value="${escapeHtml(modBeingEdited ? modBeingEdited.author : "")}" placeholder="Your Roblox Username (not logged in)" style="width:100%;box-sizing:border-box;margin-bottom:8px;padding:8px;border-radius:6px;border:1px solid #374151;background:#11141c;color:#fff;font-size:13px;" />`;

                const cancelEditBtnHtml = modBeingEdited
                  ? `<button id="amlr-cancel-edit-btn" style="border:none;border-radius:8px;padding:9px 12px;font-size:13px;font-weight:600;cursor:pointer;color:#fca5a5;background:#3a2329;">Cancel</button>`
                  : "";

                const initialTagsText = normalizeTags(modBeingEdited ? modBeingEdited.tags : []).join(", ");
                const initialLinksText = formatLinksForInput(modBeingEdited ? modBeingEdited.links : []);

                publishBox.innerHTML = `
                  <div style="font-size:14px;font-weight:600;margin-bottom:6px;">
                    ${modBeingEdited ? `Editing Mod: ${escapeHtml(modBeingEdited.name)}` : "Publish a Mod to Shop"}
                  </div>
                  ${devDisplay}
                  <input id="amlr-pub-name" value="${escapeHtml(modBeingEdited ? modBeingEdited.name : "")}" placeholder="Mod Name (e.g. Forsaken Hardcore)" style="width:100%;box-sizing:border-box;margin-bottom:8px;padding:8px;border-radius:6px;border:1px solid #374151;background:#11141c;color:#fff;font-size:13px;" />
                  <input id="amlr-pub-version" value="${escapeHtml(modBeingEdited ? modBeingEdited.version : "1.0")}" placeholder="Version (e.g. 1.0)" style="width:100%;box-sizing:border-box;margin-bottom:8px;padding:8px;border-radius:6px;border:1px solid #374151;background:#11141c;color:#fff;font-size:13px;" />
                  <input id="amlr-pub-place" value="${escapeHtml(modBeingEdited ? modBeingEdited.placeId : "")}" placeholder="Target Place ID (optional, numbers only)" style="width:100%;box-sizing:border-box;margin-bottom:4px;padding:8px;border-radius:6px;border:1px solid #374151;background:#11141c;color:#fff;font-size:13px;" />
                  <div id="amlr-place-owner-hint" style="font-size:11px;color:#9fb0cc;margin-bottom:8px;"></div>
                  <input id="amlr-pub-tags" value="${escapeHtml(initialTagsText)}" placeholder="Mod Tags (comma-separated, e.g. Standalone fangame)" style="width:100%;box-sizing:border-box;margin-bottom:5px;padding:8px;border-radius:6px;border:1px solid #374151;background:#11141c;color:#fff;font-size:13px;" />
                  <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;">
                    <button type="button" class="amlr-quick-tag-btn" data-quick-tag="Standalone fangame" style="border:1px solid #2e5c52;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:700;cursor:pointer;background:#15332d;color:#6ee7b7;">+ Standalone fangame</button>
                    <button type="button" class="amlr-quick-tag-btn" data-quick-tag="Custom assets" style="border:1px solid #2e5c52;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:700;cursor:pointer;background:#15332d;color:#6ee7b7;">+ Custom assets</button>
                    <button type="button" class="amlr-quick-tag-btn" data-quick-tag="Hardcore" style="border:1px solid #2e5c52;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:700;cursor:pointer;background:#15332d;color:#6ee7b7;">+ Hardcore</button>
                  </div>
                  <input id="amlr-pub-links" value="${escapeHtml(initialLinksText)}" placeholder="Mod Links (optional, e.g. Wiki | https://... or Discord URL)" style="width:100%;box-sizing:border-box;margin-bottom:8px;padding:8px;border-radius:6px;border:1px solid #374151;background:#11141c;color:#fff;font-size:13px;" />
                  <input id="amlr-pub-credits" value="${escapeHtml(modBeingEdited ? modBeingEdited.credits : "")}" placeholder="Mod Credits (optional — credit place creator if not yours)" style="width:100%;box-sizing:border-box;margin-bottom:8px;padding:8px;border-radius:6px;border:1px solid #374151;background:#11141c;color:#fff;font-size:13px;" />
                  <input id="amlr-pub-desc" value="${escapeHtml(modBeingEdited ? modBeingEdited.description : "")}" placeholder="Mod description" style="width:100%;box-sizing:border-box;margin-bottom:10px;padding:8px;border-radius:6px;border:1px solid #374151;background:#11141c;color:#fff;font-size:13px;" />
                  <div style="display:flex;gap:8px;">
                    <button id="amlr-publish-btn" style="flex:1;border:none;border-radius:8px;padding:9px;font-size:13px;font-weight:600;cursor:pointer;color:#fff;background:${modBeingEdited ? "#2563eb" : "#2e8a57"};">
                      ${modBeingEdited ? "Save Changes" : "Publish to Shop"}
                    </button>
                    ${cancelEditBtnHtml}
                    <button id="amlr-copy-json-btn" title="Copy JSON to share in remote catalog" style="border:none;border-radius:8px;padding:9px 12px;font-size:13px;font-weight:600;cursor:pointer;color:#e2e8f0;background:#2c3244;">Copy JSON</button>
                  </div>
                `;

                const placeInput = publishBox.querySelector("#amlr-pub-place");
                const tagsInput = publishBox.querySelector("#amlr-pub-tags");
                const linksInput = publishBox.querySelector("#amlr-pub-links");
                const creditsInput = publishBox.querySelector("#amlr-pub-credits");
                const ownerHint = publishBox.querySelector("#amlr-place-owner-hint");

                publishBox.querySelectorAll(".amlr-quick-tag-btn").forEach((qBtn) => {
                  qBtn.addEventListener("click", () => {
                    const quickTag = qBtn.getAttribute("data-quick-tag") || "";
                    if (!quickTag) return;
                    const nextTags = normalizeTags([...normalizeTags(tagsInput.value), quickTag]);
                    tagsInput.value = nextTags.join(", ");
                  });
                });

                const checkPlaceOwnerHint = async () => {
                  const val = placeInput.value.trim();
                  if (!/^\d+$/.test(val)) {
                    ownerHint.textContent = "";
                    return;
                  }
                  ownerHint.textContent = "Checking place owner, badges & events...";
                  const [owner, events, badges] = await Promise.all([
                    fetchPlaceOwner(val),
                    fetchEventsForPlace(val),
                    fetchBadgesForPlace(val)
                  ]);
                  const pubName =
                    currentUsername ||
                    publishBox.querySelector("#amlr-pub-author")?.value.trim() ||
                    "";

                  const metaParts = [];
                  if (badges.length > 0) {
                    metaParts.push(`🏅 ${badges.length} badge${badges.length > 1 ? "s" : ""}`);
                  }
                  if (events.length > 0) {
                    metaParts.push(`🎉 ${events.length} event${events.length > 1 ? "s" : ""}`);
                  }
                  const extraSummary = metaParts.length > 0 ? ` · ${metaParts.join(" · ")}` : "";

                  if (owner) {
                    const isMine = pubName && owner.toLowerCase() === pubName.toLowerCase();
                    if (!isMine) {
                      ownerHint.style.color = "#fcd34d";
                      ownerHint.textContent = `Place owner: ${owner} (not yours — add credits below)${extraSummary}`;
                      if (!creditsInput.value.trim()) {
                        creditsInput.placeholder = `Credit ${owner} (place creator)`;
                      }
                    } else {
                      ownerHint.style.color = "#6ee7b7";
                      ownerHint.textContent = `Place owner: ${owner} (yours)${extraSummary}`;
                    }
                  } else {
                    ownerHint.style.color = "#9fb0cc";
                    ownerHint.textContent = `Could not verify place owner; add credits if this place isn't yours.${extraSummary}`;
                  }
                };

                placeInput.addEventListener("input", checkPlaceOwnerHint);
                if (modBeingEdited && modBeingEdited.placeId) {
                  checkPlaceOwnerHint();
                }

                if (modBeingEdited) {
                  publishBox.querySelector("#amlr-cancel-edit-btn").addEventListener("click", () => {
                    editingModId = null;
                    renderPanelContent();
                  });
                }

                const buildModFromInputs = async () => {
                  const nameVal = publishBox.querySelector("#amlr-pub-name").value.trim();
                  const versionVal = publishBox.querySelector("#amlr-pub-version").value.trim() || "1.0";
                  const placeVal = placeInput.value.trim();
                  const tagsVal = normalizeTags(tagsInput.value);
                  const linksVal = normalizeModLinks(linksInput.value);
                  const descVal = publishBox.querySelector("#amlr-pub-desc").value.trim();
                  const fallbackAuthorInput = publishBox.querySelector("#amlr-pub-author");
                  const authorVal =
                    currentUsername ||
                    (fallbackAuthorInput ? fallbackAuthorInput.value.trim() : "") ||
                    (modBeingEdited ? modBeingEdited.author : "") ||
                    "Anonymous";

                  if (!nameVal || isBannedUsername(authorVal)) return null;

                  let creditsVal = creditsInput.value.trim();
                  if (!creditsVal && /^\d+$/.test(placeVal)) {
                    const owner = await fetchPlaceOwner(placeVal);
                    if (owner && owner.toLowerCase() !== authorVal.toLowerCase()) {
                      creditsVal = `Place by ${owner}`;
                    }
                  }

                  const existingId = modBeingEdited
                    ? modBeingEdited.id
                    : "mod-" + nameVal.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now();

                  const isFeatured = modBeingEdited
                    ? Boolean(modBeingEdited.featured) || featuredIds.includes(existingId)
                    : false;

                  return {
                    id: existingId,
                    name: nameVal,
                    version: versionVal,
                    author: authorVal,
                    credits: creditsVal,
                    description: descVal || "Community Forsaken mod",
                    tags: tagsVal,
                    links: linksVal,
                    placeId: /^\d+$/.test(placeVal) ? placeVal : "",
                    featured: isFeatured
                  };
                };

                publishBox.querySelector("#amlr-publish-btn").addEventListener("click", async () => {
                  const statusEl = document.getElementById("amlr-launch-status");
                  const modData = await buildModFromInputs();
                  if (!modData) {
                    if (statusEl) {
                      statusEl.textContent = "Cannot publish: invalid mod name or banned username.";
                    }
                    return;
                  }

                  if (modBeingEdited) {
                    let dbSynced = false;
                    try {
                      await updateSupabaseMod(modBeingEdited.id, modData);
                      dbSynced = true;
                    } catch (err) {
                      console.error("AMLR Supabase update failed:", err);
                    }

                    const updatedPublished = publishedMods.map((m) =>
                      m.id === modBeingEdited.id ? modData : m
                    );
                    const updatedInstalled = installedMods.map((m) =>
                      m.id === modBeingEdited.id
                        ? {
                            ...m,
                            name: modData.name,
                            version: modData.version,
                            author: modData.author,
                            credits: modData.credits,
                            description: modData.description,
                            tags: modData.tags,
                            links: modData.links,
                            placeId: modData.placeId
                          }
                        : m
                    );

                    editingModId = null;
                    saveUserPublishedMods(updatedPublished, () => {
                      saveInstalledMods(updatedInstalled, () => {
                        syncAchievementsState(false, () => {
                          if (statusEl) {
                            statusEl.textContent = dbSynced
                              ? `Saved & synced "${modData.name}" to database!`
                              : `Saved changes to "${modData.name}" locally.`;
                          }
                          renderPanelContent();
                          refreshRemoteShop();
                        });
                      });
                    });
                  } else {
                    let dbSynced = false;
                    try {
                      await insertSupabaseMod(modData);
                      dbSynced = true;
                    } catch (err) {
                      console.error("AMLR Supabase insert failed:", err);
                    }

                    const nextPublished = dbSynced
                      ? publishedMods
                      : [...publishedMods, modData];
                    saveUserPublishedMods(nextPublished, () => {
                      syncAchievementsState(false, () => {
                        if (statusEl) {
                          statusEl.textContent = dbSynced
                            ? `Published "${modData.name}" to shared Mod Shop!`
                            : `Published "${modData.name}" locally.`;
                        }
                        renderPanelContent();
                        refreshRemoteShop();
                      });
                    });
                  }
                });

                publishBox.querySelector("#amlr-copy-json-btn").addEventListener("click", async () => {
                  const modData = await buildModFromInputs();
                  if (!modData) return;

                  navigator.clipboard?.writeText(JSON.stringify(modData, null, 2));
                  const statusEl = document.getElementById("amlr-launch-status");
                  if (statusEl) {
                    statusEl.textContent = `Copied JSON for "${modData.name}" to clipboard!`;
                  }
                });

                bindDeveloperProfileButtons(publishBox);
                body.appendChild(publishBox);
              }
            });
          });
        });
      });
    });
  }

  function isPlayButton(target) {
    if (!isForsakenPage() || isBannedUsername(cachedRobloxUsername)) return null;

    const btn = target.closest("button, a, [role='button']");
    if (
      !btn ||
      btn.closest(
        "#amlr-ext-panel, #amlr-continue-section, #amlr-mod-picker-modal, #amlr-changelog-modal, #amlr-dev-profile-modal, #amlr-danger-modal"
      ) ||
      btn.id === "amlr-open-mods-btn"
    ) {
      return null;
    }

    const label = (btn.innerText || btn.getAttribute("aria-label") || "").trim().toLowerCase();
    const isPlayText =
      label === "play" ||
      label.startsWith("play ") ||
      label === "jogar" ||
      label.startsWith("jogar ");

    const isRobloxPlayContainer = btn.closest(".btn-common-play-game-lg, [data-testid='play-button']");
    return isPlayText || isRobloxPlayContainer ? btn : null;
  }

  ["pointerdown", "mousedown"].forEach((evtName) => {
    document.addEventListener(
      evtName,
      (event) => {
        if (isPlayButton(event.target)) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      },
      true
    );
  });

  document.addEventListener(
    "click",
    (event) => {
      if (!isPlayButton(event.target)) return;

      event.preventDefault();
      event.stopImmediatePropagation();

      getInstalledMods((mods) => {
        handlePlayRequest(mods);
      });
    },
    true
  );

  async function syncAmlrForCurrentRoute(routeChanged = false) {
    if (!isAllowedAmlrPage()) {
      cleanupInjectedAmlrUi();
      return;
    }

    const currentUser = await detectRobloxUsername();
    if (enforceBanIfNeeded(currentUser)) {
      return;
    }

    if (isForsakenPage()) {
      injectModsButtonBesidePlay();
    } else {
      const existingModsBtn = document.getElementById("amlr-open-mods-btn");
      if (existingModsBtn) existingModsBtn.remove();
    }

    if (isHomePage()) {
      renderAmrlContinueSection();
    } else {
      const existingContinue = document.getElementById("amlr-continue-section");
      if (existingContinue) existingContinue.remove();
    }

    if (routeChanged) {
      if (isForsakenPage()) {
        openOverlay();
      } else {
        const existingPanel = document.getElementById("amlr-ext-panel");
        if (existingPanel) existingPanel.remove();
      }
      checkAndShowChangelogOnUpdate();
      checkAndShowDangerAlert();
    }
  }

  const observer = new MutationObserver(() => {
    const currentHref = window.location.href;
    const routeChanged = currentHref !== lastCheckedHref;
    if (routeChanged) {
      lastCheckedHref = currentHref;
    }
    syncAmlrForCurrentRoute(routeChanged);
  });
  observer.observe(document.body, { childList: true, subtree: true });

  lastCheckedHref = window.location.href;
  syncAmlrForCurrentRoute(true);
})();
