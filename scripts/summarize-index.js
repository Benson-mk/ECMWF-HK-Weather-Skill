#!/usr/bin/env node
import fs from 'node:fs/promises';

const args = process.argv.slice(2);
const options = {
  file: '',
  url: '',
  q: '',
  param: '',
  levtype: '',
  limit: 200,
};

for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  const next = args[i + 1];
  if (arg === '--help') {
    printHelp();
    process.exit(0);
  }
  if (arg === '--file' && next) options.file = next, i += 1;
  else if (arg === '--url' && next) options.url = next, i += 1;
  else if (arg === '--q' && next) options.q = next.toLowerCase(), i += 1;
  else if (arg === '--param' && next) options.param = next.toLowerCase(), i += 1;
  else if (arg === '--levtype' && next) options.levtype = next.toLowerCase(), i += 1;
  else if (arg === '--limit' && next) options.limit = Number(next), i += 1;
}

function printHelp() {
  console.log(`Usage:
  node scripts/summarize-index.js --file file.index [--q rain|--param tp|--levtype sfc]
  node scripts/summarize-index.js --url https://.../file.index --param 2t

The ECMWF .index files are newline-delimited JSON metadata for each GRIB message.`);
}

async function readInput() {
  if (options.file) return fs.readFile(options.file, 'utf8');
  if (options.url) {
    const response = await fetch(options.url);
    if (!response.ok) throw new Error(`HTTP ${response.status} ${response.statusText}`);
    return response.text();
  }
  printHelp();
  process.exit(1);
}

function matches(record) {
  if (options.param && String(record.param || '').toLowerCase() !== options.param) return false;
  if (options.levtype && String(record.levtype || '').toLowerCase() !== options.levtype) return false;
  if (options.q && !JSON.stringify(record).toLowerCase().includes(options.q)) return false;
  return true;
}

const text = await readInput();
const records = text
  .split(/\r?\n/)
  .filter(Boolean)
  .map((line) => JSON.parse(line))
  .filter(matches);

const grouped = new Map();
for (const record of records) {
  const key = [
    record.param || '',
    record.levtype || '',
    record.levelist || '',
    record.type || '',
    record.stream || '',
  ].join('|');
  const entry = grouped.get(key) || {
    param: record.param || '',
    levtype: record.levtype || '',
    levelist: record.levelist || '',
    type: record.type || '',
    stream: record.stream || '',
    numbers: new Set(),
    count: 0,
    bytes: 0,
  };
  if (record.number) entry.numbers.add(String(record.number));
  entry.count += 1;
  entry.bytes += Number(record._length || 0);
  grouped.set(key, entry);
}

const summary = [...grouped.values()]
  .map((entry) => ({
    ...entry,
    numbers: [...entry.numbers].sort((a, b) => Number(a) - Number(b)),
  }))
  .sort((a, b) => a.param.localeCompare(b.param) || a.levtype.localeCompare(b.levtype))
  .slice(0, options.limit);

console.log(JSON.stringify({
  total_messages_matched: records.length,
  groups_returned: summary.length,
  summary,
}, null, 2));
