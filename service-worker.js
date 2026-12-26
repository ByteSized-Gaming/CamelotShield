const DEFAULT_SETTINGS = {
  allowlistedSites: [],
  totalBlocked: 0,
  todayBlocked: 0,
  statsDate: new Date().toISOString().slice(0, 10)
};

const ALLOW_RULE_START = 10000;
const YOUTUBE_SCRIPT_PREFIX = "camelot-youtube-";
const YOUTUBE_MATCHES = [
  "*://*.youtube.com/*",
  "*://*.youtube-nocookie.com/*",
  "*://*.youtubekids.com/*"
];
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

  return settings;
}

async function syncAllowRules() {
  const { allowlistedSites } = await getSettings();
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

  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules });
}

async function loadJson(path) {
  return (await fetch(chrome.runtime.getURL(path))).json();
}

// The files in youtube/ are generated from uBlock Origin by tools/update-youtube.sh.
async function syncYoutubeScripts() {
  const { allowlistedSites } = await getSettings();
  const paused = allowlistedSites
    .map(normalizeHost)
    .some((host) => host === "youtube.com" || host.endsWith(".youtube.com"));

  const build = await loadJson("youtube/build.json");
  const version = `${build.ublock.slice(0, 8)}-${build.uassets.slice(0, 8)}`;
  const common = {
    matches: YOUTUBE_MATCHES,
    allFrames: true,
    runAt: "document_start",
    persistAcrossSessions: true
  };
  const wanted = paused ? [] : [
    { id: "main", js: build.scripts.main, world: "MAIN", matchOriginAsFallback: true },
    { id: "isolated", js: build.scripts.isolated, world: "ISOLATED", matchOriginAsFallback: true },
    { id: "css", js: build.cosmeticScripts, css: ["content/youtube.css"], world: "ISOLATED" }
  ]
    .filter((script) => script.js.length)
    .map((script) => ({
      ...common,
      ...script,
      id: `${YOUTUBE_SCRIPT_PREFIX}${script.id}-${version}`
    }));

  const registered = (await chrome.scripting.getRegisteredContentScripts())
    .map((script) => script.id)
    .filter((id) => id.startsWith(YOUTUBE_SCRIPT_PREFIX));
  const wantedIds = wanted.map((script) => script.id);
  const stale = registered.filter((id) => !wantedIds.includes(id));
  const missing = wanted.filter((script) => !registered.includes(script.id));

  // Change only what differs, so a page never loads while scripts are missing.
  if (missing.length) {
    await chrome.storage.session.clear();
    for (const id of build.cosmetic) {
      await chrome.storage.local.set({ [`css.specific.${id}`]: await loadJson(`youtube/css/${id}.json`) });
    }
  }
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
    if (details.rule.rulesetId === "core_rules") {
      recordBlocked(details.tabId, 1);
    }
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Requests from uBlock's cosmetic filtering scripts.
  if (message?.what === "insertCSS" || message?.what === "removeCSS") {
    if (typeof sender.tab?.id !== "number") return false;
    chrome.scripting[message.what]({
      css: message.css,
      origin: "USER",
      target: { tabId: sender.tab.id, frameIds: [sender.frameId] }
    }).catch(() => {});
    return false;
  }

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

// uBlock's cosmetic filtering script caches its results in session storage.
chrome.storage.session.setAccessLevel({ accessLevel: "TRUSTED_AND_UNTRUSTED_CONTEXTS" });
queueSync().catch(() => {});
