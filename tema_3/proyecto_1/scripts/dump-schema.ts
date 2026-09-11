/**
 * Inspect the schema of the project's SQLite database. Run with:
 *   npx tsx scripts/dump-schema.ts
 *   npx tsx scripts/dump-schema.ts /path/to/snap.db
 */
import { openDatabase, runMigrations } from '../src/db/index.js';

const path = process.argv[2] ?? 'snap.db';
const db = openDatabase(path);
runMigrations(db);

type TableRow = { name: string };
type ColumnRow = {
  cid: number;
  name: string;
  type: string;
  notnull: number;
  dflt_value: string | null;
  pk: number;
};
type IndexRow = {
  seq: number;
  name: string;
  unique: number;
  origin: string;
  partial: number;
};
type IndexColumnRow = { name: string };

const tables = db
  .prepare<[]>(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  )
  .all() as TableRow[];

for (const { name } of tables) {
  console.log(`\n=== ${name} ===`);

  const columns = db.prepare<[]>(`PRAGMA table_info(${name})`).all() as ColumnRow[];
  console.log('Columns:');
  for (const c of columns) {
    const flags = [
      c.pk ? 'PK' : null,
      c.notnull ? 'NOT NULL' : null,
      c.dflt_value ? `DEFAULT ${c.dflt_value}` : null,
    ].filter(Boolean).join(' ');
    console.log(`  - ${c.name.padEnd(15)} ${c.type.padEnd(10)} ${flags}`);
  }

  const indexes = db
    .prepare<[]>(
      `SELECT name, "unique", origin FROM sqlite_master WHERE type='index' AND tbl_name = ? AND name NOT LIKE 'sqlite_%' ORDER BY name`,
    )
    .all(name) as Pick<IndexRow, 'name' | 'unique' | 'origin'>[];
  for (const idx of indexes) {
    const cols = (
      db.prepare<[]>(`PRAGMA index_info(${idx.name})`).all() as IndexColumnRow[]
    ).map((c) => c.name).join(', ');
    const kind = idx.unique ? 'UNIQUE INDEX' : 'INDEX';
    console.log(`  ${kind} ${idx.name} (${cols})`);
  }
}

db.close();
