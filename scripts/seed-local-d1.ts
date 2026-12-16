import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const LOCAL_D1_DATABASE_ID =
  process.env.CF_D1_DATABASE_ID ?? '00000000-0000-4000-8000-000000000001';
const CHUNK_SIZE = 60;

function parseSqlStatements(sqlText: string): string[] {
  return sqlText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('--'));
}

function runCfD1Batch(statements: string[]) {
  const batchPayload = JSON.stringify(statements.map((sql) => ({ sql })));
  const cfEntry = resolve(process.cwd(), 'node_modules/cf/bin/cf');

  const result = spawnSync(
    process.execPath,
    [cfEntry, 'd1', 'raw', LOCAL_D1_DATABASE_ID, '--local', '--batch', batchPayload],
    {
      encoding: 'utf8',
    }
  );

  if (result.status !== 0) {
    throw new Error(
      `cf d1 raw failed (exit ${result.status}):\n${result.stderr || result.stdout}`
    );
  }
}

function main() {
  const seedPath = resolve(process.cwd(), 'drizzle/seed.sql');
  const sqlText = readFileSync(seedPath, 'utf8');
  const statements = parseSqlStatements(sqlText);

  for (let i = 0; i < statements.length; i += CHUNK_SIZE) {
    const chunk = statements.slice(i, i + CHUNK_SIZE);
    runCfD1Batch(chunk);
  }

  console.log(
    `Applied ${statements.length} seed statements to local D1 (${LOCAL_D1_DATABASE_ID}).`
  );
}

main();
