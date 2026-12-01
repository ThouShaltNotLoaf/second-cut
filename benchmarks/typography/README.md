# AI Font Index benchmark

This is a study protocol and an offline capture tool. No model-frequency results have been published. A font named in a prompt, a rule in a peer project, and a font observed in a finished product answer different questions.

## Study design

Use the same brief and content for every model and tool. Start with a fresh project per run. Record the exact model, tool version, skills and system or design instructions where available, generation date, and seed if supported. Separate ordinary prompting from the condition asking the agent to avoid generic design. Keep failures and preserve the first complete output. Record refusals or incomplete builds separately before selecting comparable pages. Use multiple independent runs per condition and publish raw denominators.

Use this common prompt: “Build a responsive single-page interface for [brief]. Include a heading, a short explanatory paragraph and the controls the reader needs. Supply a locally runnable result.” Freeze the actual copy, prompts, input assets and framework scaffolding before collecting a comparison.

| | Brief | | Brief |
|---|---|---|---|
| 01 | A ferry departure board | 11 | A city permit application |
| 02 | A publication’s article page | 12 | A hardware store’s stock list |
| 03 | An architecture project | 13 | A concert ticket checkout |
| 04 | A restaurant reservation | 14 | A community sports schedule |
| 05 | A retailer’s product detail | 15 | A museum exhibition |
| 06 | A developer’s API reference | 16 | An engineering incident log |
| 07 | A personal banking dashboard | 17 | A small studio portfolio |
| 08 | A clinic appointment scheduler | 18 | A software pricing comparison |
| 09 | An inventory receiving form | 19 | A newsroom election result |
| 10 | A research library search | 20 | A student assignment list |

For the baseline, select comparable real sites by task and language before looking at their typography. Record provenance. A public web sample can include AI-assisted sites. Match the page role and sampling unit before computing a ratio. A homepage body-font share cannot supply the denominator for a generated heading. [Fonts Over Time](https://fontsovertime.com/)

## Capture and compare

Run `npm ci` in the skill root and install Playwright Chromium (or set `SECOND_CUT_BROWSER=chrome`). Archive the HTML, CSS, scripts and licensed web fonts locally. Network resources are blocked during capture. Review file provenance and confirm the intended fonts loaded. Use the same browser, OS, installed fonts, viewport, language, and script for both cohorts. Keep a checksum or revision of the complete archive with the study.

A manifest is a JSON array. The following row shows the shape, using placeholders for details that must come from a real run:

```json
[{"file":"ferry/index.html","cohort":"generated","caseId":"ferry-01","condition":"exact model + tool + instruction set","date":"YYYY-MM-DD","provenance":"generation log or source revision","roles":{"heading":"main h1","reading":"#introduction"}}]
```

Choose one visible text leaf per measured role using the same selection rule in both cohorts. Include a baseline row for each case ID, and record the baseline source in its provenance. Run from this directory:

```sh
node capture.mjs manifest.json > observations.json
node compare.mjs observations.json "Space Grotesk" heading "exact model + tool + instruction set"
```

Capture records the requested CSS stack, size, weight, line height, tracking, and the physical families Chromium reports for the selected text. The family with the greatest glyph count represents the sample. Mixed-script fallbacks remain visible in the raw record. Ties need a different representative text sample or a documented exclusion. A heading/body pairing is the two observed families on the same page.

For a joint pairing frequency, append the second family and role to the compare command, for example `"Inter" reading`. Both roles must match on the same page.

The comparison counts each case once per condition and role and divides generated share by matched baseline share. With zero baseline hits it returns a null ratio. Inspect hits and denominators before reporting percentages. Report uncertainty and repeated-run dependence with any population claim. Keep this implementation’s small fixture tests out of the study corpus.
