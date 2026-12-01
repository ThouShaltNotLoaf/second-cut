import { readFile } from "node:fs/promises";
import { familyKey } from "../../font-index.mjs";

const [path, family, role, condition, pairedFamily, pairedRole] = process.argv.slice(2);
if (!condition || !["heading","reading","interface","metadata"].includes(role)) {
  throw new Error('Usage: node compare.mjs observations.json "Space Grotesk" heading "model/version + tool/settings"');
}
if (Boolean(pairedFamily) !== Boolean(pairedRole) ||
  (pairedRole && !["heading","reading","interface","metadata"].includes(pairedRole))) {
  throw new Error("For a pairing, supply both the second family and its role.");
}
const rows = JSON.parse(await readFile(path, "utf8"));
function cohort(kind) {
  const cases = new Map();
  for (const row of rows.filter(r => r.cohort === kind && (kind === "baseline" || r.condition === condition))) {
    if (cases.has(row.caseId)) throw new Error("Duplicate case in cohort: " + row.caseId);
    const name = row.roles[role]?.family;
    if (!name) throw new Error("Missing measured role in " + row.caseId);
    const companion = pairedRole ? row.roles[pairedRole]?.family : undefined;
    if (pairedRole && !companion) throw new Error("Missing second measured role in " + row.caseId);
    const pairedMatch = !pairedRole || familyKey(companion) === familyKey(pairedFamily);
    cases.set(row.caseId, familyKey(name) === familyKey(family) && pairedMatch);
  }
  return cases;
}
const generated = cohort("generated");
const baseline = cohort("baseline");
if (!generated.size || generated.size !== baseline.size || [...generated.keys()].some(k => !baseline.has(k))) {
  throw new Error("Use the same nonempty case IDs in both cohorts.");
}
function summarize(values) {
  const hits = [...values.values()].filter(Boolean).length;
  return {hits, pages:values.size, share:hits / values.size};
}
const g = summarize(generated);
const b = summarize(baseline);
console.log(JSON.stringify({family, role, condition, pairedFamily, pairedRole, generated:g, baseline:b,
  overrepresentation:b.hits ? g.share / b.share : null,
  ...(b.hits ? {} : {note:"No baseline observation of this family. Ratio undefined."})}, null, 2));
