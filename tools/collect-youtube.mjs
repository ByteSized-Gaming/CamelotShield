// Copies the YouTube parts of a uBlock build into youtube/. Run by update-youtube.sh.
import fs from "node:fs";
import path from "node:path";

const [out, ublock, dest, ublockCommit, uassetsCommit] = process.argv.slice(2);
const isYoutube = (host) => /(?:^|\.)(?:youtube|youtube-nocookie|youtubekids)\.com$/.test(host);

const copy = (from, to) => {
  fs.mkdirSync(path.dirname(path.join(dest, to)), { recursive: true });
  fs.copyFileSync(from, path.join(dest, to));
};

fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(dest, { recursive: true });

// Network rules, merged into one ruleset and limited to YouTube pages.
const rules = [];
const resources = new Set();
const ids = ["ublock-filters", "easylist", "easyprivacy"];
for (const id of ids) {
  const file = path.join(out, "rulesets/main", `${id}.json`);
  if (!fs.existsSync(file)) continue;
  for (const rule of JSON.parse(fs.readFileSync(file, "utf8"))) {
    const { condition, action } = rule;
    if (condition.initiatorDomains) {
      condition.initiatorDomains = condition.initiatorDomains.filter(isYoutube);
      if (!condition.initiatorDomains.length) continue;
    } else if (!condition.requestDomains?.some(isYoutube) &&
      !/youtube(?:-nocookie|kids)?\.com/.test(condition.urlFilter ?? condition.regexFilter ?? "")) {
      continue;
    }
    const resource = action.redirect?.extensionPath;
    if (resource) {
      resources.add(resource);
      action.redirect.extensionPath = `/youtube${resource}`;
    }
    rules.push({ ...rule, id: rules.length + 1 });
  }
}
fs.writeFileSync(path.join(dest, "rules.json"), JSON.stringify(rules, null, 1) + "\n");
for (const resource of resources) {
  copy(path.join(ublock, "src", resource), resource.slice(1));
}

// Page scripts and cosmetic filters.
const scripts = { main: [], isolated: [] };
const scripting = path.join(out, "rulesets/scripting");
for (const world of Object.keys(scripts)) {
  const found = ids.filter((id) => fs.existsSync(path.join(scripting, "scriptlet", world, `${id}.js`)));
  if (!found.length) continue;
  for (const name of ["scriptlet-begin", ...found, "scriptlet-end"]) {
    copy(path.join(scripting, "scriptlet", world, `${name}.js`), `${world}/${name}.js`);
    scripts[world].push(`youtube/${world}/${name}.js`);
  }
}

const cosmetic = [];
const cosmeticScripts = [];
const uiJs = path.join(ublock, "platform/mv3/extension/js/scripting");
for (const name of ["css-api", "isolated-api", "css-procedural-api"]) {
  copy(path.join(uiJs, `${name}.js`), `css/${name}.js`);
  cosmeticScripts.push(`youtube/css/${name}.js`);
}
for (const id of ids) {
  const json = path.join(scripting, "specific", `${id}.json`);
  if (!fs.existsSync(json)) continue;
  copy(json, `css/${id}.json`);
  copy(json.replace(/on$/, ""), `css/${id}.js`);
  cosmetic.push(id);
  cosmeticScripts.push(`youtube/css/${id}.js`);
}
copy(path.join(uiJs, "css-specific.js"), "css/css-specific.js");
cosmeticScripts.push("youtube/css/css-specific.js");

fs.writeFileSync(path.join(dest, "build.json"), JSON.stringify({
  ublock: ublockCommit, uassets: uassetsCommit, scripts, cosmetic, cosmeticScripts
}, null, 2) + "\n");
console.log(`\n${rules.length} network rules, resources: ${[...resources].join(" ") || "none"}`);
