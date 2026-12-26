// Runs in the page (MAIN world) on YouTube, before any page script.
//
// Renames ad fields in player data so the player finds no ads to schedule.
// Only the few requests that carry player data are touched, and native
// functions are wrapped with Proxy, not replaced with custom functions.
(() => {
  "use strict";

  const AD_KEYS = ["adPlacements", "adSlots", "playerAds"];
  const AD_KEY_TEXT = /"(?:adPlacements|adSlots|playerAds)"(?=\s*:)/g;
  const PLAYER_PATH = /^\/(?:youtubei\/v1\/(?:player|get_watch|reel\/reel_watch_sequence)|playlist|watch)$/;

  function isPlayerUrl(value) {
    try {
      const url = new URL(value, location.href);
      return /(?:^|\.)youtube\.com$/.test(url.hostname) && PLAYER_PATH.test(url.pathname);
    } catch {
      return false;
    }
  }

  const cleanText = (text) => text.replace(AD_KEY_TEXT, '"no_ads"');

  function cleanObject(data) {
    if (!data || typeof data !== "object") return data;
    for (const target of [data, data.playerResponse]) {
      if (!target || typeof target !== "object") continue;
      for (const key of AD_KEYS) {
        if (key in target) delete target[key];
      }
    }
    return data;
  }

  // 1. Player data written into the page's own HTML.
  let initialResponse = cleanObject(window.ytInitialPlayerResponse);
  try {
    Object.defineProperty(window, "ytInitialPlayerResponse", {
      configurable: true,
      enumerable: true,
      get: () => initialResponse,
      set: (value) => { initialResponse = cleanObject(value); }
    });
  } catch {}

  // 2. Player data loaded with fetch().
  async function cleanResponse(response) {
    if (!response.ok || !response.body) return response;
    let before;
    try {
      before = await response.clone().text();
    } catch {
      return response;
    }
    const after = cleanText(before);
    if (after === before) return response;

    const cleaned = new Response(after, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers
    });
    for (const key of ["url", "type", "redirected"]) {
      Object.defineProperty(cleaned, key, { value: response[key] });
    }
    return cleaned;
  }

  window.fetch = new Proxy(window.fetch, {
    apply(target, self, args) {
      const result = Reflect.apply(target, self, args);
      const input = args[0];
      const url = input instanceof Request ? input.url : String(input);
      return isPlayerUrl(url) ? result.then(cleanResponse) : result;
    }
  });

  // 3. Player data loaded with XMLHttpRequest.
  const watched = new WeakSet();
  const cache = new WeakMap();
  const xhrProto = XMLHttpRequest.prototype;

  xhrProto.open = new Proxy(xhrProto.open, {
    apply(target, self, args) {
      cache.delete(self);
      if (isPlayerUrl(String(args[1]))) watched.add(self);
      else watched.delete(self);
      return Reflect.apply(target, self, args);
    }
  });

  for (const name of ["response", "responseText"]) {
    const descriptor = Object.getOwnPropertyDescriptor(xhrProto, name);
    Object.defineProperty(xhrProto, name, {
      ...descriptor,
      get: new Proxy(descriptor.get, {
        apply(target, self, args) {
          const value = Reflect.apply(target, self, args);
          if (!watched.has(self) || self.readyState !== 4) return value;
          if (typeof value === "string") {
            const hit = cache.get(self);
            if (hit?.before === value) return hit.after;
            const after = cleanText(value);
            cache.set(self, { before: value, after });
            return after;
          }
          return self.responseType === "json" ? cleanObject(value) : value;
        }
      })
    });
  }

  // 4. A same-origin iframe would otherwise hand the page an unfiltered fetch().
  Node.prototype.appendChild = new Proxy(Node.prototype.appendChild, {
    apply(target, self, args) {
      const node = Reflect.apply(target, self, args);
      if (node instanceof HTMLIFrameElement) {
        try {
          if (node.contentWindow?.location.href === "about:blank") {
            node.contentWindow.fetch = window.fetch;
          }
        } catch {}
      }
      return node;
    }
  });
})();
