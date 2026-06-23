---
name: ecmwf-hk-weather
description: Find, request, download, inspect, and subset ECMWF open real-time forecast model data for Hong Kong from IFS and AIFS. Use when asked for ECMWF open-data URLs, MARS or ecmwf-opendata parameters, Hong Kong bounding boxes or point extraction, GRIB or BUFR index handling, rain, wind, wave, tropical cyclone, pressure-level, ensemble, or AIFS forecast data fields for Hong Kong.
---

# ECMWF HK Weather

Use this skill to get ECMWF open data relevant to Hong Kong. ECMWF open data is official forecast model output from global ECMWF systems, not raw observation data and not a Hong Kong-specific API. Select the forecast data fields first, then subset to Hong Kong or the surrounding South China coast.

This skill retrieves and extracts ECMWF data only. It does not provide a weather-forecasting workflow or create a final forecast narrative.

## Quick Workflow

1. Decide the product family:
   - `ifs`: IFS deterministic atmospheric data.
   - `ifs-wave`: IFS deterministic wave data.
   - `ens`: IFS ensemble control/perturbed atmospheric data.
   - `ens-prob`: IFS ensemble probability products.
   - `ens-wave`: IFS ensemble wave data.
   - `tc-track-hres` or `tc-track-ens`: tropical cyclone tracks in BUFR.
   - `aifs-single`: AIFS deterministic ML data.
   - `aifs-wave`: AIFS deterministic ML wave data.
   - `aifs-ens`: AIFS ensemble ML data.
   - `aifs-ens-wave`: AIFS ensemble ML wave data.
2. Run `node scripts/lookup.js --q "<topic>"` for parameter bundles and suggested fields.
3. Read `references/open-data-catalog.md` for product, stream, type, step, and parameter details.
4. Use `node scripts/build-request.js --product <family> --date YYYYMMDD --time HH --step N --params <codes>` to generate portal URLs and `ecmwf-opendata` examples.
5. Use `.index` files to discover exactly which fields are present for a run; summarize them with `node scripts/summarize-index.js --url <index-url>`.
6. For Hong Kong extraction, read `references/hong-kong-extraction.md` and use `scripts/extract-hk-grib.py` after downloading GRIB fields.

## Access Rules

- Prefer the ECMWF Open Data Portal and the `ecmwf-opendata` Python client for downloads.
- Use UTC dates and cycles. Hong Kong time is UTC+8.
- After IFS Cycle 50r1, use `oper` for 06/18 UTC atmospheric files and `wave` for 06/18 UTC wave files; do not use old `scda` or `scwv` streams for current data.
- For AIFS, use model folders `aifs-single` and `aifs-ens`. `aifs-single` uses `oper` and `wave`; `aifs-ens` uses `enfo` and `waef`.
- Do not assume spatial subsetting is available at request time. If unsure, download selected fields with byte-range/index support or `ecmwf-opendata`, then subset locally to Hong Kong.
- Keep the scope to ECMWF data discovery, request generation, download/index inspection, and Hong Kong extraction only.

## Helper Scripts

```bash
node scripts/lookup.js --q rain
node scripts/lookup.js --category marine
node scripts/build-request.js --product ifs --date 20260622 --time 00 --step 24 --params 2t,2d,10u,10v,tp,msl
node scripts/build-request.js --product aifs-ens --date 20260622 --time 00 --step 24 --type pf --params 2t,tp,10u,10v
node scripts/summarize-index.js --url https://data.ecmwf.int/forecasts/20260622/00z/ifs/0p25/oper/20260622000000-24h-oper-fc.index --q tp
python3 scripts/extract-hk-grib.py input.grib2 --bbox hk-core --output hk.csv
```

## References

- Read `references/open-data-catalog.md` for current open-data products, streams, file naming, and parameter groups.
- Read `references/hong-kong-extraction.md` for Hong Kong coordinates, bounding boxes, point extraction, and GRIB handling.
- Use `references/parameter-catalog.json` for programmatic lookup and script-backed search.
