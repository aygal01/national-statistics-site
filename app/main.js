// Atlas entrypoint — hash router and page interactions.
//
// Routes: #/ is the home page, #/country/USA (and friends) is a
// country profile, #/compare is the head-to-head page, and
// #/rankings, #/table and #/sources are the home page scrolled to
// that section. After every render the page's controls are wired
// up again.

import { COUNTRIES, FIRST_YEAR, LAST_YEAR } from "./data.js";
import { colorFor, compareChart, lineChart } from "./charts.js";
import { renderCompare, renderCountry, renderHome } from "./views.js";
import {
  changePct, countryByCode, fmtChange, fmtValue, indicatorById,
  latest, rankOf, seriesOf,
} from "./stats.js";

const view = document.getElementById("view");

// --- Explorer (home page) ---------------------------------------------------

function wireExplorer() {
  const select = document.getElementById("explorer-country");
  const chartBox = document.getElementById("explorer-chart");
  const valueBox = document.getElementById("explorer-value");
  const changeBox = document.getElementById("explorer-change");
  const rankBox = document.getElementById("explorer-rank");
  const blurbBox = document.getElementById("explorer-blurb");
  if (!select || !chartBox) return;
  let currentIndicator = "gdp";

  function render() {
    const country = countryByCode(select.value) || COUNTRIES[0];
    const ind = indicatorById(currentIndicator);
    const series = seriesOf(country, ind.id);
    chartBox.innerHTML = lineChart(series, {
      color: colorFor(country.code),
      label: country.name + " " + ind.label + " " + FIRST_YEAR + "–" + LAST_YEAR,
      decimals: ind.decimals,
    });
    valueBox.textContent = fmtValue(ind, latest(series)) + " (" + LAST_YEAR + ")";
    const pct = changePct(series);
    const isPctUnit = ind.id === "unemp" || ind.id === "infl" || ind.id === "net";
    let changeText;
    let changeDir = 0;
    if (isPctUnit) {
      const first = series.find((v) => v !== null && v !== undefined);
      const last = latest(series);
      if (first === undefined || last === null) {
        changeText = "—";
      } else {
        const pp = last - first;
        const sign = pp > 0 ? "+" : pp < 0 ? "−" : "";
        changeText = sign + Math.abs(pp).toFixed(1) + " pts since " + FIRST_YEAR;
        changeDir = pp;
      }
    } else {
      changeText = pct === null ? "—" : fmtChange(pct) + " since " + FIRST_YEAR;
      changeDir = pct === null ? 0 : pct;
    }
    changeBox.textContent = changeText;
    changeBox.className = "delta " + (changeDir === 0
      ? "flat"
      : ind.goodWhen === "low"
        ? changeDir < 0 ? "rise" : "fall"
        : ind.goodWhen === "high"
          ? changeDir > 0 ? "rise" : "fall"
          : "flat");
    rankBox.textContent = "Rank #" + rankOf(country, ind.id) + " of " + COUNTRIES.length + " countries";
    blurbBox.textContent = ind.blurb + " Source: World Bank, " + ind.wbCode + " (" + ind.wbName + ").";
  }

  document.querySelectorAll("#explorer .pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      currentIndicator = pill.getAttribute("data-indicator");
      document.querySelectorAll("#explorer .pill").forEach((p) =>
        p.setAttribute("aria-pressed", p === pill ? "true" : "false"));
      render();
    });
  });
  select.addEventListener("change", render);
}

// --- Country table (home page) ----------------------------------------------

