# Craft patterns

Open [the handoff proof](../examples/craft.html) in a browser. Switch between Original and Revised, then select longer records on both. The project, people and records are illustrative. The geometry comes from the rendered page.

| Pattern | What changes and how to verify it | Exception |
| --- | --- | --- |
| Narrated interface | Hide “View the details of this project.” The heading and both labeled fields still identify every fact. | Keep a sentence that explains who can edit the project, how a change affects others, or why a value is missing. |
| Alignment drift | Follow the guide from Project to Owner. Moving the second section 8 px left aligns the two labels. | A nested project can intentionally have an indented owner. Select peers sharing an intended edge. |
| Proximity inversion | The original project value sits 20 px below its own label and 6 px above the next one. Compare the revised 4 px and 18 px gaps. | Horizontal and overlapping groups need a different reading-order test. |
| Nonconcentric radius | The outer radius is 24 px and the sheet sits 12 px inside it. Compare a 24 px inner radius with a 12 px one. | A pill button, independent surface, elliptical corner or asymmetric inset has a different geometry. |
| Longer records | Select the longer project name. The original clips its distinguishing words. The revision wraps the full name in the same space. | Truncation can work in a dense overview when readers can reliably reveal the full value. |

## Run the geometry measurements

From the skill folder run `npm ci`, install Playwright Chromium, then run `node craft-cli.mjs`. Use `--channel chrome` for an installed Chrome. The default command opens an isolated page, measures both versions with the same three probes and closes it. For a local preview, supply its URL or HTML path and your own JSON file of selectors:

```sh
node craft-cli.mjs path/to/page.html path/to/selectors.json --channel chrome
```

Copy the shape of [the example selectors](../examples/craft.json). Choose semantic peers for each relationship. The custom run reads the page in its initial state. Inside an existing Playwright workflow, pass the array as `reviewPage(page, {craft: probes})` and read `report.craft`. Each result carries its selectors, pixel measurements or a reason it could not run. Differences within one CSS pixel are tolerated. An offset alone cannot establish the designer’s intent.

To inspect an adjacent row of controls, pass a probe such as `{"rule":"control-spacing","controls":".craft-controls label","minGapPx":8}`. Use the intended spacing for your component. It measures the shortest distance between consecutive full hit areas, including after they wrap. Check pointer and keyboard states visually for competing highlights.

For a field with a custom arrow, use `{"rule":"chevron-inset","field":"#shipping-field","chevron":"svg","minInsetPx":12}`. Select the painted control boundary and its one arrow. The number is the distance from the arrow box to the outer edge on the inline-end side. Set the threshold from your control design. Inspect native arrows and long-label collisions visually.

## Editorial tests

**Narrated interface and repeated confirmation.** Review one component at a time. Make a ledger of the facts, actions, consequences and states in each sentence, icon and badge. For a proposed deletion, quote the exact surviving element that carries each fact. Preserve the only accessible announcement of success, warning, time window, exception or qualified claim. A payment-success page can lose a repeated sentence while keeping its live status. Mention an emailed receipt only when the system actually sends one.

**Interchangeable copy.** Read the heading and supporting sentence without the company name. Try them on two unrelated products. If they still fit, ask what object the user acts on, what they do to it, and what happens. Rewrite from verified product capabilities. If none were supplied, return a question for the author. Check the rest of the page for repeated contrasts, three-beat slogans and parallel openings before recommending a change to a single sentence.

**Icon deletion.** Compare the same screenshot with one decorative icon hidden while preserving its space. Then remove the space too. Identify any action, state, warning or navigation cue lost. Preserve the accessible name and any cue essential for scanning. Restore the original state after the comparison.

## Contributing a pattern

Identify the reader task and the relationship under review. Classify it as convergence, craft or resilience. Supply the smallest original and revised examples with identical facts and a counterexample to preserve. Answer four questions: What did you notice? Why does it matter to this reader? What would you change? How can someone verify the result? Record the viewport, selectors, state and measurements where applicable. Mark editorial judgment as such and give executable rules a regression test. Popularity and model authorship require separate evidence.

## Pattern names in the field guide

Use the name of the observed relationship as the heading and the reader’s task in the explanation. A field-guide name may describe a result found by a browser probe or an editorial judgment.

| Pattern | What to look for |
| --- | --- |
| Proximity inversion | A value is closer to the next label than to its own. |
| Repeated metric | A caption restates a labeled value without adding context. |
| Staged opener | An introductory phrase delays the first useful fact. |
| Font convergence | A familiar type treatment recurs across unrelated jobs. |
| Action hierarchy | Primary actions and credits compete for attention. |
| Wrap-induced drift | One longer title moves an action away from its peers. |
| Decimal alignment | The decimal points in comparable amounts land at different positions. |
| [Chevron inset](https://voigt.work/second-cut/#chevron-inset) | A trailing arrow crowds the field edge or the selected label. |
| [Selection stroke](https://voigt.work/second-cut/#selection-stroke) | A selected choice becomes hard to recognize once focus moves elsewhere. |
