#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { stdin } from "node:process";
import { extname } from "node:path";
import { editNotice, review, reviewBlocks } from "./review.mjs";

import { typeOptions } from "./typography.mjs";

const usage =
  "Usage: node cli.mjs [--format tagged|notice|html|jsx|tsx] [--context reading|interface|heading|data] [--current-font FAMILY] [--reference writing.txt] [file|-]\nReads UTF-8 text from a file or stdin and writes a JSON review.";
async function main(args) {
  if (args.includes("--help")) {
    console.log(usage);
    return;
  }
  let context;
  let currentFamily;
  let format;
  let file;
  let referenceFile;
  while (args.length) {
    const arg = args.shift();
    if (arg === "--format") {
      format = args.shift();
      if (!["tagged", "notice", "html", "jsx", "tsx"].includes(format))
        throw new Error(usage);
    } else if (arg === "--context") {
      context = args.shift();
      if (!context) throw new Error(usage);
    } else if (arg === "--current-font") {
      currentFamily = args.shift();
      if (!currentFamily || currentFamily.startsWith("--"))
        throw new Error(usage);
    } else if (arg === "--reference") {
      referenceFile = args.shift();
      if (!referenceFile) throw new Error(usage);
    } else if (file !== undefined || (arg.startsWith("-") && arg !== "-"))
      throw new Error(usage);
    else file = arg;
  }
  if (currentFamily && !context)
    throw new Error("Choose --context when comparing a current font.");
  let text;
  if (file && file !== "-") text = await readFile(file, "utf8");
  else {
    if (stdin.isTTY) throw new Error(usage);
    stdin.setEncoding("utf8");
    const chunks = [];
    for await (const chunk of stdin) chunks.push(chunk);
    text = chunks.join("");
  }
  const reference = referenceFile ? await readFile(referenceFile, "utf8") : "";
  const extension = extname(file ?? "")
    .slice(1)
    .toLowerCase();
  format ??= ["html", "htm", "jsx", "tsx"].includes(extension)
    ? extension === "htm"
      ? "html"
      : extension
    : "tagged";
  let result;
  if (["html", "jsx", "tsx"].includes(format)) {
    const { extractBlocks } = await import("./source.mjs").catch((error) => {
      if (error.code === "ERR_MODULE_NOT_FOUND")
        throw new Error(
          "For HTML or JSX input, run npm ci in the Second Cut folder.",
        );
      throw error;
    });
    const { blocks, skipped } = extractBlocks(text, format);
    result = {
      ...reviewBlocks(blocks, context, reference),
      coverage: { format, blocks: blocks.length, skipped },
    };
  } else if (format === "notice") {
    const notice = editNotice(text, context, reference);
    result = { ...notice.report, edited: notice.edited };
  } else result = review(text, context, reference);
  if (!context) delete result.typography;
  else result.typography = typeOptions(context, currentFamily);
  console.log(JSON.stringify(result, null, 2));
}
main(process.argv.slice(2)).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