function wireTable() {
  const table = document.getElementById("country-table");
  if (!table) return;
  const tbody = table.querySelector("tbody");
  const rows = [...tbody.querySelectorAll("tr")];
  let sortKey = "gdp";
  let sortDir = -1;

  function numOf(row, key) {
    const cell = row.querySelector("[data-" + key + "]");
    return cell ? parseFloat(cell.getAttribute("data-" + key)) : NaN;
  }

  function sortRows(key) {
    if (sortKey === key) {
      sortDir = -sortDir;
    } else {
      sortKey = key;
      sortDir = -1;
    }
    rows.sort((a, b) => {
      if (key === "name") {
        const na = a.querySelector("td").textContent.trim();
        const nb = b.querySelector("td").textContent.trim();
        return na.localeCompare(nb) * -sortDir;
      }
      const va = numOf(a, key);
      const vb = numOf(b, key);
      if (Number.isNaN(va) && Number.isNaN(vb)) return 0;
      if (Number.isNaN(va)) return 1;
      if (Number.isNaN(vb)) return -1;
      return (va - vb) * sortDir;
    });
    rows.forEach((r) => tbody.appendChild(r));
    table.querySelectorAll("th.sortable").forEach((th) => {
      th.textContent = th.textContent.replace(/ [▲▼]$/, "");
      if (th.getAttribute("data-sort") === key) {
        th.textContent += sortDir === -1 ? " ▼" : " ▲";
      }
    });
  }

  table.querySelectorAll("th.sortable").forEach((th) => {
    th.addEventListener("click", () => sortRows(th.getAttribute("data-sort")));
  });
  const search = document.getElementById("country-search");
  if (search) {
    search.addEventListener("input", () => {
      const q = search.value.trim().toLowerCase();
      rows.forEach((r) => {
        r.style.display = r.textContent.toLowerCase().includes(q) ? "" : "none";
      });
    });
  }
}

// --- Compare page -----------------------------------------------------------

function wireCompare() {
  const selectA = document.getElementById("compare-a");
  const selectB = document.getElementById("compare-b");
  const chartBox = document.getElementById("compare-chart");
  if (!selectA || !selectB || !chartBox) return;
  let currentIndicator = "gdp";

  function render() {
    const a = countryByCode(selectA.value) || COUNTRIES[0];
    const b = countryByCode(selectB.value) || COUNTRIES[1];
    const ind = indicatorById(currentIndicator);
    chartBox.innerHTML = compareChart(seriesOf(a, ind.id), seriesOf(b, ind.id), {
      colorA: colorFor(a.code),
      colorB: colorFor(b.code),
      label: a.name + " vs " + b.name + " — " + ind.label,
      decimals: ind.decimals,
    });
    document.getElementById("compare-value-a").textContent = fmtValue(ind, latest(seriesOf(a, ind.id)));
    document.getElementById("compare-value-b").textContent = fmtValue(ind, latest(seriesOf(b, ind.id)));
  }

  document.querySelectorAll("#compare-pills .pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      currentIndicator = pill.getAttribute("data-indicator");
      document.querySelectorAll("#compare-pills .pill").forEach((p) =>
        p.setAttribute("aria-pressed", p === pill ? "true" : "false"));
      render();
    });
  });
  selectA.addEventListener("change", render);
  selectB.addEventListener("change", render);
}

// --- Router -----------------------------------------------------------------

function route() {
  const hash = window.location.hash || "#/";
  const countryMatch = hash.match(/^#\/country\/([A-Z]{3})$/);
  if (countryMatch) {
    const country = countryByCode(countryMatch[1]);
    if (country) {
      document.title = country.name + " — Atlas National Statistics";
      view.innerHTML = renderCountry(country);
      window.scrollTo(0, 0);
      return;
    }
  }
  if (hash === "#/compare") {
    document.title = "Compare countries — Atlas National Statistics";
    view.innerHTML = renderCompare("USA", "CHN", "gdp");
    wireCompare();
    window.scrollTo(0, 0);
    return;
  }
  document.title = "Atlas — National Statistics Explorer";
  view.innerHTML = renderHome();
  wireExplorer();
  wireTable();
  const anchor = hash.replace(/^#\//, "");
  if (anchor && anchor !== "") {
    const el = document.getElementById(anchor);
    if (el) el.scrollIntoView();
  } else {
    window.scrollTo(0, 0);
  }
}

window.addEventListener("hashchange", route);
route();
