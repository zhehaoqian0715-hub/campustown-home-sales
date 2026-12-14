"""Reconcile the browser's question engine against the original CSV."""
import csv
import itertools
import json
import math
import statistics
import subprocess
import sqlite3
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
with (ROOT / "data/college_town_home_sales.csv").open(newline="", encoding="utf-8-sig") as source:
    raw = list(csv.DictReader(source))
for r in raw:
    r["place"] = f'{r["city"]}, {r["state"]}'
    r["price"] = int(r["sale_price"])
    r["bedrooms"] = int(r["beds"])
    r["distance"] = float(r["miles_to_campus"]) if r["miles_to_campus"] else None
    r["days"] = ((date.fromisoformat(r["contract_date"]) - date.fromisoformat(r["list_date"])).days
                 if r["contract_date"] and r["list_date"] else None)
valid = [r for r in raw if 10_000 <= r["price"] <= 5_000_000]

# Compare every browser record with the SQLite release as well as the CSV summaries.
packed = json.loads((ROOT / "data/part2_sales.json").read_text())
assert len({r["listing_id"] for r in raw}) == len(raw) == len(packed["rows"])
with sqlite3.connect((ROOT / "data/college_town_home_sales.sqlite").as_uri() + "?mode=ro", uri=True) as db:
    source_rows = dict((row[0], list(row[1:])) for row in db.execute("""
        SELECT listing_id, city || ', ' || state, university, sale_date, sale_price, beds,
               living_area_sqft, miles_to_campus, has_basement, tax_annual_amount,
               julianday(contract_date) - julianday(list_date), latitude, longitude
        FROM home_sales
    """))
assert len(source_rows) == len(raw)
for original, browser in zip(raw, packed["rows"]):
    assert browser == source_rows[original["listing_id"]], original["listing_id"]
print(f"{len(raw):,} listings match the original SQLite fields and date differences.")


def groups(rows, field):
    ordered = sorted(rows, key=lambda row: row[field])
    return {key: list(values) for key, values in itertools.groupby(ordered, key=lambda row: row[field])}


def numbers(rows, column):
    return [r[column] for r in rows if r[column] is not None]


def same(actual, expected):
    if isinstance(expected, list):
        assert len(actual) == len(expected), (actual, expected)
        for a, e in zip(actual, expected):
            same(a, e)
    elif isinstance(expected, dict):
        assert actual.keys() >= expected.keys(), actual
        for key in expected:
            same(actual[key], expected[key])
    elif isinstance(expected, (int, float)):
        assert math.isclose(actual, expected, rel_tol=1e-10, abs_tol=1e-10), (actual, expected)
    else:
        assert actual == expected, (actual, expected)


def check_rows(actual, expected):
    assert {r["name"] for r in actual} == expected.keys()
    for row in actual:
        same(row, expected[row["name"]])


def median_groups(rows, key, metric):
    result = {}
    for name, sales in groups(rows, key).items():
        values = numbers(sales, metric)
        if values:
            result[name] = {"value": statistics.median(values), "count": len(values)}
    return result


cities = sorted(groups(raw, "place"))
campuses = sorted(groups(raw, "university"))
years = sorted({r["sale_date"][:4] for r in raw if r["sale_date"]})
q8_ranges = [[10_000,5_000_000],[200_000,500_000],[400_000,400_000],[0,20_000_000],
             [875_000.25,999_000.75],[0,9_999.99],[5_000_001,20_000_000],[300_000,200_000],
             [1_000_000,1_000_000],[10_000,10_000],[5_000_000,5_000_000],
             [400_000.01,400_001],[0,81_510_000],[10_000,25_000],[311_000,355_100]]
settings = {
    "beds": sorted({r["bedrooms"] for r in raw} | {0, 99}),
    "ranges": q8_ranges,
    "periods": list(itertools.product(cities, years)),
    "budgets": list(itertools.product(campuses, [9999, 10000, 399999, 400000, 750000.25, 5000000, 9000000], [0,1,3,5,99])),
    "explore": [
        {},
        {"place":"city:Champaign, IL","year":"2025","beds":"3","priceMin":"200000","priceMax":"400000","areaMin":"1100","areaMax":"2600","basement":"unknown"},
        {"place":"campus:Purdue University","basement":"0"},
        {"place":"city:Davis, CA","areaMin":"1200","areaMax":"2200","basement":"1"},
        {"priceMax":"9999"},
        {"basement":"unknown"},
        {"place":"city:Ann Arbor, MI","year":"2025"},
        {"areaMin":"0","areaMax":"15658"},
        {"priceMin":"400000","priceMax":"400000"},
        {"areaMin":"1500","areaMax":"1500"},
    ],
}
js = """
import fs from 'node:fs';
import * as a from './analysis.mjs';
const settings=JSON.parse(fs.readFileSync(0, 'utf8'));
const all=a.unpack(JSON.parse(fs.readFileSync('data/part2_sales.json')));
const valid=all.filter(a.validPrice);
const clear={place:'',year:'',beds:'',priceMin:'',priceMax:'',areaMin:'',areaMax:'',basement:''};
console.log(JSON.stringify({
 counts:[all.length,valid.length],
 fixed:a.fixedQuestions(all),
 q7:settings.beds.map(x=>a.q7(valid,x)),
 q8:settings.ranges.map(x=>a.q8(valid,...x)),
 q9:settings.periods.map(x=>a.q9(all,...x)),
 q10:settings.budgets.map(x=>{const {count,value}=a.q10(valid,...x);return [count,value]}),
 explore:settings.explore.map(s=>{const selected=a.filterExplore(valid,{...clear,...s});
    return [selected.length,a.median(selected.map(r=>r.price)),a.median(selected.map(r=>r.days)),a.priceBands(selected).map(b=>b.value)]}),
}));
"""
run = subprocess.run(["node", "--input-type=module", "-e", js], cwd=ROOT,
                     input=json.dumps(settings), text=True, check=True, capture_output=True)
