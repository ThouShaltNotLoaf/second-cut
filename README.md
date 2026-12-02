# Second Cut

**The details your AI didn’t notice.** Second Cut helps coding agents design and review the relationships between a label and its value, a button and its peers, or a sentence and the facts it adds.

“Family” fit the sample card. “Family with extra storage” pushed its button down **25 pixels** in Chrome. Giving the cards a shared title row brought the difference back to **0 pixels**. Second Cut runs the same test on both versions and puts the original text back.

![The same three pricing cards before and after the fix. The longer family plan title pushes its button below its neighbors in the first row. All three buttons align in the second.](examples/wrap-check.png)

Switch the delay on the camera timer to see how an active key can appear shorter even when both buttons measure the same height. The guide also shows how a shadow escapes a sticky column and how an underline changes the balance of a button label. [Explore the design patterns](https://voigt.work/second-cut/#tells).

## Get better first drafts

Give your agent this one-time setup request in a project where you want these defaults:

> Append the contents of Second Cut’s FIRST-PASS.md to the project instructions you load at startup. Keep my existing instructions and add the block only once.

Attach [FIRST-PASS.md](FIRST-PASS.md) or paste its contents. Codex uses the project’s `AGENTS.md`. Claude Code uses `CLAUDE.md` and can also load a shared `AGENTS.md` depending on its project-instructions setting. When both already load one file, add the block there once. If an active `AGENTS.override.md` takes precedence, use the effective file. To apply the defaults across projects, put the block in your active Codex user instruction file (normally `~/.codex/AGENTS.md`) or Claude Code’s `~/.claude/CLAUDE.md`. Start a fresh session. Remove the block to undo it. [Codex instructions](https://developers.openai.com/codex/guides/agents-md/) · [Claude Code memory](https://code.claude.com/docs/en/memory)

The block is plain Markdown. Its ongoing cost is the instruction text in context. It installs no hooks and starts no extra model calls. Output quality and credit savings depend on the model and task.

## A craft check you can reproduce

[Try the interactive handoff](https://voigt.work/second-cut/patterns/) or open [the standalone HTML](examples/craft.html). The project name originally sits 20 px below its label and 6 px above the next label. The revision changes those gaps to 4 px and 18 px. Try longer records on both versions. Run `node craft-cli.mjs` after installing the browser dependencies to reproduce the three geometry measurements. The [pattern guide](patterns/README.md) includes counterexamples and the contribution standard.

The rendered typography report includes region, style, stretch, tracking, line height, capitalization, numeric features and variation axes. The [treatment registry](data/type-treatments.json) combines families with observable properties for editorial comparison. The thresholds describe a treatment and have no empirical authorship score.

For dashboard and table reviews, install the [Data presentation companion](skills/data-presentation/SKILL.md) with `npx skills add https://github.com/ThouShaltNotLoaf/second-cut/tree/main/skills/data-presentation`.

## Use it with your agent

From your project folder, install the skill and select your coding agent.

```sh
npx skills add ThouShaltNotLoaf/second-cut --skill second-cut
```

> Use Second Cut on my pricing page. Show me what you’d cut, what would remain, and what happens when the longest plan name wraps.

An agent that reads Markdown can also follow [SKILL.md](SKILL.md) from a clone or an extracted download. The instructions work on their own. For the optional command-line and browser tools, use Node 20.19+ and run the commands below from the folder containing this README.

## AI Font Index

[Search the public index](https://voigt.work/second-cut/font-index/) or use the [registry](data/font-index.json) directly. It covers 44 families and 15 suggested design directions. The `directions` records give heading, body and optional mono examples. Compare them with the existing family on real content. The `fontSources` entries point to distributor files or the foundry for selected alternatives. Anthropic explicitly described a tendency to pick Space Grotesk after prompting for variety. The same article gives Playfair Display and Newsreader as examples in a prompt. Those are distinct kinds of evidence. Each record separates sourced observations from editorial alternatives. [Anthropic’s experiment](https://claude.com/resources/articles/improving-frontend-design-through-skills) · [UI Anti-Slop’s published rules](https://github.com/zackyalgiffari/ui-anti-slop#readme)

`node cli.mjs --context heading --current-font "Space Grotesk" example.txt` includes the matching index entry. For a browser review, use `reviewPage(page, {context:"heading", preserveFamilies:["Newsreader"]})`. The report groups CSS families by observed role and surfaces possible pairings for inspection. Explicit user and brand choices take precedence. Source names can be build aliases, and CSS fallbacks can render different glyphs. The [benchmark](benchmarks/typography/README.md) measures actual rendered faces on archived pages and compares a matched generated cohort and baseline by role.

To contribute a family or pairing, include the source, the role on the page and an example worth preserving. An editorial suggestion can join the registry without asserting a measured frequency. Include the font publisher’s license when proposing it for distribution.

## Action hierarchy

The [dead-end empty state example](https://voigt.work/second-cut/#dead-end-empty-state) lets you create the first project in an empty list. The skill also covers lists that fill automatically, read-only roles and filtered results.

The [Action hierarchy companion](skills/action-hierarchy/SKILL.md) reviews clusters of links, commands and metadata. Give it a header or toolbar and ask, “Which control would someone use to get the file? What tells them that?” It follows each label to its purpose and checks whether the grouping holds when text wraps. Two [illustrated control checks](https://voigt.work/second-cut/#chevron-inset) cover dropdown arrow clearance and selection that survives blur. The ZIP includes the review instructions and a browser measurement for custom arrow insets. To install just this skill:

```sh
npx skills add https://github.com/ThouShaltNotLoaf/second-cut/tree/main/skills/action-hierarchy
```

## What gets reviewed

| On the page | What you get back |
| --- | --- |
| A caption says “12 of 20 seats used” under the same labeled value. | A copy finding quotes both lines. A caption adding “last week” stays. |
| A receipt opens with “Here’s the thing.” | The phrase checker can trim a stock opener. Your agent uses a writing sample to judge tone and phrasing. |
| Two receipt IDs differ by O and 0. | A source-linked shortlist gives three candidates and a reading test. Your agent compares it with the current face using the real IDs at their shipping size. |
| One plan name takes two lines. | A browser test reports the change in button alignment and checks for clipping at two widths and text sizes. |

## Review a real file

```sh
npm ci
node cli.mjs examples/plans.html --context data
node cli.mjs path/to/Billing.tsx
```

The first example reports the redundant seat caption and the payout opener. Each proposed deletion identifies what survives. Static HTML, JSX and TSX reports use one-based source lines. The parsers read literal content. For computed copy, CSS visibility or values supplied by components, inspect the rendered page.

With an existing Playwright page, run:

```js
import { reviewPage } from "./page.mjs";
const report = await reviewPage(page, {context: "data"});
```

Rendered findings carry selectors and DOM element order. Static analysis cannot confirm computed styles or the final accessibility tree. Check the surviving content on screen before applying a cut. To preserve an intentional passage in source or rendered checks, add a reason in `data-second-cut-ignore="quoted customer wording"` on its container.

## Reproduce the wrap check

```sh
npm ci
npx playwright install chromium
node layout-cli.mjs examples/plans.html --cards '.before .plan' --title h3 --action button --text 'Family with extra storage'
```

Repeat with `--cards '.fixed .plan'`. The command opens a disposable browser page, records the button positions, temporarily lengthens the second card’s title and measures the row again. It tests widths of 1280 and 390 CSS pixels with normal and doubled text. It distinguishes newly broken alignment, existing staggering, missing actions and a layout that stacks on a phone. Use `--index 0` for the first card or `--channel chrome` for installed Chrome.

Pass your local preview URL in place of the file to check your own cards. From an existing Playwright page you can import `stressPeerRows(page, {cards, title, action, text, index, widths, scales})` from [layout.mjs](layout.mjs). Run it on a disposable page with an explicit viewport. The helper restores the viewport, text nodes and text scale after each run. The scaling probe doubles computed font sizes inside the cards. Check full browser zoom separately.

## Text and typography

The text-only commands run without installing dependencies:

```sh
node cli.mjs example.txt
node cli.mjs --format notice notice.txt
node cli.mjs --context reading --reference writing.txt draft.txt
```

The default text format accepts Markdown headings, plain body lines and explicit block roles such as `[eyebrow]`, `[metric]` and `[caption]`. Use `--format notice` when the first nonblank line is a heading. Use `-` for stdin. An empty list means no built-in pattern matched. The reference comparison reports sentence counts and median lengths. The agent makes editorial judgments about voice.

Run `node cli.mjs --context heading --current-font "Playfair Display" draft.txt` to compare other headline faces. The current family is excluded from the candidates. Each one links to its designer, foundry, or design system. The alternatives below are editorial choices to test on a real page.

| When the current treatment feels familiar | Faces to try | What to compare |
| --- | --- | --- |
| A high-contrast serif headline overwhelms a short title | Archivo, Barlow Condensed, Bitter | Try a sturdy sans, a narrower heading and a slab serif on the longest title. |
| Generic app labels in Inter or Roboto | Public Sans, Atkinson Hyperlegible Next, Source Sans 3 | Use the longest button label and an account name with similar letters. |
| A display face also sets every paragraph | Newsreader, Literata, Source Serif 4 | Read two paragraphs at phone width. Compare apparent size and line length. |
| Every value is set in the default code font | IBM Plex Mono, Intel One Mono, Source Code Pro | Compare O/0 and I/l/1 in the actual ID format. Try the existing face with tabular figures for prices. |

A reading study found that different readers reached their best speeds in different faces. Use that evidence to guide a comparison on the reader’s task. The foundry references describe each candidate’s design intent. [Reading study](https://research.adobe.com/publication/towards-individuated-reading-experiences-different-fonts-increase-reading-speed-for-different-individuals/)

With a browser page, `reviewPage(page, {context:"interface", currentFamily:"Inter"})` also returns a type inventory. Inspect its same-role examples before introducing more type. Three equivalent labels at 14, 15 and 16 px may work at one size; a section heading that signals a real change of subject can keep its distinction. Inspect the role groups for extra families and weights. Try an existing design-system token and recheck the same screen at phone width and increased text size. [USWDS font-size tokens](https://designsystem.digital.gov/design-tokens/typesetting/font-size/)

## Patterns worth measuring

In the [example](examples/plans.html), the two receipt columns contain identical amounts. Run `reviewPage(page, {context:"data"})` on it and inspect `typography.amountColumns`. The report gives the one-based table and column numbers, visible row count and decimal spread in CSS pixels. It checks simple text cells in a common currency with two decimal places across at least three rows. Phone numbers, IDs, mixed currencies, complex markup and stacked mobile cells fall outside this check. A spread above two pixels is a prompt to inspect the column. [USWDS table guidance](https://designsystem.digital.gov/components/table/#guidance)

[Hallmark’s linter](https://github.com/Nutlope/hallmark/blob/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/skills/hallmark/scripts/sloplint.mjs) looks for familiar display-serif pairings and missing tabular figures in large numeric styles. Second Cut shows the familiar face beside alternatives and checks how actual receipt amounts align. [Impeccable’s text rules](https://github.com/pbakaus/impeccable/blob/e133001fee028d577d3640aecc107f4d6805cf34/crates/foundation/src/rules/text.rs) distinguish repeated kicker patterns from meaningful navigation and form labels.

To suggest a pattern, include the smallest page that exhibits it, the reader’s task and an example where the same treatment works. For a measurable pattern, include a way to reproduce the finding and an expected result after the fix. For a matter of taste, compare the same content in both treatments and describe what changes for the reader.

## Tests and license

Run `npm test` for the copy, parser and CLI regressions. After installing Chromium, run `npm run test:layout` for the real-browser checks. Set `SECOND_CUT_BROWSER=chrome` to run them with installed Chrome.

[MIT license](LICENSE) · Alex Voigt
