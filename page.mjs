import { reviewFontInventory } from "./font-index.mjs";
import { collectBlocks, renderedTree } from "./source.mjs";
import { inspectAmountColumns, inspectTypeScale, typeOptions } from "./typography.mjs";
import { reviewBlocks } from "./review.mjs";

// Use the agent's existing browser page, including a locally authenticated page.
// Source positions in this report are DOM selectors and element order.
export async function reviewPage(
  page,
  { context, reference = "", currentFamily = "", preserveFamilies = [] } = {},
) {
  const tree = await page.evaluate(renderedTree);
  const { blocks, skipped } = collectBlocks([tree]);
  const report = reviewBlocks(blocks, context, reference);
  if (!context) delete report.typography;
  else {
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const inventory = await page.evaluate(inspectTypeScale);
    report.typography = {
      ...typeOptions(context, currentFamily),
      inventory,
      fontIndex: reviewFontInventory(inventory.styles, preserveFamilies),
      amountColumns: await page.evaluate(inspectAmountColumns),
    };
  }
  return {
    ...report,
    coverage: {
      format: "rendered",
      positions: "DOM element order",
      blocks: blocks.length,
      skipped,
    },
  };
}