data = json.loads(run.stdout)
same(data["counts"], [len(raw), len(valid)])
fixed = data["fixed"]
check_rows(fixed["q1"], median_groups(valid, "place", "price"))

mean_rows = {}
for name, sales in groups(raw, "place").items():
    prices = numbers(sales, "price")
    average = statistics.mean(prices)
    middle = statistics.median(prices)
    mean_rows[name] = {"mean": average, "median": middle, "gap": (average - middle) / middle}
check_rows(fixed["q2"], mean_rows)
assert fixed["q2"][0]["name"] == max(mean_rows, key=lambda name: mean_rows[name]["gap"])


def means(rows):
    return {key: statistics.mean(numbers(sales, "price")) for key, sales in groups(rows, "place").items()}


unfiltered, scoped = means(raw), means(valid)
ranks = {}
for city in cities:
    ranks[city] = {
        "raw": 1 + sum(x > unfiltered[city] for x in unfiltered.values()),
        "valid": 1 + sum(x > scoped[city] for x in scoped.values()),
        "rawMean": unfiltered[city], "validMean": scoped[city],
    }
check_rows(fixed["q3"], ranks)

percent_change = {}
tax_shares = {}
for campus, sales in groups(valid, "university").items():
    m24, m25 = (statistics.median(r["price"] for r in sales if r["sale_date"].startswith(yr)) for yr in ("2024","2025"))
    percent_change[campus] = {"p2024":m24,"p2025":m25,"value":(m25-m24)/m24}
    tax = [(float(r["tax_annual_amount"]),r["price"]) for r in sales if r["tax_annual_amount"]]
    eligible = [(amount,price) for amount,price in tax if 0 < 10*amount < price]
    total_tax, total_price = map(sum, zip(*eligible))
    tax_shares[campus] = {"value": total_tax/total_price, "taxes": total_tax, "prices": total_price}
check_rows(fixed["q4"], percent_change)
check_rows(fixed["q5"], median_groups(valid, "university", "days"))
check_rows(fixed["q6"], tax_shares)
check_rows(fixed["p1"], {
    name: {"count": len(sales), "missing": sum(r["days"] is None for r in sales),
           "correct": statistics.median(numbers(sales, "days")),
           "zero": statistics.median(r["days"] or 0 for r in sales)}
    for name, sales in groups(valid, "place").items()
})

for beds, actual in zip(settings["beds"],data["q7"]):
    check_rows(actual,median_groups([r for r in valid if r["bedrooms"] == beds],"place","price"))
for (low,high), actual in zip(settings["ranges"],data["q8"]):
    check_rows(actual,median_groups([r for r in valid if low <= r["price"] <= high],"place","days"))
for (city,year),actual in zip(settings["periods"],data["q9"]):
    dates = [r["sale_date"] for r in raw if r["place"] == city and r["sale_date"].startswith(year)]
    same(actual, [sum(int(d[5:7])==m for d in dates) for m in range(1,13)])
for (campus,budget,beds),actual in zip(settings["budgets"],data["q10"]):
    sales = [r for r in valid if r["university"] == campus and r["price"] <= budget and r["bedrooms"] >= beds]
    values = numbers(sales,"distance")
    same(actual,[len(sales),statistics.median(values) if values else None])
for setting, actual in zip(settings["explore"], data["explore"]):
    selected = valid
    if "place" in setting:
        kind, name = setting["place"].split(":", 1)
        selected = [r for r in selected if r["place" if kind=="city" else "university"] == name]
    if "year" in setting:
        selected = [r for r in selected if r["sale_date"].startswith(setting["year"])]
    if "beds" in setting:
        selected = [r for r in selected if r["bedrooms"] == int(setting["beds"])]
    if "priceMin" in setting:
        selected = [r for r in selected if r["price"] >= float(setting["priceMin"])]
    if "priceMax" in setting:
        selected = [r for r in selected if r["price"] <= float(setting["priceMax"])]
    if "areaMin" in setting:
        selected = [r for r in selected if r["living_area_sqft"] and int(setting["areaMin"]) <= int(r["living_area_sqft"]) <= int(setting["areaMax"])]
    if "basement" in setting:
        selected = [r for r in selected if r["has_basement"] == ("" if setting["basement"] == "unknown" else setting["basement"])]
    prices = numbers(selected, "price")
    durations = numbers(selected, "days")
    limits = [10000, 200000, 300000, 400000, 500000, 750000, 1000000, 5000001]
    bins = [sum(low <= p < high for p in prices) for low, high in zip(limits, limits[1:])]
    same(actual, [len(selected), statistics.median(prices) if prices else None,
                  statistics.median(durations) if durations else None, bins])

cases = len(settings["beds"]) + len(settings["ranges"]) + len(settings["periods"]) + len(settings["budgets"])
print(f"Q1–Q6: all city and campus rows reconcile. Q7–Q10: {cases} scenarios reconcile. Explore: {len(settings['explore'])} scenarios reconcile.")
