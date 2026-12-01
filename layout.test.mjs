import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { stressPeerRows } from "./layout.mjs";

test("longer titles expose a regression; the fixed row holds, and all DOM edits are restored", async () => {
  const browser = await chromium.launch({
    channel: process.env.SECOND_CUT_BROWSER || undefined,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 950, height: 760 },
    });
    await page.goto(new URL("./examples/plans.html", import.meta.url).href);
    const base = {
      cards: ".before .plan",
      title: "h3",
      action: "button",
      text: "Family with extra storage",
    };
    const markup = await page.locator("main").innerHTML();
    const { results } = await stressPeerRows(page, base);
    assert.deepEqual(
      results.map((r) => r.status),
      ["new misalignment", "new misalignment", "no peer row", "no peer row"],
    );
    assert.equal(results[0].before.spread, 0);
    const fixed = await stressPeerRows(page, {
      ...base,
      cards: ".fixed .plan",
    });
    assert.deepEqual(
      fixed.results.map((r) => r.status),
      ["aligned", "aligned", "no peer row", "no peer row"],
    );
    assert.deepEqual(page.viewportSize(), { width: 950, height: 760 });
    assert.equal(await page.locator("main").innerHTML(), markup);
    await page.addStyleTag({ content: ".before .row{align-items:center}" });
    const centered = await stressPeerRows(page, {
      ...base,
      widths: [1280],
      scales: [1],
    });
    assert.equal(centered.results[0].status, "new misalignment");
    await page.addStyleTag({
      content: ".before .plan:first-child button{margin-top:32px}",
    });
    assert.equal(
      (await stressPeerRows(page, { ...base, widths: [1280], scales: [1] }))
        .results[0].status,
      "already staggered",
    );
    await assert.rejects(
      stressPeerRows(page, { ...base, title: ".missing", scales: [2] }),
      /No title/,
    );
    assert.deepEqual(page.viewportSize(), { width: 950, height: 760 });
    assert.equal(await page.locator("main").innerHTML(), markup);
  } finally {
    await browser.close();
  }
});

test("rendered reviewer reads dynamic text and reports selectors from visible DOM", async () => {
  const { reviewPage } = await import("./page.mjs");
  const browser = await chromium.launch({
    channel: process.env.SECOND_CUT_BROWSER || undefined,
  });
  try {
    const page = await browser.newPage();
    await page.setContent(
      '<style>.hidden{display:none}</style><main id="billing"><section><h2>Invoices</h2><p></p></section><section><h2 class="hidden">Accounts</h2><p>Accounts</p></section></main>',
    );
    await page
      .locator("section p")
      .first()
      .evaluate((p) => (p.textContent = "Invoices"));
    const { findings } = await reviewPage(page);
    assert.equal(findings.length, 1);
    assert.equal(
      await page.locator(findings[0].selector).textContent(),
      "Invoices",
    );
    assert.equal(
      await page.locator(findings[0].keptSelector).evaluate((el) => el.tagName),
      "H2",
    );
  } finally {
    await browser.close();
  }
});

test("type inventory compares visible peers within the same role, family and weight", async () => {
  const { reviewPage } = await import("./page.mjs");
  const browser = await chromium.launch({
    channel: process.env.SECOND_CUT_BROWSER || undefined,
  });
  try {
    const page = await browser.newPage();
    await page.setContent(
      '<main style="font-family:Arial"><p style="font-size:14px">Due today</p><p style="font-size:16px">Due tomorrow</p><h2 style="font-size:15px">Payments</h2><p hidden style="font-size:12px">Hidden</p></main>',
    );
    const { typography } = await reviewPage(page, {
      context: "interface",
      currentFamily: "Public Sans",
    });
    assert.equal(typography.inventory.nearSizes.length, 1);
    assert.deepEqual(typography.inventory.nearSizes[0].sizes, [14, 16]);
    assert.equal(
      typography.inventory.styles.some((s) => s.sample === "Hidden"),
      false,
    );
    assert.equal(
      typography.candidates.some((f) => f.family === "Public Sans"),
      false,
    );
  } finally {
    await browser.close();
  }
});

