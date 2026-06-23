#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'references', 'parameter-catalog.json'), 'utf8'));

const args = process.argv.slice(2);
const options = {
  q: '',
  category: '',
  product: '',
  param: '',
  limit: 20,
};

for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  const next = args[i + 1];
  if (arg === '--q' && next) options.q = next.toLowerCase(), i += 1;
  else if (arg === '--category' && next) options.category = next.toLowerCase(), i += 1;
  else if (arg === '--product' && next) options.product = next.toLowerCase(), i += 1;
  else if (arg === '--param' && next) options.param = next.toLowerCase(), i += 1;
  else if (arg === '--limit' && next) options.limit = Number(next), i += 1;
  else if (arg === '--help') {
    printHelp();
    process.exit(0);
  }
}

function printHelp() {
  console.log(`Usage:
  node scripts/lookup.js --q <keyword> [--limit 20]
  node scripts/lookup.js --category rain|wind|marine|upper-air|probability
  node scripts/lookup.js --product ifs|ifs-wave|ens|ens-prob|aifs-single|aifs-ens
  node scripts/lookup.js --param tp

Examples:
  node scripts/lookup.js --q "Hong Kong rain"
  node scripts/lookup.js --category marine
  node scripts/lookup.js --product aifs-ens
  node scripts/lookup.js --param mucape`);
}

function includesAll(record, needle) {
  if (!needle) return true;
  const text = JSON.stringify(record).toLowerCase();
  return needle.split(/\s+/).filter(Boolean).every((term) => text.includes(term));
}

const categoryBundles = catalog.bundles.filter((record) => !options.category || record.category === options.category);
const categoryParams = new Set(categoryBundles.flatMap((record) => record.params || []).map((param) => param.toLowerCase()));

const products = catalog.products
  .filter((record) => (!options.product || record.id === options.product))
  .filter((record) => (!options.category || (record.default_params || []).some((param) => categoryParams.has(param.toLowerCase()))))
  .filter((record) => (!options.param || (record.default_params || []).map((p) => p.toLowerCase()).includes(options.param)))
  .filter((record) => includesAll(record, options.q))
  .slice(0, options.limit);

const bundles = categoryBundles
  .filter((record) => (!options.param || (record.params || []).map((p) => p.toLowerCase()).includes(options.param)))
  .filter((record) => includesAll(record, options.q))
  .slice(0, options.limit);

console.log(JSON.stringify({
  products,
  bundles,
  hong_kong: catalog.hong_kong,
  sources: catalog.sources,
}, null, 2));
