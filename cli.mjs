#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { stdin } from "node:process";
import { review } from "./review.mjs";

const usage =
  "Usage: node cli.mjs [--context reading|interface|data] [--reference writing.txt] [file|-]\nReads UTF-8 text from a file or stdin and writes a JSON review.";
async function main(args) {
  if (args.includes("--help")) {
    console.log(usage);
    return;
  }
  let context = "interface";
  let file;
  let referenceFile;
  while (args.length) {
    const arg = args.shift();
    if (arg === "--context") {
      context = args.shift();
      if (!context) throw new Error(usage);
    } else if (arg === "--reference") {
      referenceFile = args.shift();
      if (!referenceFile) throw new Error(usage);
    } else if (file !== undefined || (arg.startsWith("-") && arg !== "-"))
      throw new Error(usage);
    else file = arg;
  }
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
  console.log(JSON.stringify(review(text, context, reference), null, 2));
}
main(process.argv.slice(2)).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
