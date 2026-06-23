#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'references', 'parameter-catalog.json'), 'utf8'));

const args = process.argv.slice(2);
const options = {
  product: 'ifs',
  date: '',
  time: '00',
  step: '24',
  type: '',
  stream: '',
  model: '',
  resolution: '',
  format: '',
  params: '',
  target: '',
  source: 'ecmwf',
  root: 'https://data.ecmwf.int/forecasts',
};

for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  const next = args[i + 1];
  if (arg === '--help') {
    printHelp();
    process.exit(0);
  }
  if (!next) continue;
  const key = arg.replace(/^--/, '');
  if (Object.hasOwn(options, key)) {
    options[key] = next;
    i += 1;
  }
}

function printHelp() {
  console.log(`Usage:
  node scripts/build-request.js --product ifs --date YYYYMMDD --time 00 --step 24 --params 2t,2d,10u,10v,tp
  node scripts/build-request.js --product aifs-ens --date YYYYMMDD --time 00 --step 24 --type pf --params 2t,tp

Options:
  --product   Product preset from references/parameter-catalog.json
  --date      Cycle date, YYYYMMDD or YYYY-MM-DD
  --time      Cycle hour, 00, 06, 12, or 18
  --step      Forecast step in hours, for example 0, 3, 24, 240
  --params    Comma-separated ECMWF parameter codes
  --stream    Override preset stream
  --type      Override preset type
  --model     Override preset model folder
  --target    Output filename in generated Python example`);
}

function normalizeDate(value) {
  if (!value) {
    const d = new Date();
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}${m}${day}`;
  }
  return value.replaceAll('-', '');
}

function normalizeTime(value) {
  return String(value).replace(/z$/i, '').padStart(2, '0');
}

const product = catalog.products.find((entry) => entry.id === options.product);
if (!product) {
  console.error(`Unknown product '${options.product}'. Run node scripts/lookup.js --q product`);
  process.exit(1);
}

const date = normalizeDate(options.date);
const time = normalizeTime(options.time);
const model = options.model || product.model;
const resolution = options.resolution || product.resolution || '0p25';
const stream = options.stream || product.stream;
const type = options.type || product.default_type;
const format = options.format || product.format || (type === 'tf' ? 'bufr' : 'grib2');
const step = String(options.step).replace(/h$/i, '');
const params = (options.params || product.default_params.join(','))
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);
const target = options.target || `${options.product}-${date}-${time}z-${step}h.${format}`;
const fileName = `${date}${time}0000-${step}h-${stream}-${type}.${format}`;
const url = `${options.root}/${date}/${time}z/${model}/${resolution}/${stream}/${fileName}`;
const indexUrl = format === 'grib2' ? url.replace(/\.grib2$/, '.index') : null;

const retrieveLines = [
  'from ecmwf.opendata import Client',
  '',
  `client = Client(source="${options.source}", model="${model}")`,
  'client.retrieve(',
  `    date="${date}",`,
  `    time="${time}",`,
  `    stream="${stream}",`,
  `    type="${type}",`,
  `    step=[${Number.isFinite(Number(step)) ? Number(step) : `"${step}"`}],`,
];

if (params.length) {
  retrieveLines.push(`    param=${JSON.stringify(params)},`);
}

retrieveLines.push(`    target="${target}",`);
retrieveLines.push(')');

console.log(JSON.stringify({
  product: product.id,
  model,
  resolution,
  stream,
  type,
  format,
  date,
  time,
  step,
  params,
  url,
  index_url: indexUrl,
  portal_listing_url: `${options.root}/${date}/${time}z/${model}/${resolution}/${stream}/`,
  python_ecmwf_opendata: retrieveLines.join('\n'),
  notes: product.notes,
}, null, 2));
