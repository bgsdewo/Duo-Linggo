/* Validate all content JSON against the zod schema + check that ids are unique. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { dictionarySchema, examSetSchema, grammarFormulasSchema, irregularVerbsSchema, placementSchema, rubricSchema, speakingTaskSchema, unitSchema, writingTaskSchema } from '../src/content/schema';

const root = join(import.meta.dirname, '..', 'src', 'content');
const files: string[] = [];
const walk = (d: string) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (f.endsWith('.json')) files.push(p);
  }
};
walk(root);

let errors = 0;
const ids = new Map<string, string>();
let qCount = 0;
for (const file of files) {
  const rel = relative(root, file);
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    console.error(`✗ ${rel}: JSON tidak valid — ${(e as Error).message}`);
    errors++;
    continue;
  }
  const kind = (raw as { kind?: string }).kind;
  const schema = rel.startsWith('reference/')
    ? ({ 'irregular-verbs': irregularVerbsSchema, dictionary: dictionarySchema, 'grammar-formulas': grammarFormulasSchema } as const)[
        (raw as { id: string }).id as 'dictionary'
      ] ?? unitSchema
    : rel.startsWith('placement')
    ? placementSchema
    : rel.startsWith('exam/rubrics')
      ? rubricSchema
      : rel.startsWith('exam')
        ? kind === 'writing' ? writingTaskSchema : kind === 'speaking' ? speakingTaskSchema : examSetSchema
        : unitSchema;
  const res = schema.safeParse(raw);
  if (!res.success) {
    for (const issue of res.error.issues) console.error(`✗ ${rel} [${issue.path.join('.')}]: ${issue.message}`);
    errors += res.error.issues.length;
    continue;
  }
  const data = res.data as { id: string; questions?: unknown[] };
  const qIds = (data.questions ?? []).flatMap((q) => (typeof q === 'object' && q && 'id' in q ? [(q as { id: string }).id] : []));
  for (const id of [data.id, ...qIds]) {
    if (ids.has(id)) {
      console.error(`✗ ${rel}: id duplikat "${id}" (juga di ${ids.get(id)})`);
      errors++;
    }
    ids.set(id, rel);
  }
  qCount += qIds.length;
  console.log(`✓ ${rel}${qIds.length ? ` (${qIds.length} soal)` : ''}`);
}
// reference links must point to existing units; dictionary/verb words must be unique
const unitIds = new Set([...ids.keys()].filter((k) => /^(a1|a2|b1|b2|c1|c2)-u\d{2}$/.test(k)));
const formulas = JSON.parse(readFileSync(join(root, 'reference', 'grammar-formulas.json'), 'utf8')) as { items: { id: string; related?: string[] }[] };
for (const f of formulas.items) for (const r of f.related ?? []) if (!unitIds.has(r)) { console.error(`✗ grammar-formulas ${f.id}: unit "${r}" tidak ada`); errors++; }
for (const [file, key, field] of [['dictionary.json', 'words', 'word'], ['irregular-verbs.json', 'verbs', 'v1']] as const) {
  const list = (JSON.parse(readFileSync(join(root, 'reference', file), 'utf8')) as Record<string, Record<string, string>[]>)[key];
  const seen = new Set<string>();
  for (const w of list) {
    const k = w[field].toLowerCase();
    if (seen.has(k)) { console.error(`✗ ${file}: duplikat "${k}"`); errors++; }
    seen.add(k);
  }
}

if (errors) {
  console.error(`\n${errors} error.`);
  process.exit(1);
}
console.log(`\nSemua valid: ${files.length} file, ${qCount} soal.`);
