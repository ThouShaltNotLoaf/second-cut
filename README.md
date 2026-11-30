# Second Cut

An AI unslop skill for coding agents. Give your agent a page that feels generated and ask it to point to the exact line, type choice, or layout decision it would change.

“Family” fit the sample card. “Family with extra storage” pushed its button down **25 pixels** in Chrome. Giving the cards a shared title row brought the difference back to **0 pixels**. Second Cut runs the same test on both versions and puts the original text back.

![The same three pricing cards before and after the fix. The longer family plan title pushes its button below its neighbors in the first row. All three buttons align in the second.](examples/wrap-check.png)

## Use it with your agent

From your project folder, install the skill and select your coding agent.

```sh
npx skills add ThouShaltNotLoaf/second-cut
```

> Use Second Cut on my pricing page. Show me what you’d cut, what would remain, and what happens when the longest plan name wraps.

An agent that reads Markdown can also follow [SKILL.md](SKILL.md) from a clone or an extracted download. The instructions work on their own. For the optional command-line and browser tools, use Node 20.19+ and run the commands below from the folder containing this README.

## What gets reviewed

| On the page | What you get back |
| --- | --- |
| A caption says “12 of 20 seats used” under the same labeled value. | A copy finding quotes both lines. A caption adding “last week” stays. |
| A receipt opens with “Here’s the thing.” | The phrase checker can trim a stock opener. Your agent uses a writing sample to judge tone and phrasing. |
| Two receipt IDs differ by O and 0. | A source-linked type brief suggests a face and a reading test. Your agent compares it with the current face using the real IDs at their shipping size. |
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

The default text format accepts Markdown headings, plain body lines and explicit block roles such as `[eyebrow]`, `[metric]` and `[caption]`. Use `--format notice` for the portfolio demo’s convention of a heading on the first nonblank line. Use `-` for stdin. An empty list means no built-in pattern matched. The reference comparison reports sentence counts and median lengths. The agent makes editorial judgments about voice.

Choose `reading`, `interface` or `data` to request a type brief. Each gives a candidate, its source, and a test. Individual readers differ in which face they read fastest. Compare on your own page. [Reading study](https://research.adobe.com/publication/towards-individuated-reading-experiences-different-fonts-increase-reading-speed-for-different-individuals/) · [USWDS typography](https://designsystem.digital.gov/components/typography/)

## Tests and license

Run `npm test` for the copy, parser and CLI regressions. After installing Chromium, run `npm run test:layout` for the real-browser checks. Set `SECOND_CUT_BROWSER=chrome` to run them with installed Chrome.

[MIT license](LICENSE) · Alex Voigt
