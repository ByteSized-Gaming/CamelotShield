const DEFAULT_YOUTUBE_LAYERS = {
  playerData: true,
  network: true,
  cosmetic: true,
  skipper: false,
  ssap: false
};

const DEFAULT_SETTINGS = {
  allowlistedSites: [],
  youtubeLayers: DEFAULT_YOUTUBE_LAYERS,
  totalBlocked: 0,
  todayBlocked: 0,
  statsDate: new Date().toISOString().slice(0, 10)
};

const ALLOW_RULE_START = 10000;
const YOUTUBE_ALLOW_RULE_ID = 90000;
const YOUTUBE_MATCHES = ["*://*.youtube.com/*"];

// One registered script per YouTube layer, so a layer that is off leaves nothing on the page.
const YOUTUBE_SCRIPTS = {
  playerData: { id: "camelot-youtube-main", js: ["content/youtube-main.js"], world: "MAIN" },
  cosmetic: { id: "camelot-youtube-css", css: ["content/youtube.css"] },
  skipper: { id: "camelot-youtube-skipper", js: ["content/youtube-skipper.js"] },
  ssap: { id: "camelot-youtube-ssap", js: ["content/youtube-ssap.js"], world: "MAIN" }
};

const tabCounts = new Map();
let syncQueue = Promise.resolve();

function normalizeHost(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/^www\./, "")
    .replace(/^\.+|\.+$/g, "");
}

function isSupportedHost(host) {
  return Boolean(host) && !host.includes(":") && host.includes(".");
}

async function getSettings() {
  const settings = await chrome.storage.local.get(DEFAULT_SETTINGS);
  const today = new Date().toISOString().slice(0, 10);

  if (settings.statsDate !== today) {
    settings.statsDate = today;
    settings.todayBlocked = 0;
    await chrome.storage.local.set({ statsDate: today, todayBlocked: 0 });
  }

  settings.youtubeLayers = { ...DEFAULT_YOUTUBE_LAYERS, ...settings.youtubeLayers };
  return settings;
}

async function syncAllowRules() {
  const { allowlistedSites, youtubeLayers } = await getSettings();
  const currentRules = await chrome.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = currentRules
    .filter((rule) => rule.id >= ALLOW_RULE_START)
    .map((rule) => rule.id);

  const addRules = allowlistedSites.map((host, index) => ({
    id: ALLOW_RULE_START + index,
    priority: 10000,
    action: { type: "allowAllRequests" },
    condition: {
      requestDomains: [host],
      resourceTypes: ["main_frame"]
    }
  }));

  if (!youtubeLayers.network) {
    addRules.push({
      id: YOUTUBE_ALLOW_RULE_ID,
      priority: 10000,
      action: { type: "allow" },
      condition: { initiatorDomains: ["youtube.com"] }
    });
  }

  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules });
}

async function syncYoutubeScripts() {
  const { allowlistedSites, youtubeLayers } = await getSettings();
  const paused = allowlistedSites
    .map(normalizeHost)
    .some((host) => host === "youtube.com" || host.endsWith(".youtube.com"));

  const wanted = Object.entries(YOUTUBE_SCRIPTS)
    .filter(([layer]) => !paused && youtubeLayers[layer])
    .map(([, script]) => ({
      ...script,
      matches: YOUTUBE_MATCHES,
      runAt: "document_start",
      allFrames: false,
      persistAcrossSessions: true
    }));

  // Change only what differs. Re-registering everything each time the worker
  // wakes leaves a gap in which a page can load unprotected.
  const allIds = Object.values(YOUTUBE_SCRIPTS).map((script) => script.id);
  const registered = (await chrome.scripting.getRegisteredContentScripts())
    .map((script) => script.id)
    .filter((id) => allIds.includes(id));
  const wantedIds = wanted.map((script) => script.id);
  const stale = registered.filter((id) => !wantedIds.includes(id));
  const missing = wanted.filter((script) => !registered.includes(script.id));

  if (stale.length) await chrome.scripting.unregisterContentScripts({ ids: stale });
  if (missing.length) await chrome.scripting.registerContentScripts(missing);
}

