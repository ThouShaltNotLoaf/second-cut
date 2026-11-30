// The browser and the CLI use the same checks. Line numbers start at one.
export const typeBriefs = {
  reading: {
    family: "Newsreader",
    role: "Reading",
    fallback: "Georgia, serif",
    reason:
      "Production Type drew Newsreader for long passages on screens. Try its optical sizing at your intended reading size.",
    test: "Read two paragraphs at phone width. Check whether your eye finds the start of the next line.",
    source: "https://productiontype.com/font/newsreader",
  },
  interface: {
    family: "Public Sans",
    role: "Interface",
    fallback: "system-ui, sans-serif",
    reason:
      "USWDS developed Public Sans for interfaces. Its quiet shapes leave the wording of a control to do the work.",
    test: "Set your longest button label at its real width, then check wrapping at 200% zoom.",
    source: "https://public-sans.digital.gov/",
  },
  data: {
    family: "IBM Plex Mono",
    role: "Data",
    fallback: "ui-monospace, monospace",
    reason:
      "IBM uses Plex Mono for code and data points. Equal-width characters make small differences in aligned IDs easier to inspect.",
    test: "Compare two IDs that differ by one character. Check zero against O and one against lowercase l.",
    source:
      "https://www.ibm.com/brand/experience-guides/developer/brand/typography/",
  },
};

