// Preloaded into uBlock's ruleset builder by update-youtube.sh.
// Serves filter lists from local clones, keeping only filters that mention YouTube.
import { readFile } from "node:fs/promises";

const lists = process.env.UASSETS_DIR;
const base = "https://ublockorigin.github.io/uAssets/";
const local = {
  "thirdparties/easylist.txt": "thirdparties/easylist/easylist.txt",
  "thirdparties/easyprivacy.txt": "thirdparties/easylist/easyprivacy.txt"
};
const mentionsYoutube = /(?<![\w-])(?:youtube(?:-nocookie|kids)?\.com|googlevideo\.com)/;

function keepYoutube(text) {
  const kept = [];
  let group = [];
  for (const line of text.split(/\r?\n/)) {
    group.push(line);
    if (line.endsWith(" \\")) continue; // filter continues on the next line
    const whole = group.join("\n");
    if (line.startsWith("!#") || (!whole.startsWith("!") && mentionsYoutube.test(whole))) {
      kept.push(whole);
    }
    group = [];
  }
  return kept.join("\n") || "! empty";
}

globalThis.fetch = async (url) => {
  if (!String(url).startsWith(base)) throw new Error(`Unexpected URL: ${url}`);
  const name = String(url).slice(base.length).replace(".min.txt", ".txt");
  return new Response(keepYoutube(await readFile(`${lists}/${local[name] ?? name}`, "utf8")));
};
