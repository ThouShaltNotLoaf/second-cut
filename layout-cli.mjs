#!/usr/bin/env node
import { parseArgs } from "node:util";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { stressPeerRows } from "./layout.mjs";

const usage =
  "node layout-cli.mjs <page.html|http(s)://url> --cards SELECTOR --title SELECTOR --action SELECTOR --text 'Longer title' [--index 1] [--channel chrome]";
async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      ...Object.fromEntries(
        ["cards", "title", "action", "text", "index", "channel"].map((key) => [
          key,
          { type: "string" },
        ]),
      ),
      help: { type: "boolean" },
    },
  });
  if (values.help) return console.log(usage);
  if (positionals.length !== 1) throw new Error(usage);
  const { chromium } = await import("playwright").catch(() => {
    throw new Error(
      "Run npm ci in the Second Cut folder to install the browser tools.",
    );
  });
  const browser = await chromium.launch({ channel: values.channel });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
      reducedMotion: "reduce",
    });
    const target = positionals[0];
    await page.goto(
      /^https?:\/\//i.test(target)
        ? target
        : pathToFileURL(resolve(target)).href,
    );
    const report = await stressPeerRows(page, {
      ...values,
      index: Number(values.index ?? 1),
    });
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
