const elements = {
  toggle: document.querySelector("#shield-toggle"),
  status: document.querySelector("#status-title"),
  site: document.querySelector("#site-name"),
  hint: document.querySelector("#hint"),
  tabCount: document.querySelector("#tab-count"),
  todayCount: document.querySelector("#today-count"),
  totalCount: document.querySelector("#total-count"),
  settings: document.querySelector("#settings-button")
};

let activeTab;
let currentHost = "";
let enabled = false;

function formatCount(value) {
  return new Intl.NumberFormat().format(Number(value) || 0);
}

function render(state) {
  enabled = Boolean(state.enabled);
  currentHost = state.host || "";
  elements.toggle.disabled = !state.supported;
  elements.toggle.classList.toggle("off", !enabled);
  elements.toggle.setAttribute("aria-pressed", String(enabled));
  elements.status.textContent = state.supported
    ? enabled ? "Shield is active" : "Shield is paused"
    : "This page is protected by Chrome";
  elements.site.textContent = state.supported ? currentHost : "Open a regular website to use site controls";
  elements.hint.textContent = state.supported
    ? enabled
      ? "Select the shield to pause protection on this site."
      : "Select the shield to resume protection, then reload."
    : "Chrome does not allow extensions to filter this page.";
  elements.tabCount.textContent = formatCount(state.tabBlocked);
  elements.todayCount.textContent = formatCount(state.todayBlocked);
  elements.totalCount.textContent = formatCount(state.totalBlocked);
}

async function load() {
  [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let host = "";
  try {
    host = new URL(activeTab.url).hostname;
  } catch {}

  const state = await chrome.runtime.sendMessage({
    type: "GET_STATE",
    host,
    tabId: activeTab.id
  });
  render(state);
}

elements.toggle.addEventListener("click", async () => {
  if (!currentHost) return;
  elements.toggle.disabled = true;
  const nextEnabled = !enabled;
  const result = await chrome.runtime.sendMessage({
    type: "SET_SITE_ENABLED",
    host: currentHost,
    enabled: nextEnabled
  });

  if (result?.error) {
    elements.hint.textContent = result.error;
    elements.toggle.disabled = false;
    return;
  }

  enabled = nextEnabled;
  await chrome.tabs.reload(activeTab.id);
  window.close();
});

elements.settings.addEventListener("click", () => chrome.runtime.openOptionsPage());
load().catch((error) => {
  elements.status.textContent = "Unable to load";
  elements.hint.textContent = error.message;
});