function queueSync() {
  const run = syncQueue.then(async () => {
    await syncAllowRules();
    await syncYoutubeScripts();
  });
  syncQueue = run.catch((error) => console.warn("Unable to sync protection", error));
  return run;
}

async function setYoutubeLayer(layer, enabled) {
  if (!Object.hasOwn(DEFAULT_YOUTUBE_LAYERS, layer)) throw new Error("Unknown YouTube layer.");
  const { youtubeLayers } = await getSettings();
  youtubeLayers[layer] = enabled;
  await chrome.storage.local.set({ youtubeLayers });
  await queueSync();
  return { youtubeLayers };
}

async function setSiteEnabled(rawHost, enabled) {
  const host = normalizeHost(rawHost);
  if (!isSupportedHost(host)) {
    throw new Error("This page cannot be controlled by the extension.");
  }

  const settings = await getSettings();
  const sites = new Set(settings.allowlistedSites.map(normalizeHost));

  if (enabled) {
    sites.delete(host);
  } else {
    sites.add(host);
  }

  const allowlistedSites = [...sites].sort();
  await chrome.storage.local.set({ allowlistedSites });
  await queueSync();
  return { enabled, allowlistedSites };
}

async function updateBadge(tabId, count) {
  if (typeof tabId !== "number" || tabId < 0) return;
  const text = count > 999 ? "999+" : count > 0 ? String(count) : "";
  await chrome.action.setBadgeBackgroundColor({ tabId, color: "#C9962E" });
  await chrome.action.setBadgeText({ tabId, text });
}

async function recordBlocked(tabId, amount = 1) {
  const safeAmount = Math.max(1, Math.min(Number(amount) || 1, 100));
  const settings = await getSettings();
  await chrome.storage.local.set({
    totalBlocked: settings.totalBlocked + safeAmount,
    todayBlocked: settings.todayBlocked + safeAmount
  });

  if (typeof tabId === "number" && tabId >= 0) {
    const nextCount = (tabCounts.get(tabId) || 0) + safeAmount;
    tabCounts.set(tabId, nextCount);
    await updateBadge(tabId, nextCount);
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));
  await chrome.storage.local.set({ ...DEFAULT_SETTINGS, ...existing });
  await queueSync();
});

chrome.runtime.onStartup.addListener(async () => {
  await queueSync();
});

chrome.tabs.onRemoved.addListener((tabId) => tabCounts.delete(tabId));
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === "loading") {
    tabCounts.set(tabId, 0);
    updateBadge(tabId, 0);
  }
});

if (chrome.declarativeNetRequest.onRuleMatchedDebug) {
  chrome.declarativeNetRequest.onRuleMatchedDebug.addListener((details) => {
    if (details.rule.ruleId < ALLOW_RULE_START) {
      recordBlocked(details.tabId, 1);
    }
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const handle = async () => {
    if (message?.type === "GET_STATE") {
      const host = normalizeHost(message.host);
      const settings = await getSettings();
      return {
        enabled: isSupportedHost(host) && !settings.allowlistedSites.includes(host),
        supported: isSupportedHost(host),
        host,
        todayBlocked: settings.todayBlocked,
        totalBlocked: settings.totalBlocked,
        tabBlocked: tabCounts.get(message.tabId) || 0
      };
    }

    if (message?.type === "SET_SITE_ENABLED") {
      return setSiteEnabled(message.host, Boolean(message.enabled));
    }

    if (message?.type === "GET_YOUTUBE_LAYERS") {
      return { youtubeLayers: (await getSettings()).youtubeLayers };
    }

    if (message?.type === "SET_YOUTUBE_LAYER") {
      return setYoutubeLayer(message.layer, Boolean(message.enabled));
    }

    if (message?.type === "COSMETIC_BLOCKED") {
      await recordBlocked(sender.tab?.id, message.count);
      return { ok: true };
    }

    if (message?.type === "RESET_STATS") {
      tabCounts.clear();
      await chrome.storage.local.set({
        totalBlocked: 0,
        todayBlocked: 0,
        statsDate: new Date().toISOString().slice(0, 10)
      });
      return { ok: true };
    }

    throw new Error("Unknown request.");
  };

  handle().then(sendResponse).catch((error) => sendResponse({ error: error.message }));
  return true;
});

queueSync().catch(() => {});