test("receipt review measures the rendered decimal column and skips mixed currencies and identifiers", async () => {
  const { reviewPage } = await import("./page.mjs");
  const browser = await chromium.launch({ channel: process.env.SECOND_CUT_BROWSER || undefined });
  try {
    const page = await browser.newPage();
    await page.goto(new URL("./examples/plans.html", import.meta.url).href);
    const check = async () => (await reviewPage(page, { context: "data" })).typography.amountColumns;
    const [finding] = await check();
    assert.equal(finding.column, 1);
    assert.ok(finding.decimalSpreadPx > 20);
    assert.equal((await check()).length, 1);
    const first = page.locator("tbody td").first();
    for (const value of ["£7.42", "ID-7.42"]) {
      await first.evaluate((el, text) => { el.textContent = text; }, value);
      assert.deepEqual(await check(), []);
    }
  } finally {
    await browser.close();
  }
});

test("the handoff reproduces three relationships and preserves the page during measurements", async () => {
  const { readFile } = await import("node:fs/promises");
  const { reviewPage } = await import("./page.mjs");
  const craft = JSON.parse(await readFile(new URL("./examples/craft.json", import.meta.url), "utf8"));
  const browser = await chromium.launch({channel:process.env.SECOND_CUT_BROWSER || undefined});
  try {
    const page = await browser.newPage({viewport:{width:390,height:800}});
    await page.goto(new URL("./examples/craft.html", import.meta.url).href);
    const body = await page.locator("body").innerHTML();
    const before = (await reviewPage(page, {craft})).craft;
    assert.deepEqual(before.map(r => r.status), Array(3).fill("inspect"));
    assert.equal(before[0].measurements.spreadPx, 8);
    assert.deepEqual(before[1].measurements, {withinGroupPx:20, betweenGroupsPx:6});
    assert.equal(before[2].measurements.expectedInnerPx,12);
    assert.equal(await page.locator("body").innerHTML(), body);
    await page.getByLabel("Use longer records").check();
    const clipped = () => page.locator("#project-name").evaluate(el => el.scrollWidth > el.clientWidth);
    assert.ok(await clipped());
    await page.getByLabel("Revised").check();
    const after = (await reviewPage(page,{craft})).craft;
    assert.deepEqual(after.map(r => r.status), Array(3).fill("within tolerance"));
    assert.deepEqual(after[1].measurements, {withinGroupPx:4, betweenGroupsPx:18});
    assert.equal(await clipped(), false);
    await page.addStyleTag({content:".craft-shell {padding-left:18px}"});
    assert.equal((await reviewPage(page,{craft})).craft[2].status,"skipped");
  } finally { await browser.close(); }
});

test("handoff version choices stay separate from the record option across input states and wrapping", async () => {
  const { inspectCraft } = await import("./craft.mjs");
  const browser = await chromium.launch({channel:process.env.SECOND_CUT_BROWSER || undefined});
  try {
    const page = await browser.newPage();
    await page.goto(new URL("./examples/craft.html", import.meta.url).href);
    const option = page.getByRole("checkbox", {name:"Use longer records"});
    const revised = page.getByRole("radio", {name:"Revised"});
    const original = page.getByRole("radio", {name:"Original"});
    const probe = {rule:"control-spacing",controls:".craft-controls label",minGapPx:8};
    for (const width of [960,320]) {
      await page.setViewportSize({width,height:800});
      await original.check();
      const start = await page.locator(".craft-option").boundingBox();
      await original.focus();
      await page.keyboard.press("ArrowRight");
      assert.ok(await revised.isChecked());
      assert.ok(await revised.evaluate(el => el === document.activeElement && getComputedStyle(el.nextElementSibling).outlineStyle === "solid"));
      await page.keyboard.press("Tab");
      assert.ok(await option.evaluate(el => el === document.activeElement &&
        getComputedStyle(el).outlineStyle === "solid" && getComputedStyle(el.parentElement).outlineStyle === "none"));
      await page.keyboard.press("Space");
      await option.hover();
      assert.deepEqual(await page.locator(".craft-option").boundingBox(), start);
      const [measurement] = await page.evaluate(inspectCraft, [probe]);
      assert.equal(measurement.status,"within tolerance");
      assert.equal(measurement.measurements.gaps[0].gapPx,8);
      assert.ok(start.height >= 44);
      const versions = await page.locator(".craft-versions").boundingBox();
      if (width === 320) assert.ok(start.y >= versions.y + versions.height + 8);
      else assert.ok(start.x >= versions.x + versions.width + 24);
    }
    await page.addStyleTag({content:".craft-versions{gap:0}"});
    assert.equal((await page.evaluate(inspectCraft,[probe]))[0].status, "inspect");
  } finally {await browser.close();}
});

