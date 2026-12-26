const siteList = document.querySelector("#site-list");
const emptyState = document.querySelector("#empty-state");
const form = document.querySelector("#add-form");
const input = document.querySelector("#site-input");
const message = document.querySelector("#form-message");
const todayCount = document.querySelector("#today-count");
const totalCount = document.querySelector("#total-count");

function normalizeHost(value) {
  let candidate = value.trim().toLowerCase();
  if (!candidate) return "";
  try {
    if (!candidate.includes("://")) candidate = `https://${candidate}`;
    return new URL(candidate).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function renderSites(sites) {
  siteList.replaceChildren();
  emptyState.hidden = sites.length > 0;

  for (const host of sites) {
    const item = document.createElement("li");
    const label = document.createElement("span");
    const button = document.createElement("button");
    label.textContent = host;
    button.type = "button";
    button.textContent = "Resume protection";
    button.addEventListener("click", async () => {
      await chrome.runtime.sendMessage({ type: "SET_SITE_ENABLED", host, enabled: true });
      await load();
    });
    item.append(label, button);
    siteList.append(item);
  }
}

async function load() {
  const data = await chrome.storage.local.get({
    allowlistedSites: [],
    todayBlocked: 0,
    totalBlocked: 0
  });
  renderSites(data.allowlistedSites);
  todayCount.textContent = new Intl.NumberFormat().format(data.todayBlocked);
  totalCount.textContent = new Intl.NumberFormat().format(data.totalBlocked);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.textContent = "";
  const host = normalizeHost(input.value);
  if (!host || !host.includes(".") || host.includes(":")) {
    message.textContent = "Enter a valid website domain.";
    return;
  }

  const result = await chrome.runtime.sendMessage({
    type: "SET_SITE_ENABLED",
    host,
    enabled: false
  });
  if (result?.error) {
    message.textContent = result.error;
    return;
  }
  input.value = "";
  await load();
});

document.querySelector("#reset-button").addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "RESET_STATS" });
  await load();
});

const layerInputs = document.querySelectorAll("[data-layer]");

async function loadLayers() {
  const { youtubeLayers } = await chrome.runtime.sendMessage({ type: "GET_YOUTUBE_LAYERS" });
  for (const box of layerInputs) box.checked = youtubeLayers[box.dataset.layer];
}

for (const box of layerInputs) {
  box.addEventListener("change", async () => {
    await chrome.runtime.sendMessage({
      type: "SET_YOUTUBE_LAYER",
      layer: box.dataset.layer,
      enabled: box.checked
    });
    await loadLayers();
  });
}

loadLayers();
chrome.storage.onChanged.addListener(load);
load();
