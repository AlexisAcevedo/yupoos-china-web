import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { build } from 'esbuild';

async function loadSeedTransformModule() {
  const result = await build({
    entryPoints: [resolve(process.cwd(), 'src/db/seed-transform.ts')],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    alias: {
      '@': resolve(process.cwd(), 'src'),
    },
  });

  const code = result.outputFiles[0]?.text;
  if (!code) {
    throw new Error('Failed to bundle src/db/seed-transform.ts');
  }

  const encoded = Buffer.from(code, 'utf8').toString('base64');
  return import(`data:text/javascript;base64,${encoded}`);
}

async function main() {
  const { buildSeedDataset, generateSeedSql } = await loadSeedTransformModule();

  const rawVendors = JSON.parse(
    readFileSync(resolve(process.cwd(), 'reference/alewizard-vendors-raw.json'), 'utf8')
  );
  const rawFaq = JSON.parse(
    readFileSync(resolve(process.cwd(), 'reference/alewizard-faq-and-guides.json'), 'utf8')
  );

  const dataset = buildSeedDataset(rawVendors, rawFaq);
  const sql = generateSeedSql(dataset);

  const outPath = resolve(process.cwd(), 'drizzle/seed.sql');
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, sql, 'utf8');

  console.log(
    `Generated ${outPath}: ${dataset.vendors.length} vendors, ${dataset.productCatalog.length} catalog items, ${dataset.vendorLinks.length} links, ${dataset.vendorPriceLists.length} price lists, ${dataset.vendorPrices.length} prices, ${dataset.faqs.length} FAQs.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
