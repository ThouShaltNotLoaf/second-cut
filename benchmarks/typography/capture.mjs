// Usage: node capture.mjs manifest.json > observations.json
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve, dirname } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const manifest = process.argv[2];
if (!manifest) throw new Error("Pass a local manifest.json. See README.md.");
const rows = JSON.parse(await readFile(manifest, "utf8"));
if (!Array.isArray(rows) || !rows.length) throw new Error("Expected at least one archived page.");
const browser = await chromium.launch({channel: process.env.SECOND_CUT_BROWSER || undefined});
const captures = [];
try {
  for (const row of rows) {
    for (const key of ["file","cohort","caseId","condition","provenance","date"])
      if (typeof row[key] !== "string" || !row[key].trim()) throw new Error("Missing " + key);
    if (!["generated","baseline"].includes(row.cohort)) throw new Error("Unknown cohort.");
    if (!Object.keys(row.roles ?? {}).length) throw new Error("Choose at least one role.");
    const file = resolve(dirname(manifest), row.file);
    const context = await browser.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: "block"});
    try {
      const page = await context.newPage();
      await page.route(/^https?:/, route => route.abort());
      await page.goto(pathToFileURL(file).href);
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const cdp = await context.newCDPSession(page);
      await cdp.send("DOM.enable");
      await cdp.send("CSS.enable");
      const {root} = await cdp.send("DOM.getDocument");
      const measured = {};
      for (const [role, selector] of Object.entries(row.roles)) {
        if (!["heading","reading","interface","metadata"].includes(role)) throw new Error("Unknown role: " + role);
        const node = page.locator(selector);
        if (await node.count() !== 1 || !await node.isVisible()) throw new Error("Choose one visible element: " + selector);
        const css = await node.evaluate(el => {
          if (el.children.length || !el.textContent.trim()) throw new Error("Select a leaf containing representative text.");
          const s = getComputedStyle(el);
          return {stack:s.fontFamily, weight:s.fontWeight, size:s.fontSize, tracking:s.letterSpacing, lineHeight:s.lineHeight};
        });
        const {nodeId} = await cdp.send("DOM.querySelector", {nodeId:root.nodeId, selector});
        const {fonts} = await cdp.send("CSS.getPlatformFontsForNode", {nodeId});
        const counts = new Map();
        for (const font of fonts) counts.set(font.familyName, (counts.get(font.familyName) ?? 0) + font.glyphCount);
        const ranked = [...counts].sort((a,b) => b[1] - a[1]);
        if (!ranked[0]?.[1] || ranked[0][1] === ranked[1]?.[1]) throw new Error("No single dominant rendered family for " + selector);
        measured[role] = {selector, ...css, family:ranked[0][0], fonts};
      }
      const {file: archivedFile, roles, ...metadata} = row;
      captures.push({...metadata, archivedFile, sha256:createHash("sha256").update(await readFile(file)).digest("hex"),
        browser:browser.version(), platform:process.platform, roles:measured});
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
console.log(JSON.stringify(captures, null, 2));
