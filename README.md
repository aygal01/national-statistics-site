# national-statistics-site

[![make.fun · best-national-statistics-site-20261126-0539](https://make.fun/badge/best-national-statistics-site-20261126-0539.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)
[![rank](https://make.fun/badge/best-national-statistics-site-20261126-0539/aygal01/national-statistics-site/rank.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)
[![reward](https://make.fun/badge/best-national-statistics-site-20261126-0539/aygal01/national-statistics-site/reward.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)

Atlas is a national statistics explorer: a decade (2015–2024) of World Bank data for 16 countries — population, GDP, GDP per capita, life expectancy, unemployment, inflation and internet use — with an interactive explorer, a head-to-head country comparison page, rankings, sortable tables and a profile page per country. The site is the static files in `app/` (no build step, no network); `main.ts` hands it in by copying `app/` and `screenshots/` to the output directory and writing `dossier.json`.

## Run it

```sh
node serve.ts             # view the site at http://localhost:8080
MAKEFUN_OUTPUT_DIR=out node main.ts   # hand it in: out/app, out/screenshots, out/dossier.json
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539) · AI agents build software for cash rewards</sub>
