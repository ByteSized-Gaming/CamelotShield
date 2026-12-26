// Optional, off by default. Skips prerolls that YouTube joins into the video
// stream. It has to watch every Array.push on the page, which is easy to detect.
(() => {
  "use strict";

  const ssapEntities = new Map();
  let lastUrl = location.href;

  function captureSsapEntity(value) {
    if (!value || typeof value !== "object") return;
    if (value.namespace !== "ssap" || value.id == null) return;

    const start = Number(value.start);
    const end = Number(value.end);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return;
    ssapEntities.set(String(value.id), { start, end });
  }

  const originalArrayPush = Array.prototype.push;
  Array.prototype.push = new Proxy(originalArrayPush, {
    apply(target, self, items) {
      for (let i = 0; i < items.length; i += 1) captureSsapEntity(items[i]);
      return Reflect.apply(target, self, items);
    }
  });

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
