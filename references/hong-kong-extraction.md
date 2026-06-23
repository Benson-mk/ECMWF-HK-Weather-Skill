# Hong Kong Extraction Guide

ECMWF open data is global forecast model output. For Hong Kong, select meteorological forecast fields first, then subset by point or bounding box.

## Coordinates

Representative points:

| Name | Latitude | Longitude |
|---|---:|---:|
| Hong Kong reference point, Tsim Sha Tsui | 22.302 | 114.174 |
| Hong Kong centroid | 22.32 | 114.17 |

Recommended boxes:

| Box | North | West | South | East | Use |
|---|---:|---:|---:|---:|---|
| `hk-core` | 22.7 | 113.7 | 21.8 | 114.7 | Hong Kong and immediate waters |
| `hk-wide` | 23.2 | 113.0 | 21.3 | 115.4 | Pearl River Delta context |
| `south-china-coast` | 24.5 | 111.0 | 20.0 | 117.5 | Synoptic/rainband/TC context |

Because ECMWF open data is 0.25 deg, a single point can miss coastal gradients and convection. For rain and wind, prefer `hk-wide` or `south-china-coast`, then summarize values over Hong Kong.

## Longitude Handling

ECMWF GRIB longitude is often 0..360. Hong Kong longitudes are already positive east longitudes, so 113.7 to 114.7 works both in -180..180 and 0..360 grids. If using western longitudes elsewhere, convert them to 0..360 before selecting.

## Local Subsetting

Download only necessary fields, then extract:

```bash
python3 scripts/extract-hk-grib.py hk-ifs.grib2 --bbox hk-core --output hk.csv
python3 scripts/extract-hk-grib.py hk-ifs.grib2 --point 22.302,114.174 --output hko-point.json --format json
python3 scripts/extract-hk-grib.py hk-ifs.grib2 --bbox south-china-coast --output hk.nc --format netcdf
```

The script uses `xarray` plus `cfgrib`, which requires ECMWF ecCodes.

Typical install pattern:

```bash
python3 -m pip install xarray cfgrib eccodes pandas netcdf4
```

If `cfgrib` reports mixed levels or message conflicts, open separate files or filter by GRIB keys:

```bash
python3 scripts/extract-hk-grib.py hk-ifs.grib2 --bbox hk-core --backend-key levtype=sfc --output hk-sfc.csv
python3 scripts/extract-hk-grib.py hk-ifs.grib2 --bbox hk-wide --backend-key levtype=pl --backend-key levelist=850 --output hk-850.csv
```

## What to Return to Users

When answering a user who asks for Hong Kong ECMWF data, include:

- Product family, model, stream, type, step, and parameter list.
- Direct portal URL or `ecmwf-opendata` request.
- Hong Kong point or bounding box used.
- Data cycle in UTC and Hong Kong time.
- Units and accumulation period, especially for precipitation.
- A note that ECMWF data is global forecast model output and the selected Hong Kong subset is derived from that global grid.

## Suggested Hong Kong Summaries

For a bbox, compute:

- Point nearest the Hong Kong reference point.
- Domain min/mean/max for `2t`, `10 m` wind speed, gust and precipitation.
- Rain maxima over `hk-core` and `hk-wide`.
- MSLP minima for tropical cyclone or low-pressure cases.
- Wave maxima over nearby waters when using wave products.

For accumulations like `tp`, be explicit about whether the field is accumulated from data start time or over a period. If uncertain, inspect GRIB metadata with `grib_ls`, `cfgrib`, or the `.index` file.
