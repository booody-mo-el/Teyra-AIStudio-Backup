import fs from 'node:fs';
import path from 'node:path';

const wranglerPath = path.resolve(process.cwd(), 'wrangler.jsonc');
if (!fs.existsSync(wranglerPath)) {
  console.error('Missing wrangler.jsonc in project root.');
  process.exit(1);
}

const raw = fs.readFileSync(wranglerPath, 'utf-8');
const match = raw.match(/"database_id"\s*:\s*"([^"]*)"/);
const databaseId = match?.[1]?.trim() ?? '';

if (!databaseId || databaseId === '00000000-0000-0000-0000-000000000000') {
  console.error(
    [
      'Refusing remote D1 migration/deploy because wrangler.jsonc still uses the placeholder database_id.',
      'Next steps:',
      '  1. Run `npx wrangler login`',
      '  2. Run `npx wrangler d1 create teyra-atm-db`',
      '  3. Copy the returned database_id into wrangler.jsonc -> d1_databases[0].database_id',
      '  4. Run `npm run d1:migrate:remote && npm run deploy:worker`',
    ].join('\n'),
  );
  process.exit(1);
}
