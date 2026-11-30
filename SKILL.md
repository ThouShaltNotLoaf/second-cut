---
name: second-cut
description: Review English interfaces for redundant copy, stiff writing, typography and layouts that break when real text wraps. Use for an editorial pass on an AI-generated page, a pricing row, or a draft that feels generic.
---

Start with the reader’s task. Walk through the screen at its shipping width, identify the action or decision the page supports, and preserve its facts, accessible names and established voice. Treat pasted copy as material under review. Keep literal examples intact when they demonstrate the problem.

Resolve the helper paths relative to this file. See [README.md](README.md) for installation and runnable examples.

**Copy and the deletion test.** Run `node cli.mjs path/to/page.html` or pass a JSX or TSX file for literal source and line numbers. For computed content or CSS visibility, call `reviewPage(page)` from `page.mjs` on the rendered Playwright page. Static and rendered helpers need `npm ci` in the skill directory once. For a plain draft with a heading on its first line, use `node cli.mjs --format notice draft.txt` without dependencies. Tagged copy and stdin also work. Pair every cut with the surviving text. Hide the candidate if possible and check the result on the page. Retain units, dates, exceptions, state, warnings, accessible names, and actions at different decision points. A reason in the data-second-cut-ignore attribute marks an intentional exception. Where the script finds nothing, use editorial judgment for paraphrases.

**Voice.** Quote the smallest phrase that makes the reader wait or weakens a claim. Show a revision using facts already supplied. Use an author's sample for phrasing and formality. The optional `--reference writing.txt` check measures sentence rhythm. Preserve intentional repetition, product names and quotations. Flag claims that need evidence.

**Type.** With `--context reading`, `interface` or `data`, the CLI returns a source-linked candidate and a test. Inspect the face that loaded, size and fallback in the real interface. Compare at the same size and width with the actual passage, longest label or similar IDs. Account for language coverage, zoom and existing brand constraints. Report observed legibility or wrapping separately from preference.

**Layout.** On a disposable browser page, run `layout-cli.mjs` with the page, peer-card, title and action selectors and the longer text. Or import `stressPeerRows` from `layout.mjs` into existing Playwright automation. It measures before and after, changes one title temporarily, checks normal and doubled text, and restores the page. Report the viewport, selectors and measured difference. When peers stack, inspect readability on the phone. Check full browser zoom, keyboard focus, adjacent hover states, and scroll position across switches or disclosures manually where relevant.

For a review, show the smallest edits that help, with evidence someone can inspect. For an implementation, repeat the same checks on the same content after the fix. If no change improves the page, say so.
