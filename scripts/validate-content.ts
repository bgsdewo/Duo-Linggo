/* Validate all content JSON against the zod schema + check that ids are unique. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { examSetSchema, placementSchema, rubricSchema, speakingTaskSchema, unitSchema, writingTaskSchema } from '../src/content/schema';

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
  const schema = rel.startsWith('placement')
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
if (errors) {
  console.error(`\n${errors} error.`);
  process.exit(1);
}
console.log(`\nSemua valid: ${files.length} file, ${qCount} soal.`);
