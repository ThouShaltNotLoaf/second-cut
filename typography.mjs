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
  const current = currentFamily
    .split(",")[0]
    .replace(/["']/g, "")
    .trim()
    .toLowerCase();
  const candidates = faces
    .filter(([family]) => family.toLowerCase() !== current)
    .map(([family, reason, source]) => ({ family, reason, source }));
  return { ...candidates[0], role, fallback, test, candidates };
}

export const typeBriefs = Object.fromEntries(
  Object.keys(contexts).map((context) => [context, typeOptions(context)]),
);

// Serializable into a Playwright page. These are computed CSS declarations,
// not a claim about which glyphs came from which physical font file.
export function inspectTypeScale() {
  const styles = new Map();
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
        "h1,h2,h3,h4,h5,h6,p,button,label,th,td,code,pre,figcaption,a,summary",
      )?.localName ?? "text";
    const css = getComputedStyle(el);
    const family = css.fontFamily
      .split(",")[0]
      .trim()
      .replace(/^["']|["']$/g, "");
    const size = parseFloat(css.fontSize);
    const weight = css.fontWeight;
    const key = JSON.stringify([tag, family, size, weight]);
    if (!styles.has(key))
      styles.set(key, {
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
