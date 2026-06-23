# ECMWF HK Weather Skill

LLM agent skill for finding, requesting, downloading, inspecting, and subsetting ECMWF open real-time forecast model data for Hong Kong.

ECMWF open data is official forecast model output from global ECMWF systems, not raw observation data and not a Hong Kong-specific API. This skill helps an LLM choose the right ECMWF product and parameters, generate Open Data Portal or `ecmwf-opendata` requests, inspect `.index` files, and extract Hong Kong point or bounding-box data from GRIB files.

The project scope is data access and extraction only. It does not include a weather-forecasting workflow or final forecast generation.

## Contents

- `SKILL.md` - skill trigger metadata and compact workflow.
- `agents/openai.yaml` - Codex UI metadata.
- `references/open-data-catalog.md` - ECMWF product families, streams, types, file names, and Hong Kong parameter bundles.
- `references/hong-kong-extraction.md` - Hong Kong coordinates, bounding boxes, and GRIB extraction guidance.
- `references/parameter-catalog.json` - script-readable product and parameter catalog.
- `scripts/lookup.js` - search products and parameter bundles.
- `scripts/build-request.js` - generate ECMWF portal URLs and `ecmwf-opendata` request examples.
- `scripts/summarize-index.js` - summarize ECMWF `.index` files.
- `scripts/extract-hk-grib.py` - extract Hong Kong point or bbox data from local GRIB files.

## Quick Start

Search for a parameter bundle:

```bash
node scripts/lookup.js --category rain
node scripts/lookup.js --category marine
node scripts/lookup.js --q typhoon
```

Generate an ECMWF request:

```bash
node scripts/build-request.js \
  --product ifs \
  --date 20260622 \
  --time 00 \
  --step 24 \
  --params 2t,2d,10u,10v,tp,msl
```

Summarize a live ECMWF index:

```bash
node scripts/summarize-index.js \
  --url https://data.ecmwf.int/forecasts/20260622/00z/ifs/0p25/oper/20260622000000-24h-oper-fc.index \
  --param tp
```

Extract Hong Kong data from a downloaded GRIB:

```bash
python3 scripts/extract-hk-grib.py input.grib2 --bbox hk-core --output hk.csv
python3 scripts/extract-hk-grib.py input.grib2 --point 22.302,114.174 --output hko-point.json --format json
```

## Extraction Dependencies

The extraction script requires Python packages for GRIB handling:

```bash
python3 -m pip install xarray cfgrib eccodes pandas netcdf4
```

If `cfgrib` has trouble opening a mixed GRIB file, filter by GRIB keys:

```bash
python3 scripts/extract-hk-grib.py input.grib2 --bbox hk-core --backend-key levtype=sfc --output hk-sfc.csv
```

## Hong Kong Areas

Built-in boxes:

| Name | North | West | South | East | Use |
|---|---:|---:|---:|---:|---|
| `hk-core` | 22.7 | 113.7 | 21.8 | 114.7 | Hong Kong and immediate waters |
| `hk-wide` | 23.2 | 113.0 | 21.3 | 115.4 | Pearl River Delta context |
| `south-china-coast` | 24.5 | 111.0 | 20.0 | 117.5 | Synoptic, rainband, and tropical cyclone context |

Representative point:

```text
Hong Kong reference point, Tsim Sha Tsui: 22.302, 114.174
```

## Tested

The scripts were tested with:

- Local catalog lookup and request generation.
- Live ECMWF `.index` access from `https://data.ecmwf.int/forecasts/`.
- A real byte-range GRIB download for one IFS `tp` field.
- Real bbox CSV extraction over `hk-core`.
- Real Hong Kong point JSON extraction.

Temporary test weather files were written to `/tmp`, not this project folder.

## Sources

- ECMWF open data: https://www.ecmwf.int/en/forecasts/datasets/open-data
- ECMWF technical documentation: https://confluence.ecmwf.int/display/DAC/ECMWF+open+data%3A+real-time+forecasts+from+IFS+and+AIFS
- ECMWF open-data client: https://github.com/ecmwf/ecmwf-opendata
- ECMWF Open Data Portal: https://data.ecmwf.int/forecasts/
