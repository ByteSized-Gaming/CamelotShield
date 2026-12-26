(() => {
  if (window.top !== window) return;

  const host = location.hostname.toLowerCase().replace(/^www\./, "");
  if (!host || location.protocol === "chrome-extension:") return;

  const selectors = [
    ".adsbygoogle",
    ".ad-banner",
    ".ad-container",
    ".advertisement",
    ".advertising",
    "[data-ad-slot]",
    "[data-ad-unit]",
    "[aria-label='Advertisement']",
    "[aria-label='advertisement']",
    "iframe[src*='doubleclick.net']",
    "iframe[src*='googlesyndication.com']",
    "iframe[src*='amazon-adsystem.com']",
    "amp-ad",
    "amp-embed[type='taboola']"
  ];

  let enabled = false;
  let observer;
  let pendingCount = 0;
  let reportTimer;

  function reportHidden() {
    if (!pendingCount) return;
    chrome.runtime.sendMessage({ type: "COSMETIC_BLOCKED", count: pendingCount });
    pendingCount = 0;
    reportTimer = undefined;
  }

  function hideMatches(root = document) {
    if (!enabled || !root.querySelectorAll) return;
    const selectorText = selectors.join(",");
    const matches = [...root.querySelectorAll(selectorText)];
    if (root.matches?.(selectorText)) matches.unshift(root);
    let hidden = 0;

    for (const element of matches) {
      if (element.dataset.camelotShieldHidden === "true") continue;
      element.dataset.camelotShieldHidden = "true";
      element.style.setProperty("display", "none", "important");
      hidden += 1;
    }

    if (hidden) {
      pendingCount += hidden;
      if (!reportTimer) reportTimer = setTimeout(reportHidden, 750);
    }
  }

  function start() {
    enabled = true;
    hideMatches();
    observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) hideMatches(node);
        }
      }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  chrome.runtime.sendMessage({ type: "GET_STATE", host }).then((state) => {
    if (state?.enabled) {
      if (document.documentElement) start();
      else document.addEventListener("DOMContentLoaded", start, { once: true });
    }
  }).catch(() => {});
})();
