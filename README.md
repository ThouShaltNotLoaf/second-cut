# Second Cut

An AI unslop skill for coding agents. Use it when you keep asking for another design pass and the same things still feel off.

| What you notice | What Second Cut asks the agent to do |
| --- | --- |
| A caption repeats the number above it. | Hide the caption. Point to the label and value that carry the same information. Keep any date, unit or exception that would disappear. |
| A receipt sounds like a sales pitch. | Cut “Here’s the thing” and keep the payout deadline. Use a sample of your writing when you have one. |
| Two transaction IDs are hard to tell apart. | Compare the actual IDs in the existing face and a candidate at the same size. Explain the choice and link to its source. |
| One card title wraps and its button drops. | Try the longest title on desktop and phone. Measure the row and check the actions again after the fix. |

## Use it on a page

From your project folder:

```sh
git clone https://github.com/ThouShaltNotLoaf/second-cut.git
```

Then give your coding agent a page and a brief:

> Read second-cut/SKILL.md and review my pricing page. Show me which edits you’d make and why.

The [skill instructions](SKILL.md) work on their own. An agent with browser access can inspect the rendered layout. An agent with Node.js 20 or later can also run the local copy checks. Those checks have no package dependencies and need no API key.

## Try the copy checks

Run these commands inside the `second-cut` folder.

```sh
node cli.mjs --context interface example.txt
node --test test.mjs
```

Pass a text file or pipe UTF-8 text to stdin. The CLI writes JSON to stdout and sends errors to stderr. Findings are successful reviews, including an empty list. Pass --reference writing.txt to compare typical sentence length with an author sample. The comparison uses approximate sentence boundaries and reports the median word count. Use --help for syntax. Context accepts reading, interface or data.

## Use from an agent

Point an agent at SKILL.md, or place this folder in its supported skills directory. Agents with shell access can run the CLI directly. JavaScript tools can import review(text, context, reference) from review.mjs. The skill adds a judgment pass for paraphrases, the author's own voice, and testing a font on an actual screen.

## What the report means

Each finding contains a rule ID, the exact quote and a one-based line number. A deletion finding also identifies the surviving heading or labeled value and its line. Voice rules give a replacement when a narrow substitution is available. Each type brief includes a candidate, its source and a test.

Use one block per line. Use Markdown headings and mark eyebrows explicitly with [eyebrow]. Plain lines are body copy. [label], [button], [status] and [hint] mark functional text. The deletion check compares adjacent blocks in reading order, ignoring blank lines. For data, mark a labeled value with [metric] and its next line with [caption]. For example, “Seats used: 12 of 20” and “12 of 20 seats used.” carry the same quantity and scope. The check preserves captions that add a period of comparison or change a unit. For headings it detects exact repeats and a small set of heading restatements. It does not parse HTML, infer authorship, inspect rendered CSS or certify factual equivalence. Keep independent scope and conditions in the human review.

## Evidence

Typeface choices are editorial candidates. The reading study found that the fastest face varied by reader. Test candidates against the existing face with the same real copy and size. [Reading study](https://research.adobe.com/publication/towards-individuated-reading-experiences-different-fonts-increase-reading-speed-for-different-individuals/) · [USWDS typesetting guidance](https://designsystem.digital.gov/components/typography/)

Each candidate links to its foundry or design system in the JSON report. For form-label repetition, preserve the label association when changing visible wording. [GOV.UK label and heading guidance](https://design-system.service.gov.uk/get-started/labels-legends-headings/)

## Review a layout in the browser

For a row of cards whose actions are meant to align, an agent can use its existing browser session to measure the rendered boxes. Give the function a selector for the cards and an optional selector for the corresponding action inside each card. With Playwright:

```js
import { measurePeerRows } from "./layout.mjs";
const rows = await page.evaluate(measurePeerRows, {
  cards: ".plan-card",
  action: "button",
});
```

Compare the measurements with a two-line title, longer body copy, and a narrow viewport. The helper returns geometry in CSS pixels for each row containing at least two visible peers. Deliberately staggered cards can be different heights. Interpret the geometry against the actual design.

## Design references

The portfolio demo was reviewed using [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) for type references, [Humanizer](https://github.com/blader/humanizer) for the writing pass, [Taste Skill](https://github.com/Leonxlnx/taste-skill) for copy linting, [Hallmark](https://github.com/Nutlope/hallmark) and [Impeccable](https://github.com/pbakaus/impeccable) for interface audits, and Damir Sokolovsky’s [Unslop](https://github.com/heydamir/unslop) for browser snapshots. Second Cut ships its own review code and instructions.
