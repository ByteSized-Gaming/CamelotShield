// Optional, off by default. Mutes, speeds up and skips ads that still play.
// No real viewer does this, so it is the easiest layer for YouTube to notice.
(() => {
  "use strict";

  const skipSelectors = [
    ".ytp-ad-skip-button",
    ".ytp-ad-skip-button-modern",
    ".ytp-skip-ad-button",
    "button.ytp-ad-skip-button"
  ];

  let adWasShowing = false;
  let activeVideo;
  let originalVideoState;
  let timer;

  function restoreVideo() {
    if (!activeVideo || !originalVideoState) return;
    try {
      activeVideo.playbackRate = originalVideoState.playbackRate;
      activeVideo.muted = originalVideoState.muted;
    } catch {}
    activeVideo = undefined;
    originalVideoState = undefined;
  }

  function clickSkipButtons(player) {
    for (const selector of skipSelectors) {
      const button = player.querySelector(selector) || document.querySelector(selector);
      if (button instanceof HTMLElement && button.offsetParent !== null) {
        button.click();
      }
    }
  }

  function accelerateAd(video) {
    if (!(video instanceof HTMLVideoElement)) return;

    if (activeVideo !== video) {
      restoreVideo();
      activeVideo = video;
      originalVideoState = {
        muted: video.muted,
        playbackRate: video.playbackRate || 1
      };
    }

    try {
      video.muted = true;
      if (video.playbackRate < 16) video.playbackRate = 16;

      if (Number.isFinite(video.duration) && video.duration > 0 && video.duration <= 600) {
        const seekableEnd = video.seekable.length
          ? video.seekable.end(video.seekable.length - 1)
          : 0;
        if (seekableEnd >= video.duration - 0.5) {
          video.currentTime = Math.max(0, video.duration - 0.05);
        }
      }
      video.play().catch(() => {});
    } catch {}
  }

  function processPlayer() {
    const player = document.querySelector("#movie_player");
    if (!player) return;

    const adShowing = player.classList.contains("ad-showing") ||
      player.classList.contains("ad-interrupting");

    if (adShowing) {
      clickSkipButtons(player);
      accelerateAd(player.querySelector("video"));
      if (!adWasShowing) {
        adWasShowing = true;
        chrome.runtime.sendMessage({ type: "COSMETIC_BLOCKED", count: 1 }).catch(() => {});
      }
    } else if (adWasShowing) {
      adWasShowing = false;
      restoreVideo();
    }
  }

  function start() {
    const observer = new MutationObserver(processPlayer);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
      childList: true,
      subtree: true
    });
    timer = setInterval(processPlayer, 200);
    processPlayer();
  }

  if (document.documentElement) start();
  else document.addEventListener("DOMContentLoaded", start, { once: true });

  window.addEventListener("pagehide", () => {
    if (timer) clearInterval(timer);
    restoreVideo();
  }, { once: true });
})();
