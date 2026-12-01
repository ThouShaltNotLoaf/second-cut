import registry from "./data/font-index.json" with { type: "json" };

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
  const seen = new Set();
  for (const style of styles) {
    const entry = lookupFamily(style.family);
    if (!entry) continue;
    const role = indexRole(style.role);
    const id = entry.family + "/" + role;
    if (seen.has(id)) continue;
    seen.add(id);
    const keep = preserved.has(familyKey(entry.family));
    matches.push({
      family: entry.family, role, example: style.sample,
      assessment: keep ? "preserve" :
        role === entry.role ? "compare in context" : "inventory only",
      evidence: entry.evidence.map(e => ({label: e.label, url: registry.sources[e.source].url})),
      alternatives: !keep && role === entry.role ? entry.alternatives : [],
    });
  }
  const pairs = registry.pairs.filter(pair =>
    seen.has(pair.heading + "/heading") && seen.has(pair.companion + "/" + pair.role)
  ).map(pair => {
    const keep = [pair.heading, pair.companion].some(f => preserved.has(familyKey(f)));
    return { ...pair, try: keep ? [] : pair.try,
      assessment: keep ? "preserve selected family" : "inspect the pairing on screen" };
  });
  return { matches, pairs };
}