const voiceRules = [
  {
    id: "staged-opener",
    pattern: /^Here['’]s the thing[.:][ \t]+(?=[A-Z])/g,
    replacement: "",
    why: "Start with the fact. This opener only announces it.",
    bodyOnly: true,
  },
  {
    id: "promotional-question",
    pattern:
      /^Ready to get started\?[ \t]+(?=(?:Open|Select|Choose|Tap|Click|Sign in)\b)/g,
    replacement: "",
    why: "The instruction already gives the reader a place to start.",
    bodyOnly: true,
  },
  {
    id: "long-purpose",
    pattern: /\bin order to\b/gi,
    replacement: "to",
    why: "The shorter phrase keeps the same purpose.",
  },
  {
    id: "padding",
    pattern: /\bat this point in time\b/gi,
    replacement: "now",
    why: "One word gives the same timing.",
  },
  {
    id: "because",
    pattern: /\bdue to the fact that\b/gi,
    replacement: "because",
    why: "The shorter phrase gives the same reason.",
  },
  {
    id: "preface",
    pattern:
      /\b(?:it is|it's|it’s) (?:important|worth) (?:to note|noting) that\b/gi,
    why: "Try starting with the fact that follows.",
  },
  {
    id: "vague-promise",
    pattern:
      /\b(?:seamless(?= (?:experience|workflow|journey|integration)\b)|seamlessly|next-generation(?= (?:platform|solution)\b)|game[- ]changing|best[- ]in[- ]class|revolutionary)\b/gi,
    why: "What changes for the reader? Name the observable difference if you can substantiate it, or drop the claim.",
  },
];

/** @typedef {{kind: "voice", rule: string, line: number, start: number, quote: string, reason: string, replacement?: string}} VoiceFinding */
/** @typedef {{kind: "deletion", rule: string, line: number, quote: string, reason: string, keptLine: number, keptQuote: string}} DeletionFinding */

function words(text) {
  // Codes, prices, and other compact data can be case or punctuation sensitive.
  if (/[0-9_/@+#=]/.test(text) || /[a-z][A-Z]|[A-Z]{2}/.test(text))
    return text.trim();
  return text
    .toLocaleLowerCase("en")
    .trim()
    .replace(/[.!]$/, "")
    .replace(/\s+/g, " ");
}

function voiceFindings(text, line, role) {
  /** @type {VoiceFinding[]} */
  const findings = [];
  if (!["body", "heading", "eyebrow", "caption"].includes(role))
    return findings;
  const quotes = [
    ...text.matchAll(
      /“[^”]*”|‘[^’]*’|"[^"]*"|`[^`]*`|(?:^|\s)'[^']+'(?=\s|[.,!?]|$)/g,
    ),
  ];
  for (const rule of voiceRules) {
    if (rule.bodyOnly && role !== "body") continue;
    for (const match of text.matchAll(rule.pattern)) {
      if (
        quotes.some(
          (q) => q.index <= match.index && match.index < q.index + q[0].length,
        )
      )
        continue;
      let replacement = rule.replacement;
      if (replacement && /^[A-Z]/.test(match[0]))
        replacement = replacement[0].toUpperCase() + replacement.slice(1);
      findings.push({
        kind: "voice",
        rule: rule.id,
        line,
        start: match.index,
        quote: match[0],
        reason: rule.why,
        ...(replacement !== undefined && { replacement }),
      });
    }
  }
  return findings;
}

// Explicit block roles keep the deletion test away from controls and status.
function parseLine(raw, index) {
  const value = raw.trim();
  const role =
    /^\[(eyebrow|body|label|button|status|hint|metric|caption)\]\s+(.+)$/i.exec(
      value,
    );
  const heading = /^#{1,6}\s+(.+)$/.exec(value);
  if (heading)
    return { role: "heading", text: heading[1].trim(), line: index + 1 };
  if (role)
    return {
      role: role[1].toLowerCase(),
      text: role[2].trim(),
      line: index + 1,
    };
  return { role: "body", text: value, line: index + 1 };
}

function repeatsHeading(block, heading) {
  const phrase = words(block.text);
  const title = words(heading.text);
  if (phrase === title) return true;
  if (block.role !== "body") return false;
  // These shells add no facts. Extra conditions, dates or negation break equality.
  return ["here are ", "this section shows "].some(
    (prefix) => phrase === prefix + title,
  );
}

// Only match the same labeled value within its figure. Changing a unit, date,
// denominator or qualifier changes the comparison. Never collapse identical
// numbers across separate metrics.
function repeatsMetric(caption, metric) {
  const parts = /^([^:]+):\s*(.+)$/u.exec(metric.text);
  if (!parts) return false;
  const [, label, value] = parts;
  const text = caption.text.replace(/[.]$/, "").trim();
  // Only ordinary sentence-initial nouns may change case. Unit symbols,
  // names and the rest of the label stay exact (MB/Mb, US/us, pH/PH).
  const normalizeLabel = (name) =>
    name.replace(
      /^(Seats|Users|Invoices|Orders|Payments|Items|Accounts)\b/,
      (noun) => noun.toLowerCase(),
    );
  const labelText = normalizeLabel(label);
  // Match the numeric part verbatim (including signs and decimal precision).
  if (!/^[-+$€£(0-9]/u.test(value) || /[0-9]/u.test(label)) return false;
  const space = " ";
  if (text.startsWith(value + space))
    return normalizeLabel(text.slice(value.length + 1)) === labelText;
  if (text.endsWith(": " + value))
    return normalizeLabel(text.slice(0, -value.length - 2)) === labelText;
  return false;
}

// A reference supplies observations about the author's rhythm, never a target score.
function rhythm(text) {
  const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
  const sentences = text
    .trim()
    .split(/\n+/u)
    .flatMap((line) =>
      Array.from(segmenter.segment(line), (part) => part.segment),
    );
  const lengths = sentences
    .map(
      (sentence) =>
        (sentence.match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu) || []).length,
    )
    .filter(Boolean)
    .sort((a, b) => a - b);
  const middle = Math.floor(lengths.length / 2);
  const median =
    lengths.length % 2
      ? lengths[middle]
      : (lengths[middle - 1] + lengths[middle]) / 2;
  return {
    sentences: lengths.length,
    medianWords: lengths.length ? median : 0,
  };
}

export function review(text, context = "interface", reference = "") {
  if (typeof text !== "string" || !text.trim())
    throw new Error("Supply some English copy to review.");
  const blocks = text
    .split(/\r?\n/)
    .map(parseLine)
    .filter((block) => block.text);
  return reviewBlocks(blocks, context, reference);
}

export function reviewBlocks(blocks, context = "interface", reference = "") {
  if (!Object.hasOwn(typeBriefs, context))
    throw new Error("Choose reading, interface or data.");
  /** @type {(VoiceFinding | DeletionFinding)[]} */
  const findings = [];
  for (const [index, block] of blocks.entries()) {
    const neighbor =
      block.role === "eyebrow"
        ? blocks[index + 1]
        : block.role === "body"
          ? blocks[index - 1]
          : undefined;
    if (
      neighbor?.role === "heading" &&
      neighbor.scope === block.scope &&
      repeatsHeading(block, neighbor)
    ) {
      findings.push({
        kind: "deletion",
        rule: "repeated-heading",
        line: block.line,
        quote: block.text,
        ...(block.selector && {
          selector: block.selector,
          keptSelector: neighbor.selector,
        }),
        keptLine: neighbor.line,
        keptQuote: neighbor.text,
        reason: "The adjacent heading already names this content.",
      });
    }
    const metric = blocks[index - 1];
    if (
      block.role === "caption" &&
      metric?.role === "metric" &&
      metric.scope === block.scope &&
      repeatsMetric(block, metric)
    ) {
      findings.push({
        kind: "deletion",
        rule: "repeated-metric",
        line: block.line,
        quote: block.text,
        ...(block.selector && {
          selector: block.selector,
          keptSelector: metric.selector,
        }),
        keptLine: metric.line,
        keptQuote: metric.text,
        reason:
          "The labeled value already gives the same number, unit and scope.",
      });
    }
    for (const f of voiceFindings(block.text, block.line, block.role)) {
      findings.push(block.selector ? { ...f, selector: block.selector } : f);
    }
  }
  const comparison = reference.trim()
    ? {
        draft: rhythm(blocks.map((b) => b.text).join("\n")),
        reference: rhythm(reference),
      }
    : undefined;
  return {
    version: 1,
    findings,
    typography: typeBriefs[context],
    ...(comparison && { comparison }),
  };
}

// Plain copy from the interactive example. The first nonblank line is the
// heading. Keep the tagged CLI input independent so literal user text stays literal.
export function editNotice(text, context = "interface", reference = "") {
  const lines = text.split(/\r?\n/);
  const title = lines.findIndex((line) => line.trim());
  const tagged = lines
    .map(
      (line, i) =>
        line.trim() && (i === title ? "# " : "[body] ") + line.trim(),
    )
    .join("\n");
  const report = review(tagged, context, reference);
  const { findings } = report;
  const edited = lines
    .map((raw, index) => {
      const line = index + 1;
      const edits = findings.filter((f) => f.line === line);
      if (edits.some((f) => f.kind === "deletion")) return null;
      const offset = raw.length - raw.trimStart().length;
      let value = raw;
      const substitutions = edits
        .filter((f) => f.kind === "voice" && f.replacement !== undefined)
        .sort((a, b) => b.start - a.start);
      for (const f of substitutions) {
        const start = offset + f.start;
        value =
          value.slice(0, start) +
          f.replacement +
          value.slice(start + f.quote.length);
      }
      return value;
    })
    .filter((line) => line !== null)
    .join("\n");
  return { edited, findings, report };
}