test("custom arrows measure the inline-end inset and native arrows need visual review", async () => {
  const { inspectCraft } = await import("./craft.mjs");
  const browser = await chromium.launch({channel:process.env.SECOND_CUT_BROWSER || undefined});
  try {
    const page = await browser.newPage();
    await page.setContent('<div id="field" style="position:relative;width:120px;height:40px"><svg aria-hidden="true" style="position:absolute;inset-inline-end:2px" width="12" height="8"></svg></div><select id="native"><option>Ground</option></select>');
    const probe = {rule:"chevron-inset", field:"#field", chevron:"svg", minInsetPx:12};
    for (const dir of ["ltr", "rtl"]) {
      await page.locator("#field").evaluate((el,direction) => { el.dir = direction; },dir);
      for (const inset of [2,14]) {
        await page.locator("svg").evaluate((el,px) => {el.style.insetInlineEnd = px + "px";},inset);
        const [finding] = await page.evaluate(inspectCraft,[probe]);
        assert.equal(finding.measurements.inlineEndInsetPx,inset);
        assert.equal(finding.status,inset < 12 ? "inspect" : "within tolerance");
      }
    }
    assert.equal((await page.evaluate(inspectCraft,[{...probe,field:"#native"}]))[0].status,"skipped");
  } finally { await browser.close(); }
});

test("wrapping probes report the lost line and skip unequal comparisons", async () => {
  const { inspectCraft } = await import("./craft.mjs");
  const browser = await chromium.launch({channel:process.env.SECOND_CUT_BROWSER || undefined});
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>
      body {font:16px/1.4 monospace} article {width:18ch}
      #a section {padding-inline:3ch} strong {display:block}
      p {width:8ch}
    </style>
    <article id="a"><section><strong>East Pier Coffee</strong></section></article>
    <article id="b"><strong>East Pier Coffee</strong></article>
    <p>Limit <span id="weight">24 kg</span></p>`);
    const padding = {rule:"nested-padding",before:"#a",after:"#b",label:"strong"};
    const unit = {rule:"detached-unit",quantity:"#weight"};
    const measure = async () => page.evaluate(inspectCraft, [padding,unit]);
    const [frame, quantity] = await measure();
    assert.equal(frame.status,"inspect");
    assert.equal(frame.measurements.before.lines,2);
    assert.equal(frame.measurements.after.lines,1);
    assert.equal(quantity.status,"inspect");
    await page.addStyleTag({content:"#weight {white-space:nowrap} #a section {padding:0}"});
    assert.deepEqual((await measure()).map(r=>r.status),["within tolerance","within tolerance"]);
    await page.locator("#b strong").evaluate(el=>{el.textContent="Different merchant";});
    assert.equal((await measure())[0].status,"skipped");
    await page.locator("#weight").evaluate(el=>{el.textContent="Gate 24";});
    assert.equal((await measure())[1].status,"skipped");
  } finally {await browser.close();}
});
