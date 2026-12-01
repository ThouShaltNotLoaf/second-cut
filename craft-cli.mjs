import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "playwright";
import { inspectCraft } from "./craft.mjs";

const { positionals, values } = parseArgs({allowPositionals:true, options:{channel:{type:"string"}}});
const demo = positionals.length === 0;
if (!demo && positionals.length !== 2) throw new Error("Pass a page and a JSON selectors file, or omit both to run the handoff example.");
const probes = JSON.parse(await readFile(demo ? new URL("./examples/craft.json", import.meta.url) : positionals[1], "utf8"));
const target = demo ? new URL("./examples/craft.html", import.meta.url).href : positionals[0];
const browser = await chromium.launch({channel:values.channel});
try {
  const page = await browser.newPage({viewport:{width:960,height:800}, reducedMotion:"reduce"});
  await page.goto(demo || /^https?:\/\//i.test(target) ? target : pathToFileURL(resolve(target)).href);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const report = {viewport:page.viewportSize(), original:await page.evaluate(inspectCraft, probes)};
  if (demo) {
    await page.getByLabel("Revised").check();
    report.revised = await page.evaluate(inspectCraft, probes);
  }
  console.log(JSON.stringify(report,null,2));
} finally { await browser.close(); }
