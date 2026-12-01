import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { editNotice, review } from "./review.mjs";

test("cuts stock lead-ins while retaining the instruction, timing and scope", () => {
  const original =
    "Deposit date\n  Here's the thing: Transfers over $250 take 48 hours.\nReady to get started? Choose the account.";
  const { edited, findings } = editNotice(original);
  assert.equal(
    edited,
    "Deposit date\n  Transfers over $250 take 48 hours.\nChoose the account.",
  );
  assert.deepEqual(
    findings.map((f) => f.replacement),
    ["", ""],
  );
  for (const line of [
    "# Ready to get started? Open your receipt",
    "[button] Ready to get started? Open your receipt",
    "Ready to get started? Only the account owner can continue.",
    "“Here’s the thing: Deposits take a week.”",
    "Whether you pay by card or bank transfer, keep the receipt.",
  ])
    assert.deepEqual(review(line).findings, []);
  assert.equal(
    editNotice("Invoices\nA seamless experience.").edited,
    "Invoices\nA seamless experience.",
  );
});

test("every cut in the invoice example points back to a surviving heading", () => {
  const example = readFileSync(
    new URL("./example.txt", import.meta.url),
    "utf8",
  );
  const { findings } = review(example);
  assert.deepEqual(
    findings.map(({ line, keptLine }) => [line, keptLine]),
    [
      [1, 2],
      [3, 2],
    ],
  );
});

test("preserves information, non-adjacent repetition, and functional roles", () => {
  for (const copy of [
    "[eyebrow] Paid invoices\n# Invoices",
    "# Invoices\nHere are your unpaid invoices.",
    "# Invoices\n[label] Invoices",
    "# Invoices\n[button] Invoices",
    "# Invoices\n[hint] Invoices",
    "# Invoices\n[status] Invoices",
    "# Invoices\nOnly for March.\nInvoices",
    "# Due Friday\nDue Friday?",
    "# Price + tax\nPrice − tax",
  ])
    assert.deepEqual(review(copy).findings, []);
});

test("returns exact voice evidence and no invented rewrite for unsupported claims", () => {
  const { findings, typography } = review(
    "In order to apply, sign in.\r\nIt's revolutionary.",
    "reading",
  );
  assert.equal(findings[0].quote, "In order to");
  assert.equal(findings[0].replacement, "To");
  assert.equal(findings[1].line, 2);
  assert.equal(findings[1].replacement, undefined);
  assert.equal(typography.family, "Newsreader");
});

test("rejects missing copy and unknown contexts", () => {
  assert.throws(() => review("   "));
  assert.throws(() => review("Hello", "constructor"));
});

test("keeps distinct identifiers and scope, and skips direct quotes", () => {
  for (const text of [
    "# INV-10oA\nINV-10OA",
    "# Invoices\nHere are your invoices.",
    "The editor wrote “it is important to note that we paid.”",
  ])
    assert.deepEqual(review(text).findings, []);
});

test("compares observed sentence rhythm with a supplied author sample", () => {
  const { comparison } = review(
    "Two words. Four words live here.",
    "reading",
    "Just one sentence.",
  );
  assert.deepEqual(comparison, {
    draft: { sentences: 2, medianWords: 3 },
    reference: { sentences: 1, medianWords: 3 },
  });
});

test("pairs a redundant caption with its labeled value while retaining units and scope", () => {
  const metric = "[metric] Seats used: 12 of 20\n[caption] ";
  const [finding] = review(metric + "12 of 20 seats used.").findings;
  assert.equal(finding.rule, "repeated-metric");
  assert.equal(finding.keptQuote, "Seats used: 12 of 20");
  for (const caption of [
    "12 of 20 seats used this week.",
    "12 of 21 seats used.",
    "12 of 20 seats available.",
  ]) {
    assert.equal(review(metric + caption).findings.length, 0);
  }
});

