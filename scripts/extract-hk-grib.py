#!/usr/bin/env python3
import argparse
import json
import sys
from pathlib import Path

BOXES = {
    "hk-core": {"north": 22.7, "west": 113.7, "south": 21.8, "east": 114.7},
    "hk-wide": {"north": 23.2, "west": 113.0, "south": 21.3, "east": 115.4},
    "south-china-coast": {"north": 24.5, "west": 111.0, "south": 20.0, "east": 117.5},
}


def parse_args():
    parser = argparse.ArgumentParser(description="Extract Hong Kong point or bbox data from ECMWF GRIB with xarray/cfgrib.")
    parser.add_argument("input", help="Input GRIB/GRIB2 file")
    parser.add_argument("--bbox", default="hk-core", help="Named bbox or north,west,south,east")
    parser.add_argument("--point", help="Point lat,lon. If set, nearest grid point is returned.")
    parser.add_argument("--backend-key", action="append", default=[], help="cfgrib filter key=value, e.g. levtype=sfc")
    parser.add_argument("--output", required=True, help="Output file path")
    parser.add_argument("--format", choices=["csv", "json", "netcdf"], help="Output format. Defaults from output suffix.")
    return parser.parse_args()


def parse_bbox(value):
    if value in BOXES:
        return BOXES[value]
    parts = [float(part.strip()) for part in value.split(",")]
    if len(parts) != 4:
        raise ValueError("--bbox must be a named box or north,west,south,east")
    return {"north": parts[0], "west": parts[1], "south": parts[2], "east": parts[3]}


def parse_backend_keys(items):
    result = {}
    for item in items:
        if "=" not in item:
            raise ValueError(f"Invalid --backend-key '{item}', expected key=value")
        key, value = item.split("=", 1)
        result[key.strip()] = value.strip()
    return result


def coord_name(ds, candidates):
    for name in candidates:
        if name in ds.coords:
            return name
    raise KeyError(f"Could not find coordinate from {candidates}")


def normalize_lon(ds, lon_name, value):
    lon_max = float(ds[lon_name].max())
    if lon_max > 180 and value < 0:
        return value + 360
    return value


def subset_bbox(ds, bbox):
    lat_name = coord_name(ds, ["latitude", "lat"])
    lon_name = coord_name(ds, ["longitude", "lon"])
    west = normalize_lon(ds, lon_name, bbox["west"])
    east = normalize_lon(ds, lon_name, bbox["east"])
    lat_values = ds[lat_name].values
    if lat_values[0] > lat_values[-1]:
        lat_slice = slice(bbox["north"], bbox["south"])
    else:
        lat_slice = slice(bbox["south"], bbox["north"])
    lon_slice = slice(west, east)
    return ds.sel({lat_name: lat_slice, lon_name: lon_slice})


def subset_point(ds, value):
    lat, lon = [float(part.strip()) for part in value.split(",")]
    lat_name = coord_name(ds, ["latitude", "lat"])
    lon_name = coord_name(ds, ["longitude", "lon"])
    lon = normalize_lon(ds, lon_name, lon)
    return ds.sel({lat_name: lat, lon_name: lon}, method="nearest")


def infer_format(path, explicit):
    if explicit:
        return explicit
    suffix = Path(path).suffix.lower()
    if suffix in [".nc", ".netcdf"]:
        return "netcdf"
    if suffix == ".json":
        return "json"
    return "csv"


def to_flat_frame(ds):
    try:
        return ds.to_dataframe().reset_index()
    except ValueError as exc:
        if "0-dimensional object" not in str(exc):
            raise
        import pandas as pd

        row = {}
        for name in ds.coords:
            value = ds[name]
            if value.shape == ():
                row[name] = value.item()
        for name in ds.data_vars:
            value = ds[name]
            if value.shape == ():
                row[name] = value.item()
        return pd.DataFrame([row])


def main():
    args = parse_args()
    try:
        import xarray as xr
    except ImportError:
        print("Missing dependency: install xarray, cfgrib, eccodes and pandas.", file=sys.stderr)
        return 2

    backend_kwargs = {"indexpath": ""}
    filter_keys = parse_backend_keys(args.backend_key)
    if filter_keys:
        backend_kwargs["filter_by_keys"] = filter_keys

    try:
        ds = xr.open_dataset(args.input, engine="cfgrib", backend_kwargs=backend_kwargs)
    except Exception as exc:
        print(f"Could not open GRIB with cfgrib: {exc}", file=sys.stderr)
        print("Try adding --backend-key levtype=sfc or another filter shown by grib_ls/index metadata.", file=sys.stderr)
        return 2

    if args.point:
        out = subset_point(ds, args.point)
    else:
        out = subset_bbox(ds, parse_bbox(args.bbox))

    output_format = infer_format(args.output, args.format)
    if output_format == "netcdf":
        out.to_netcdf(args.output)
    else:
        frame = to_flat_frame(out)
        if output_format == "json":
            Path(args.output).write_text(frame.to_json(orient="records", date_format="iso"), encoding="utf8")
        else:
            frame.to_csv(args.output, index=False)

    metadata = {
        "input": args.input,
        "output": args.output,
        "format": output_format,
        "dims": dict(out.sizes),
        "variables": list(out.data_vars),
    }
    print(json.dumps(metadata, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
