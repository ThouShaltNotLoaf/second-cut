import { familyKey, lookupFamily } from "./font-index.mjs";
// Design intent is sourced per face. The reading tests are editorial comparisons.
const contexts = {
  reading: {
    role: "Reading",
    fallback: "Georgia, serif",
    test: "Read the same two paragraphs at phone width. Match apparent size, then check line breaks and how easily you find the next line.",
    faces: [
      [
        "Newsreader",
        "Production Type designed it for sustained reading on screens. Try its optical sizing on the actual paragraph.",
        "https://productiontype.com/font/newsreader",
      ],
      [
        "Literata",
        "A book face developed for long-form digital reading. Try it when a display serif looks fragile in paragraphs.",
        "https://github.com/googlefonts/literata",
      ],
      [
        "Source Serif 4",
        "Adobe’s serif spans text and display sizes. Test whether one family can carry the article and its headings.",
        "https://github.com/adobe-fonts/source-serif",
      ],
    ],
  },
  interface: {
    role: "Interface",
    fallback: "system-ui, sans-serif",
    test: "Set the longest label in the real control. Check wrapping, similar characters and 200% text size.",
    faces: [
      [
        "Public Sans",
        "A neutral face developed by USWDS. Try one family for navigation, labels and body copy.",
        "https://github.com/uswds/public-sans",
      ],
      [
        "Atkinson Hyperlegible Next",
        "Braille Institute emphasizes distinguishable letterforms. Compare I, l and 1 in a label the reader has to identify.",
        "https://www.brailleinstitute.org/freefont/",
      ],
      [
        "Source Sans 3",
        "Adobe designed Source Sans for interfaces. Try its regular and semibold weights before introducing a separate label face.",
        "https://github.com/adobe-fonts/source-sans",
      ],
    ],
  },
  heading: {
    role: "Headings",
    fallback: "system-ui, sans-serif",
    test: "Set the longest real title on a phone. Compare its shape, number of lines and relationship to the body text.",
    faces: [
      [
        "Archivo",
        "Omnibus-Type’s grotesque gives a headline a sturdy shape. Try it when a high-contrast serif feels too ornate.",
        "https://github.com/Omnibus-Type/Archivo",
      ],
      [
        "Barlow Condensed",
        "A narrower member of Jeremy Tribby’s Barlow family. Test the extra room on a long title before reducing its size.",
        "https://github.com/jpt/barlow",
      ],
      [
        "Bitter",
        "Sol Matas designed this slab serif with substantial strokes. Try it when you want a serif heading with less contrast between thick and thin.",
        "https://github.com/solmatas/BitterPro",
      ],
    ],
  },
  data: {
    role: "Data",
    fallback: "ui-monospace, monospace",
    test: "Compare two IDs that differ by one character at table size. Check zero against O and one against lowercase l.",
    faces: [
      [
        "IBM Plex Mono",
        "Plex includes a fixed-width face. Compare receipt IDs in aligned columns.",
        "https://github.com/IBM/plex",
      ],
      [
        "Intel One Mono",
        "Its design involved developers with low vision. Test easily confused characters in the actual ID format.",
        "https://github.com/intel/intel-one-mono",
      ],
      [
        "Source Code Pro",
        "Adobe’s monospaced companion to Source Sans was designed for coding. Try it where punctuation distinguishes similar strings.",
        "https://github.com/adobe-fonts/source-code-pro",
      ],
    ],
  },
};

export function typeOptions(context, currentFamily = "") {
  if (!Object.hasOwn(contexts, context))
    throw new Error("Choose reading, interface, heading or data.");
  const { role, fallback, test, faces } = contexts[context];
  const current = familyKey(currentFamily);
  const candidates = faces
    .filter(([family]) => familyKey(family) !== current)
    .map(([family, reason, source]) => ({ family, reason, source }));
  return { ...candidates[0], role, fallback, test, candidates, indexEntry: lookupFamily(currentFamily) };
}

export const typeBriefs = Object.fromEntries(
  Object.keys(contexts).map((context) => [context, typeOptions(context)]),
);

