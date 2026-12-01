import registry from "./data/font-index.json" with { type: "json" };

import treatments from "./data/type-treatments.json" with { type: "json" };

export function familyKey(stack) {
  return stack.split(",")[0].trim().replaceAll(/["']/g, "")
    .replace(/^__/, "").replace(/_[0-9a-f]{6,}$/i, "")
    .replaceAll(/[\s_-]/g, "").toLowerCase();
}

export function lookupFamily(stack) {
  const key = familyKey(stack);
  return registry.families.find(entry => familyKey(entry.family) === key);
}

export function indexRole(tag) {
  if (/^h[1-6]$/.test(tag)) return "heading";
  if (["label","th","figcaption","small","dt"].includes(tag)) return "metadata";
  if (["p","blockquote","li"].includes(tag)) return "reading";
  if (["button","a","summary","input","select"].includes(tag)) return "interface";
  return "other";
}

export function reviewFontInventory(styles, preserveFamilies = []) {
  const preserved = new Set(preserveFamilies.map(familyKey));
  const matches = [];
  const scopes = new Map();
  const seen = new Set();
  for (const style of styles) {
    const entry = lookupFamily(style.family);
    if (!entry) continue;
    const role = indexRole(style.role);
    const key = entry.family + "/" + role;
    const scope = style.scope ?? "page";
    if (!scopes.has(scope)) scopes.set(scope, new Set());
    scopes.get(scope).add(key);
    const id = JSON.stringify([scope, key]);
    if (seen.has(id)) continue;
    seen.add(id);
    const keep = preserved.has(familyKey(entry.family));
    matches.push({
      family: entry.family, role, scope, example: style.sample,
      assessment: keep ? "preserve" :
        role === entry.role ? "compare in context" : "inventory only",
      evidence: entry.evidence.map(e => ({label: e.label, url: registry.sources[e.source].url})),
      alternatives: !keep && role === entry.role ? entry.alternatives : [],
    });
  }
  const pairs = [];
  for (const [scope, keys] of scopes) {
    for (const pair of registry.pairs) {
      if (!keys.has(pair.heading + "/heading") || !keys.has(pair.companion + "/" + pair.role)) continue;
      const keep = [pair.heading, pair.companion].some(f => preserved.has(familyKey(f)));
      pairs.push({ ...pair, scope, try: keep ? [] : pair.try,
        assessment: keep ? "preserve selected family" : "inspect the pairing on screen" });
    }
  }
  const treatmentCandidates = [];
  const metadata = styles.filter(row => indexRole(row.role) === "metadata");
  for (const rule of treatments) {
    const inFamily = (list, row) => list.some(name => familyKey(name) === familyKey(row.family));
    for (const row of styles) {
      if (indexRole(row.role) !== "heading" || !inFamily(rule.headingFamilies, row)) continue;
      let label;
      if (rule.requiresItalic) {
        if (row.style !== "italic" || row.size < rule.minHeadingPx ||
            !(parseFloat(row.tracking) / row.size <= rule.maxTrackingEm)) continue;
      } else {
        label = metadata.find(item => item.scope === row.scope && inFamily(rule.labelFamilies, item) &&
          item.transform === rule.labelTransform && parseFloat(item.tracking) / item.size >= rule.minLabelTrackingEm);
        if (!label) continue;
      }
      const keep = [row, label].some(item => item && preserved.has(familyKey(item.family)));
      treatmentCandidates.push({ id: rule.id, scope: row.scope, heading: row, label,
        assessment: keep ? "preserve selected family" : "editorial comparison", question: rule.question });
    }
  }
  return { matches, pairs, treatmentCandidates };
}
