"""Pack fields needed by the browser while preserving every listing row."""
import csv
import json
from datetime import date
from pathlib import Path

root = Path(__file__).resolve().parents[1]
source = root / "data/college_town_home_sales.csv"
fields = [
    "city", "university", "sale_date", "sale_price", "beds", "living_area_sqft",
    "miles_to_campus", "has_basement", "tax_annual_amount", "days_on_market",
    "latitude", "longitude",
]


def number(value):
    return float(value) if value else None


with source.open(newline="", encoding="utf-8-sig") as file:
    listings = list(csv.DictReader(file))
assert len({r["listing_id"] for r in listings}) == len(listings)

rows = []
for listing in listings:
    listed, contracted = listing["list_date"], listing["contract_date"]
    days = (date.fromisoformat(contracted) - date.fromisoformat(listed)).days if listed and contracted else None
    rows.append([
        f'{listing["city"]}, {listing["state"]}', listing["university"],
        listing["sale_date"] or None, *[number(listing[k]) for k in fields[3:9]],
        days, number(listing["latitude"]), number(listing["longitude"]),
    ])

(root / "data/part2_sales.json").write_text(
    json.dumps({"fields": fields, "rows": rows}, separators=(",", ":")) + "\n",
    encoding="utf-8",
)
