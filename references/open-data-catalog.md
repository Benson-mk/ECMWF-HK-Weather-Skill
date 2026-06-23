# ECMWF Open Data Catalog for Hong Kong

Use this reference for ECMWF open real-time forecast model data relevant to Hong Kong. Treat the live `.index` files as the final authority for fields present in a specific run.

ECMWF open data is real ECMWF operational model output, but it is not raw observation data. It contains forecast fields, ensemble products, wave products, tropical cyclone track products, and step-0/model-initial fields where available.

Primary sources:

- ECMWF open-data overview: https://www.ecmwf.int/en/forecasts/datasets/open-data
- ECMWF technical documentation: https://confluence.ecmwf.int/display/DAC/ECMWF+open+data%3A+real-time+forecasts+from+IFS+and+AIFS
- ECMWF open-data Python client: https://github.com/ecmwf/ecmwf-opendata
- Open Data Portal root: https://data.ecmwf.int/forecasts/

## Product Families

| Product | Model folder | Resolution | Stream | Type | Format | Use for Hong Kong |
|---|---|---|---|---|---|---|
| IFS deterministic atmosphere | `ifs` | `0p25` | `oper` | `fc` | GRIB2 | Main deterministic forecast fields |
| IFS deterministic wave | `ifs` | `0p25` | `wave` | `fc` | GRIB2 | Seas, swell, marine hazards |
| IFS ensemble atmosphere | `ifs` | `0p25` | `enfo` | `cf`, `pf` | GRIB2 | Uncertainty and member spread |
| IFS ensemble probabilities | `ifs` | `0p25` | `enfo` | `ep` | GRIB2 | Threshold probabilities |
| IFS ensemble wave | `ifs` | `0p25` | `waef` | `cf`, `pf`, `ep` | GRIB2 | Marine uncertainty |
| IFS TC tracks | `ifs` | `0p25` | `oper`, `enfo` | `tf` | BUFR | Tropical cyclone tracks |
| AIFS single | `aifs-single` | `0p25` | `oper`, `wave` | `fc` | GRIB2 | ML deterministic guidance |
| AIFS ensemble | `aifs-ens` | `0p25` | `enfo`, `waef` | `cf`, `pf` | GRIB2 | ML ensemble guidance |

Current IFS/AIFS folders use 4 cycles per day: `00z`, `06z`, `12z`, `18z`.

## File Naming

Portal path pattern:

```text
https://data.ecmwf.int/forecasts/{YYYYMMDD}/{HHz}/{model}/{resolution}/{stream}/{YYYYMMDD}{HH}0000-{step}h-{stream}-{type}.{format}
```

Example deterministic IFS:

```text
https://data.ecmwf.int/forecasts/20260622/00z/ifs/0p25/oper/20260622000000-24h-oper-fc.grib2
https://data.ecmwf.int/forecasts/20260622/00z/ifs/0p25/oper/20260622000000-24h-oper-fc.index
```

Example AIFS ensemble perturbed member file:

```text
https://data.ecmwf.int/forecasts/20260622/00z/aifs-ens/0p25/enfo/20260622000000-24h-enfo-pf.grib2
```

The portal supports JSON directory listings when requested with:

```bash
curl -H 'Accept: application/json' https://data.ecmwf.int/forecasts/20260622/00z/ifs/0p25/
```

## Streams and Types

| Stream | Meaning | Common types |
|---|---|---|
| `oper` | Deterministic atmospheric data | `fc`, `tf` |
| `wave` | Deterministic wave data | `fc` |
| `enfo` | Ensemble atmospheric data | `cf`, `pf`, `ep`, `tf` |
| `waef` | Ensemble wave data | `cf`, `pf`, `ep` |

Type meanings:

- `fc`: deterministic forecast product.
- `cf`: ensemble control forecast product.
- `pf`: ensemble perturbed forecast products.
- `ep`: ensemble probability products.
- `tf`: tropical cyclone tracks in BUFR.

## Current Stream Caution

After IFS Cycle 50r1, ECMWF open data uses `oper` for 06/18 UTC atmospheric files and `wave` for 06/18 UTC wave files. Older docs or old mirrored files may mention `scda` or `scwv`; do not use those streams for current requests.

## Recommended Hong Kong Parameter Bundles

### Basic Weather Fields

Use for ordinary local weather:

```text
2t, 2d, 10u, 10v, tp, msl, tcc
```

Meaning:

- `2t`: 2 m temperature.
- `2d`: 2 m dewpoint temperature.
- `10u`, `10v`: 10 m wind components.
- `tp`: total precipitation.
- `msl`: mean sea-level pressure.
- `tcc`: total cloud cover.

### Rain and Thunderstorms

```text
tp, cp, tprate, ptype, mucape, tcwv, tcw, tcc, lcc, mcc, hcc
```

Use for 0-6 hour environmental support. ECMWF can show background instability, moisture transport, pressure patterns and likely rain bands, but exact convective placement is low-confidence at global-model scale.

### Wind Hazard

```text
10u, 10v, 100u, 100v, 10fg, msl, sp
```

Use for monsoon surges, squalls, tropical-cyclone outer rainbands and hilltop/coastal wind risk. `10fg` is 10 m wind gust where available.

### Marine and Waves

Use wave streams (`wave`, `waef`) with:

```text
swh, mwd, mwp, pp1d, mp2
```

Combine with `10u`, `10v`, and `msl` from atmospheric products.

### Upper-Air Diagnostics

Pressure-level fields:

```text
z, gh, t, u, v, w, q, r
```

Common open-data pressure levels:

```text
1000, 925, 850, 700, 600, 500, 400, 300, 250, 200, 150, 100, 50, 10 hPa
```

Use for 850 hPa moisture/wind, 700/500 hPa lift, 500 hPa troughs, 200/250 hPa outflow and TC steering.

### Ensemble Probabilities

Useful threshold parameters include precipitation, gust, wave and temperature probabilities. Exact parameter availability can change, so inspect the `.index` file for the chosen run. Search the catalog:

```bash
node scripts/lookup.js --category probability
```

## Python Client Pattern

Use the official client when available:

```python
from ecmwf.opendata import Client

client = Client(source="ecmwf", model="ifs")
client.retrieve(
    date="20260622",
    time="00",
    stream="oper",
    type="fc",
    step=[24],
    param=["2t", "2d", "10u", "10v", "tp", "msl"],
    target="hk-ifs.grib2",
)
```

For AIFS atmosphere:

```python
client = Client(source="ecmwf", model="aifs-single")
```

For AIFS wave, keep the same model but use `stream="wave"`.

For AIFS ensemble perturbed members:

```python
client = Client(source="ecmwf", model="aifs-ens")
client.retrieve(date="20260622", time="00", stream="enfo", type="pf", step=[24], param=["2t", "tp"], target="hk-aifs-ens.grib2")
```

## Index Workflow

Every GRIB2 file has a nearby `.index` file with newline-delimited JSON metadata. It includes fields such as `param`, `levtype`, `levelist`, `number`, `_offset`, and `_length`.

Use the index to:

- Confirm available parameters.
- Select only fields needed for Hong Kong.
- Use HTTP byte ranges for efficient download if not using `ecmwf-opendata`.
- Avoid downloading full ensemble files before checking field availability.

Example:

```bash
node scripts/summarize-index.js --url https://data.ecmwf.int/forecasts/20260622/00z/ifs/0p25/oper/20260622000000-24h-oper-fc.index --q cape
```
