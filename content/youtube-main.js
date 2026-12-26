(() => {
  "use strict";

  if (window.__camelotShieldYoutubeMain) return;
  window.__camelotShieldYoutubeMain = true;

  const blockedKeys = new Set([
    "adPlacements",
    "playerAds",
    "adSlots",
    "adBreakHeartbeatParams",
    "adBreakParams",
    "adPlaybackContext",
    "linearAdSequenceRenderer",
    "adSlotRenderer",
    "displayAdRenderer",
    "inFeedAdLayoutRenderer",
    "mastheadAdRenderer",
    "promotedSparklesWebRenderer",
    "promotedVideoRenderer"
  ]);

  const originalJsonParse = JSON.parse.bind(JSON);
  const ssapEntities = new Map();
  let lastUrl = location.href;

  function looksLikePlayerData(value) {
    if (!value || typeof value !== "object") return false;
    try {
      return Boolean(
        value.responseContext ||
        value.videoDetails ||
        value.playabilityStatus ||
        value.playerResponse ||
        value.playerConfig ||
        value.adPlacements ||
        value.playerAds ||
        value.adSlots
      );
    } catch {
      return false;
    }
  }

  function sanitizePlayerData(root) {
    if (!root || typeof root !== "object") return root;

    const queue = [root];
    const seen = new WeakSet();
    let inspected = 0;

    while (queue.length && inspected < 8000) {
      const current = queue.shift();
      if (!current || typeof current !== "object" || seen.has(current)) continue;
      seen.add(current);
      inspected += 1;

      if (current.playerConfig?.audioConfig?.muteOnStart === true) {
        current.playerConfig.audioConfig.muteOnStart = false;
      }

      for (const key of Object.keys(current)) {
        if (blockedKeys.has(key)) {
          try { delete current[key]; } catch {}
          continue;
        }

        const child = current[key];
        if (child && typeof child === "object") queue.push(child);
      }
    }

    return root;
  }

  JSON.parse = function camelotShieldJsonParse(...args) {
    const parsed = originalJsonParse(...args);
    return looksLikePlayerData(parsed) ? sanitizePlayerData(parsed) : parsed;
  };

  const originalResponseJson = Response.prototype.json;
  Response.prototype.json = function camelotShieldResponseJson(...args) {
    return originalResponseJson.apply(this, args).then((data) =>
      looksLikePlayerData(data) ? sanitizePlayerData(data) : data
    );
  };

  const originalThen = Promise.prototype.then;
  Promise.prototype.then = function camelotShieldThen(onFulfilled, onRejected) {
    if (typeof onFulfilled !== "function") {
      return originalThen.call(this, onFulfilled, onRejected);
    }

    const wrapped = function camelotShieldFulfilled(value) {
      if (looksLikePlayerData(value)) sanitizePlayerData(value);
      return onFulfilled.call(this, value);
    };
    return originalThen.call(this, wrapped, onRejected);
  };

  function guardInitialValue(propertyName) {
    let storedValue;
    try {
      storedValue = sanitizePlayerData(window[propertyName]);
      Object.defineProperty(window, propertyName, {
        configurable: true,
        enumerable: true,
        get: () => storedValue,
        set: (value) => { storedValue = sanitizePlayerData(value); }
      });
    } catch {}
  }

  guardInitialValue("ytInitialPlayerResponse");
  guardInitialValue("ytInitialData");

  function captureSsapEntity(value) {
    if (!value || typeof value !== "object") return;
    if (value.namespace !== "ssap" || value.id == null) return;

    const start = Number(value.start);
    const end = Number(value.end);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return;
    ssapEntities.set(String(value.id), { start, end });
  }

  const originalArrayPush = Array.prototype.push;
  Array.prototype.push = function camelotShieldArrayPush(...items) {
    for (const item of items) captureSsapEntity(item);
    return Reflect.apply(originalArrayPush, this, items);
  };

  function skipServerInsertedPreroll(video) {
    if (!(video instanceof HTMLVideoElement) || !ssapEntities.size) return;
    if (!Number.isFinite(video.duration) || video.duration <= 0) return;

    const entities = [...ssapEntities.values()].sort((a, b) => a.end - b.end);
    const last = entities[entities.length - 1];
    const timelineEnd = last.end / 1000;
    const contentStart = last.start / 1000;

    if (Math.abs(video.duration - timelineEnd) <= 2 && video.currentTime < contentStart - 0.15) {
      try { video.currentTime = contentStart; } catch {}
    }
  }

  document.addEventListener("loadedmetadata", (event) => skipServerInsertedPreroll(event.target), true);
  document.addEventListener("durationchange", (event) => skipServerInsertedPreroll(event.target), true);
  document.addEventListener("timeupdate", (event) => skipServerInsertedPreroll(event.target), true);
  document.addEventListener("yt-navigate-start", () => {
    if (lastUrl !== location.href) {
      lastUrl = location.href;
      ssapEntities.clear();
    }
  });
})();