// Serializable into a Playwright page. These are computed CSS declarations,
// not a claim about which glyphs came from which physical font file.
export function inspectTypeScale() {
  const styles = new Map();
  const scopes = new Map();
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const el = walk.currentNode.parentElement;
    const sample = walk.currentNode.textContent.trim();
    if (
      !sample ||
      !el ||
      el.closest("script,style,template,[hidden],[inert],[aria-hidden=true]") ||
      !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })
    )
      continue;
    const tag =
      el.closest(
        "h1,h2,h3,h4,h5,h6,p,button,label,th,td,code,pre,figcaption,a,summary,small,dt,li,blockquote",
      )?.localName ?? "text";
    const css = getComputedStyle(el);
    const family = css.fontFamily
      .split(",")[0]
      .trim()
      .replace(/^["']|["']$/g, "");
    const size = parseFloat(css.fontSize);
    const weight = css.fontWeight;
    const region = el.closest("section,article,aside,nav,header,footer,table,form,main") ?? document.body;
    if (!scopes.has(region)) scopes.set(region, scopes.size + 1);
    const scope = region.id ? "#" + region.id : region.localName + " (region " + scopes.get(region) + ")";
    const treatment = {
      style: css.fontStyle, stretch: css.fontStretch, tracking: css.letterSpacing,
      lineHeight: css.lineHeight, transform: css.textTransform, features: css.fontFeatureSettings,
      numericVariant: css.fontVariantNumeric, axes: css.fontVariationSettings,
    };
    const key = JSON.stringify([scope, tag, family, size, weight, treatment]);
    if (!styles.has(key))
      styles.set(key, {
        scope,
        ...treatment,
        role: tag,
        family,
        size,
        weight,
        sample: sample.slice(0, 70),
        occurrences: 0,
      });
    styles.get(key).occurrences++;
  }
  const rows = [...styles.values()];
  const nearSizes = [];
  for (const a of rows)
    for (const b of rows) {
      if (
        a.scope === b.scope && a.style === b.style &&
        a.role === b.role &&
        a.family === b.family &&
        a.weight === b.weight &&
        b.size > a.size &&
        b.size - a.size <= 2
      )
        nearSizes.push({
          role: a.role,
          family: a.family,
          weight: a.weight,
          sizes: [a.size, b.size],
          examples: [a.sample, b.sample],
        });
    }
  return {
    styles: rows,
    families: [...new Set(rows.map((r) => r.family))],
    sizes: [...new Set(rows.map((r) => r.size))].sort((a, b) => a - b),
    weights: [...new Set(rows.map((r) => r.weight))],
    nearSizes,
  };
}

// Runs in the browser. Measure the punctuation itself so an already aligned
// column passes regardless of its font, alignment rule or surrounding padding.
export function inspectAmountColumns() {
  const findings = [];
  for (const [index, table] of Array.from(document.querySelectorAll("table")).entries()) {
    if (table.closest("[data-second-cut-ignore], [aria-hidden=true], [inert]")) continue;
    const rows = Array.from(table.tBodies).flatMap(body => Array.from(body.rows))
      .filter(row => row.cells.length && row.getClientRects().length);
    if (rows.length < 3 || rows.some(row => row.cells.length !== rows[0].cells.length ||
      Array.from(row.cells).some(cell => cell.colSpan !== 1 || cell.rowSpan !== 1))) continue;

    for (let column = 0; column < rows[0].cells.length; column++) {
      const positions = [];
      let currency;
      for (const row of rows) {
        const cell = row.cells[column];
        if (cell.matches("[data-second-cut-ignore]") || cell.closest("[aria-hidden=true],[inert],[data-second-cut-ignore]") ||
            cell.childNodes.length !== 1 || cell.firstChild.nodeType !== Node.TEXT_NODE ||
            getComputedStyle(cell).display !== "table-cell" || getComputedStyle(cell).visibility !== "visible") break;
        const text = cell.textContent;
        const match = /^\s*(-?)([$£€])(?:\d+|\d{1,3}(?:,\d{3})+)\.\d{2}\s*$/.exec(text);
        if (!match || (currency && currency !== match[2])) break;
        currency = match[2];
        const dot = text.indexOf(".");
        const range = document.createRange();
        range.setStart(cell.firstChild, dot);
        range.setEnd(cell.firstChild, dot + 1);
        const rect = range.getBoundingClientRect();
        if (!rect.width || !rect.height) break;
        positions.push(rect.left);
      }
      if (positions.length !== rows.length) continue;
      const spread = Math.max(...positions) - Math.min(...positions);
      if (spread > 2) findings.push({
        table: index + 1, column: column + 1, rows: rows.length,
        decimalSpreadPx: Math.round(spread * 10) / 10,
      });
    }
  }
  return findings;
}
