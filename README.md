# Campus Comps

[Explore the live site](https://zhehaoqian0715-hub.github.io/campustown-home-sales/)

What does a home cost near campus, how quickly does it go under contract, and how much does location change what a buyer can afford? Campus Comps compares 35,442 recorded sales across 18 cities and 11 campus areas.

The [market study](https://zhehaoqian0715-hub.github.io/campustown-home-sales/#research) starts with six comparisons of price, ranking, market speed and property tax. The next four questions let you set the bedroom count, price range, city and year, or campus and budget. Each chart sits alongside its written answer.

## Two comparisons to try

- [Set the UIUC budget to $400,000](https://zhehaoqian0715-hub.github.io/campustown-home-sales/?question-budget=400000&question-minbeds=3#q10). Lower it by one dollar to see the effect of including sales exactly at the limit.
- [Start in Champaign](https://zhehaoqian0715-hub.github.io/campustown-home-sales/?place=city%3AChampaign%2C+IL#explore). Pick another map point to change the sales count, price distribution and sortable table. Copy the view to share your filters or export the table as CSV. The side-by-side comparison uses each place’s full price-qualified history.

The [Insights](https://zhehaoqian0715-hub.github.io/campustown-home-sales/#insights) section shows how missing dates change the apparent speed of a market and explains the process of building and checking the site.

## Data and calculations

The source is the *College-town home sales dataset*, version 1.0 (2026), University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. Data collected March 2026. See the [data description](docs/data_description_sheet.md) and [Data and methods](https://zhehaoqian0715-hub.github.io/campustown-home-sales/#method).

Most comparisons include prices from $10,000 through $5,000,000. Q2, the unfiltered ranking in Q3 and the monthly counts in Q9 have different scopes. Days on market require a listing and contract date. The first and last calendar years cover partial periods.

## How it works

The site runs on GitHub Pages with HTML, CSS, JavaScript modules and local data. I used OpenAI Codex locally to implement my design choices, build the analysis and test the results. The [collaboration log](AGENT_LOG.md) records the work and review process. The map uses [World GeoJSON](https://github.com/johan/world.geo.json) and city medians from the sales records.

To regenerate the browser file and check the calculations with Python 3 and Node.js 20 or newer, run these commands from the project root.

```sh
python3 scripts/build_sales.py
python3 scripts/verify_part2.py
```

The verifier matches each browser record to the supplied SQLite data using the original listing ID. It then checks the JavaScript results against independent CSV calculations for all fixed questions, the missing-date analysis, the four interactive questions and the filtered price chart.