test("the plain-text example removes a repeat and edits only unquoted matches", () => {
  const text =
    "Invoices\nInvoices\n  “In order to” stays. In order to pay, sign in.\nOver $5,000 requires approval.";
  assert.equal(
    editNotice(text).edited,
    "Invoices\n  “In order to” stays. To pay, sign in.\nOver $5,000 requires approval.",
  );
  assert.equal(
    editNotice("Notice\n[button] Notice").edited,
    "Notice\n[button] Notice",
  );
});

test("type shortlists are task-specific, sourced, and can omit the current family", async () => {
  const { typeBriefs, typeOptions } = await import("./typography.mjs");
  const all = Object.values(typeBriefs).flatMap((b) => b.candidates);
  assert.equal(new Set(all.map((f) => f.family)).size, 12);
  assert.ok(all.every((f) => f.reason && f.source.startsWith("https://")));
  assert.deepEqual(
    typeOptions("heading", '"Bitter", serif').candidates.map((f) => f.family),
    ["Archivo", "Barlow Condensed"],
  );
  assert.throws(() => typeOptions("constructor"));
});

test("font index normalizes CSS aliases, distinguishes roles, and preserves chosen families", async () => {
  const { lookupFamily, reviewFontInventory } = await import("./font-index.mjs");
  assert.equal(lookupFamily('"__Space_Grotesk_a1b2c3", sans-serif').family, "Space Grotesk");
  assert.equal(lookupFamily("Interstate"), undefined);
  const styles = [{family:"Space Grotesk",role:"h1",sample:"Ferry"},
    {family:"JetBrains Mono",role:"small",sample:"East Pier"},
    {family:"Newsreader",role:"h2",sample:"Second Cut"}];
  const result = reviewFontInventory(styles, ["Newsreader"]);
  assert.equal(result.matches[2].assessment, "preserve");
  assert.deepEqual(result.matches[2].alternatives, []);
  assert.equal(result.pairs.length, 1);
  assert.equal(reviewFontInventory(styles.slice(1)).pairs.length, 0);
  assert.deepEqual(lookupFamily("General Sans").evidence, []);
});

test("a treatment needs its styling evidence and nearby metadata", async () => {
  const { reviewFontInventory } = await import("./font-index.mjs");
  const heading = {family:"Space Grotesk",role:"h1",scope:"product"};
  const label = {family:"JetBrains Mono",role:"small",transform:"uppercase",tracking:"1px",size:12,scope:"footer"};
  const separate = reviewFontInventory([heading,label]);
  assert.equal(separate.pairs.length,0);
  assert.equal(separate.treatmentCandidates.length,0);
  const same = reviewFontInventory([heading,{...label,scope:"product"}], ["Space Grotesk"]);
  assert.equal(same.treatmentCandidates[0].assessment,"preserve selected family");
  const title = {family:"Newsreader",role:"h1",style:"italic",tracking:"-1.5px",size:48,scope:"article"};
  assert.equal(reviewFontInventory([title]).treatmentCandidates[0].id,"editorial-emphasis");
  assert.equal(reviewFontInventory([{...title,style:"normal"}]).treatmentCandidates.length,0);
});

test("generic feature eyebrow has a surviving heading while project state and audience survive", () => {
  const findings = text => review(text).findings.filter(f => f.rule === "redundant-eyebrow");
  const [match] = findings("[eyebrow] FEATURES\n# What you can do");
  assert.equal(match.keptQuote, "What you can do");
  assert.equal(findings("[eyebrow] FAQ\n# Frequently asked questions").length, 1);
  assert.equal(findings("[eyebrow] Pricing\n# Plans and pricing").length, 1);
  assert.equal(findings("[eyebrow] FAQ for editors\n# Frequently asked questions").length, 0);
  for (const label of ["Archived", "Team plan", "For editors", "Features in beta"])
    assert.equal(findings("[eyebrow] " + label + "\n# What you can do").length, 0);
  assert.equal(findings("[eyebrow] Features\n# Offline maps").length, 0);
});
