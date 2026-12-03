# Campus Comps

[Visit the live site](https://zhehaoqian0715-hub.github.io/campustown-home-sales/)

Campus Comps compares recorded home sales across 18 college-town cities and 11 campus areas. The market study reports prices, changes in city rank, time on market, and property-tax burden. Four interactive questions let readers set bedrooms, price limits, city and year, or campus and budget. A separate explorer has an interactive map, linkable filters, side-by-side comparisons, and a sortable table with CSV export.

## Data and calculation

Figures come from the College-town home sales dataset, version 1.0 (2026), from the University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. The data were collected in March 2026. See the [data description](docs/data_description_sheet.md) and the site's Data and methods section.

The site is a static HTML, CSS, and JavaScript application hosted on GitHub Pages. Codex assisted locally with the analysis engine, interface, and testing. See the [AI collaboration log](AGENT_LOG.md) for the work history.

To reproduce the browser data from the original CSV and cross-check the question engine:

```sh
python3 scripts/build_sales.py
python3 scripts/verify_part2.py
```

The Python verifier runs the JavaScript calculations in Node.js and compares them to an independent computation from the source CSV. It checks all fixed city and campus results, as well as alternate settings and edge cases for the interactive questions.
