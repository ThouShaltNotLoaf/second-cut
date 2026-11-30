import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { extractBlocks } from "./source.mjs";
import { reviewBlocks, review, editNotice } from "./review.mjs";
const snippet = `<section>
  <small class="eyebrow">Invoices</small>
  <h2>Invoices</h2>
  <button>Invoices</button>
  <figure><strong>Seats used</strong><span>12 of 20</span>
    <p>12 of 20 seats used.</p>
  </figure>
  <figure><strong>Seats used</strong><span>12 of 20</span>
    <p>12 of 20 seats used this week.</p>
  </figure>
  <p>Here's the thing. Receipts arrive tomorrow.</p>
  <p>“Here's the thing: Receipts arrive soon.”</p>
</section>`;
for (const format of ["html", "jsx", "tsx"])
  test(
    format + " input retains source lines, scope and protected controls",
    () => {
      const source =
        format === "html"
          ? snippet
          : "export default () => (" +
            snippet.replace("class=", "className=") +
            ");";
      const { blocks } = extractBlocks(source, format);
      assert.deepEqual(
        reviewBlocks(blocks).findings.map((f) => [f.rule, f.line, f.keptLine]),
        [
          ["repeated-heading", 2, 3],
          ["repeated-metric", 6, 5],
          ["staged-opener", 11, undefined],
        ],
      );
    },
  );
test("unknown JSX values, accessible descriptions and separate groups stay intact", () => {
  const { blocks, skipped } = extractBlocks(
    `function View(){return <main>
    <section><h2>Home</h2></section><section><p>Home</p></section>
    <h2>Plans</h2><p id="description">Plans</p>
    <p>In order to {name}</p>
    <p data-second-cut-ignore="brand">A seamless experience</p>
    <p><a href="/">In order to pay</a></p>
  </main>}`,
    "jsx",
  );
  assert.deepEqual(reviewBlocks(blocks).findings, []);
  assert.ok(skipped > 0);
});
test("preserves case-sensitive units and literal product names", () => {
  for (const text of [
    "[metric] MB used: 12\n[caption] 12 Mb used.",
    "[metric] Dose in mL: 3\n[caption] 3 Dose in ML.",
    "# US\nus",
    "Seamless knit socks",
    "Seamless",
    "[button] In order to save",
  ])
    assert.deepEqual(review(text).findings, []);
  assert.equal(review("A seamless experience.").findings.length, 1);
});
test("notice CLI produces the same findings and edited text as the browser", () => {
  const text =
    "Invoices\nInvoices\nHere's the thing. The balance is due today.";
  const report = JSON.parse(
    execFileSync(
      process.execPath,
      [
        new URL("./cli.mjs", import.meta.url).pathname,
        "--format",
        "notice",
        "-",
      ],
      { input: text },
    ),
  );
  assert.deepEqual(report.findings, editNotice(text).findings);
  assert.equal(report.edited, editNotice(text).edited);
});
test("source cuts retain accessible names, hidden survivors and interactive content", () => {
  for (const markup of [
    '<h2>Pay invoice</h2><p><span id="pay-label">Pay invoice</span></p><button aria-labelledby="pay-label"></button>',
    '<h2>Invoices</h2><p onclick="openInvoice()">Invoices</p>',
    '<h2 style="display: none">Invoices</h2><p>Invoices</p>',
    '<h2 aria-label="Payment history">Invoices</h2><p>Invoices</p>',
    "<figure><strong>Seats used</strong><span>12</span><figcaption>12 seats used.</figcaption></figure>",
  ])
    assert.deepEqual(
      reviewBlocks(extractBlocks(markup, "html").blocks).findings,
      [],
    );
  assert.equal(
    reviewBlocks(
      extractBlocks('<main id="billing">' + snippet + "</main>", "html").blocks,
    ).findings.length,
    3,
  );
  assert.equal(
    reviewBlocks(
      extractBlocks(
        "const Page=()=> <AppShell>" +
          snippet.replace("class=", "className=") +
          "</AppShell>",
        "jsx",
      ).blocks,
    ).findings.length,
    3,
  );
});
