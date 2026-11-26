// Atlas views — the home page, the country profile page and the
// compare page, rendered as HTML strings into #view. Every link is
// a hash route (#/ or #/country/USA) so the whole site works from
// static files with no server logic.

import { COUNTRIES, FIRST_YEAR, INDICATORS, LAST_YEAR, YEARS } from "./data.js";
import { barChart, colorFor, compareChart, lineChart, spark } from "./charts.js";
import {
  biggestMover, changePct, countryByCode, deltaText, esc, fmtChange,
  fmtNum, fmtValue, indicatorById, latest, rankOf, seriesOf, sortedBy,
} from "./stats.js";

function glanceCard(country, id, note) {
  const ind = indicatorById(id);
  const series = seriesOf(country, id);
  const v = latest(series);
  const [delta, cls] = deltaText(ind, series);
  return '<div class="panel"><h3>' + esc(ind.label) + ' <span class="unit">· ' + esc(ind.unit) + "</h3>"
    + '<div class="headline">' + fmtValue(ind, v) + "</div>"
    + '<div class="muted">' + esc(country.name) + " — " + note + "</div>"
    + '<div class="delta ' + cls + '">' + delta + "</div></div>";
}

function rankPanel(id, title) {
  const ind = indicatorById(id);
  return '<div class="panel"><h3>' + esc(title) + ' <span class="unit">· ' + LAST_YEAR + " · " + esc(ind.unit) + "</span></h3>"
    + barChart(id, 5)
    + '<p class="note">Top 5 of ' + COUNTRIES.length + " countries. Click a country to open its profile.</p></div>";
}

function countryOptions(selected) {
  return COUNTRIES.map((c) =>
    '<option value="' + c.code + '"' + (c.code === selected ? " selected" : "") + ">" + esc(c.name) + "</option>",
  ).join("\n");
}

function indicatorPills(selected) {
  return INDICATORS.map((ind) =>
    '<button type="button" class="pill" data-indicator="' + ind.id + '" aria-pressed="' + (ind.id === selected ? "true" : "false") + '">' + esc(ind.short) + "</button>",
  ).join("\n");
}

export function renderHome() {
  const totalPoints = COUNTRIES.length * INDICATORS.length * YEARS.length;
  const byPop = sortedBy("pop")[0];
  const byGdp = sortedBy("gdp")[0];
  const byLife = sortedBy("life")[0];
  const byNet = sortedBy("net")[0];
  const first = COUNTRIES[0];
  const firstInd = indicatorById("gdp");

  const tableRows = COUNTRIES.map((c) => {
    const cells = INDICATORS.map((ind) => {
      const series = seriesOf(c, ind.id);
      const v = latest(series);
      const dataAttr = v === null ? "" : ' data-' + ind.id + '="' + v + '"';
      return "<td" + dataAttr + ">" + fmtValue(ind, v) + spark(series, colorFor(c.code)) + "</td>";
    }).join("");
    return '<tr><td><a href="#/country/' + c.code + '"><strong>' + esc(c.name) + "</strong></a><br><span class=\"muted small\">" + esc(c.region) + "</span></td>" + cells + "</tr>";
  }).join("\n");
  const tableHeads = INDICATORS.map(
    (ind) => '<th class="sortable" data-sort="' + ind.id + '">' + esc(ind.short) + " ↕</th>",
  ).join("");

  const tiles = COUNTRIES.map((c) => {
    const pop = latest(c.pop);
    const gdp = latest(c.gdp);
    const life = latest(c.life);
    return '<a class="tile" href="#/country/' + c.code + '">'
      + '<span class="name">' + esc(c.name) + '</span><br><span class="region">' + esc(c.region) + "</span>"
      + '<div class="facts">Population ' + fmtValue(indicatorById("pop"), pop) + " · GDP " + fmtValue(indicatorById("gdp"), gdp)
      + "<br>Life expectancy " + fmtValue(indicatorById("life"), life) + "</div></a>";
  }).join("\n");

  return '<div class="hero-band"><div class="wrap"><div class="hero">'
    + "<h1>Every country, by the numbers.</h1>"
    + '<p class="lede">A decade of national statistics for ' + COUNTRIES.length + " countries — population, GDP, life expectancy, unemployment, inflation and internet use — drawn from World Bank Open Data and presented so you can compare, rank and explore.</p>"
    + '<p class="meta">' + COUNTRIES.length + " countries · " + INDICATORS.length + " indicators · " + YEARS.length + " years (" + FIRST_YEAR + "–" + LAST_YEAR + ") · " + totalPoints.toLocaleString("en-US") + " data points</p>"
    + '<div class="hero-stats">'
    + '<div class="hero-stat"><div class="num">' + fmtValue(indicatorById("pop"), latest(byPop.pop)) + '</div><div class="lbl">largest population — ' + esc(byPop.name) + "</div></div>"
    + '<div class="hero-stat"><div class="num">' + fmtValue(indicatorById("gdp"), latest(byGdp.gdp)) + '</div><div class="lbl">largest economy — ' + esc(byGdp.name) + "</div></div>"
    + '<div class="hero-stat"><div class="num">' + fmtValue(indicatorById("life"), latest(byLife.life)) + '</div><div class="lbl">longest life — ' + esc(byLife.name) + "</div></div>"
    + '<div class="hero-stat"><div class="num">' + fmtValue(indicatorById("net"), latest(byNet.net)) + '</div><div class="lbl">most connected — ' + esc(byNet.name) + "</div></div>"
    + "</div></div></div></div>"
    + '<main><div class="wrap">'
    + "<section><h2>At a glance — " + LAST_YEAR + "</h2>"
    + '<p class="sub">The headline number for each indicator, and how it moved over the decade.</p>'
    + '<div class="cols four">'
    + glanceCard(byPop, "pop", "largest population")
    + glanceCard(byGdp, "gdp", "largest economy")
    + glanceCard(byLife, "life", "longest-lived people")
    + glanceCard(byNet, "net", "highest internet use")
    + "</div></section>"
    + '<section id="explorer"><h2>Explorer</h2>'
    + "<p class=\"sub\">Pick a country and an indicator to trace its decade.</p>"
    + '<div class="panel"><div class="controls">'
    + '<div class="field"><label for="explorer-country">Country</label><select id="explorer-country">' + countryOptions(first.code) + "</select></div>"
    + '<div class="field"><label>Indicator</label><div class="pill-row">' + indicatorPills("gdp") + "</div></div>"
    + "</div>"
    + '<div id="explorer-chart">' + lineChart(seriesOf(first, "gdp"), { color: colorFor("USA"), label: first.name + " GDP " + FIRST_YEAR + "–" + LAST_YEAR, decimals: 0 }) + "</div>"
    + '<div class="cols three" style="margin-top:0.9rem">'
    + '<div><div class="muted small">Latest value</div><div class="headline" id="explorer-value">' + fmtValue(firstInd, latest(first.gdp)) + " (" + LAST_YEAR + ")</div></div>"
    + '<div><div class="muted small">Change since ' + FIRST_YEAR + '</div><div class="delta" id="explorer-change">' + fmtChange(changePct(first.gdp)) + " since " + FIRST_YEAR + "</div></div>"
    + '<div><div class="muted small">Rank among ' + COUNTRIES.length + ' countries</div><div id="explorer-rank">Rank #' + rankOf(first, "gdp") + " of " + COUNTRIES.length + " countries</div></div>"
    + "</div>"
    + '<p class="note" id="explorer-blurb">' + esc(firstInd.blurb) + " Source: World Bank, " + esc(firstInd.wbCode) + " (" + esc(firstInd.wbName) + ").</p>"
    + "</div></section>"
    + '<section id="rankings"><h2>Rankings — ' + LAST_YEAR + "</h2>"
    + "<p class=\"sub\">Who leads on each measure, and by how much.</p>"
    + '<div class="cols two">'
    + rankPanel("gdp", "Largest economies")
    + rankPanel("gdppc", "Richest per person")
    + rankPanel("life", "Longest lives")
    + rankPanel("net", "Most connected")
    + "</div></section>"
    + '<section id="table"><h2>All countries — ' + LAST_YEAR + " snapshot</h2>"
    + "<p class=\"sub\">Click a column header to sort. Sparklines show the 2015–2024 trend.</p>"
    + '<input id="country-search" class="search" type="search" placeholder="Search countries…" aria-label="Search countries">'
    + '<div class="table-scroll"><table id="country-table"><thead><tr><th class="sortable" data-sort="name">Country ↕</th>' + tableHeads + "</tr></thead><tbody>"
    + tableRows
    + "</tbody></table></div>"
    + '<p class="note">Values are the latest year in the series (' + LAST_YEAR + "). “—” means the World Bank publishes no value for that country and indicator in the window.</p></section>"
    + "<section><h2>Country profiles</h2>"
    + "<p class=\"sub\">A full page per country: every indicator charted over the decade, plus the complete data table.</p>"
    + '<div class="tile-grid">' + tiles + "</div></section>"
    + "</div></main>";
}

export function renderCountry(country) {
  const kpiCards = INDICATORS.map((ind) => {
    const series = seriesOf(country, ind.id);
    const v = latest(series);
    const [delta, cls] = deltaText(ind, series);
    const rank = rankOf(country, ind.id);
    return '<div class="panel kpi"><div class="kpi-label">' + esc(ind.label) + ' <span class="muted">· ' + esc(ind.unit) + "</span></div>"
      + '<div class="kpi-value">' + fmtValue(ind, v) + "</div>"
      + '<div class="kpi-sub"><span class="badge">Rank #' + rank + " / " + COUNTRIES.length + '</span> &nbsp;<span class="delta ' + cls + '">' + delta + "</span></div></div>";
  }).join("\n");

  const charts = INDICATORS.map((ind) => {
    const series = seriesOf(country, ind.id);
    return '<div class="panel"><h3>' + esc(ind.label) + ' <span class="unit">· ' + esc(ind.unit) + "</span></h3>"
      + lineChart(series, { color: colorFor(country.code), label: country.name + " " + ind.label + " " + FIRST_YEAR + "–" + LAST_YEAR, decimals: ind.decimals })
      + '<p class="note">' + esc(ind.blurb) + "</p></div>";
  }).join("\n");

  const headRow = YEARS.map((y) => "<th>" + y + "</th>").join("");
  const dataRows = INDICATORS.map((ind) => {
    const series = seriesOf(country, ind.id);
    const cells = series
      .map((v) => "<td>" + (v === null ? "—" : fmtNum(v, ind.decimals)) + "</td>")
      .join("");
    return "<tr><td><strong>" + esc(ind.label) + '</strong><br><span class="muted small">' + esc(ind.unit) + "</span></td>" + cells + "</tr>";
  }).join("\n");

  const peers = COUNTRIES.filter(
    (o) => o.region === country.region && o.code !== country.code,
  )
    .map((o) => '<a href="#/country/' + o.code + '">' + esc(o.name) + "</a>")
    .join(" · ");
  const similar = COUNTRIES.filter((o) => o.code !== country.code)
    .sort(
      (a, b) =>
        Math.abs((latest(a.gdppc) || 0) - (latest(country.gdppc) || 0)) -
        Math.abs((latest(b.gdppc) || 0) - (latest(country.gdppc) || 0)),
    )
    .slice(0, 3)
    .map((o) => '<a href="#/country/' + o.code + '">' + esc(o.name) + "</a>")
    .join(" · ");

  const mover = biggestMover(country);

  return '<div class="hero-band"><div class="wrap"><div class="hero country-hero"><div>'
    + '<p class="crumbs"><a href="#/">Atlas</a> <span style="color:#67e8f9">›</span> <span style="color:#e0f2fe">' + esc(country.region) + "</span></p>"
    + "<h1>" + esc(country.name) + "</h1>"
    + '<p class="lede">National statistics, ' + FIRST_YEAR + "–" + LAST_YEAR + ". All figures from World Bank Open Data.</p>"
    + "</div>"
    + '<div class="hero-stats">'
    + '<div class="hero-stat"><div class="num">' + fmtValue(indicatorById("pop"), latest(country.pop)) + '</div><div class="lbl">people (' + LAST_YEAR + ")</div></div>"
    + '<div class="hero-stat"><div class="num">' + fmtValue(indicatorById("gdppc"), latest(country.gdppc)) + '</div><div class="lbl">GDP per person (' + LAST_YEAR + ")</div></div>"
    + "</div></div></div></div>"
    + '<main><div class="wrap">'
    + "<section><h2>Key figures — " + LAST_YEAR + "</h2>"
    + '<p class="sub">Latest value, rank among the ' + COUNTRIES.length + " countries on Atlas, and change since " + FIRST_YEAR + ".</p>"
    + '<div class="cols four">' + kpiCards + "</div>"
    + (mover ? '<p class="note">Biggest mover of the decade: <strong>' + esc(mover.ind.label) + "</strong> (" + fmtChange(mover.pct) + " since " + FIRST_YEAR + ").</p>" : "")
    + "</section>"
    + "<section><h2>A decade in charts</h2>"
    + "<p class=\"sub\">Every indicator, " + FIRST_YEAR + "–" + LAST_YEAR + ". Hover a dot for the exact value.</p>"
    + '<div class="cols two">' + charts + "</div></section>"
    + "<section><h2>Full data table</h2>"
    + "<p class=\"sub\">The complete series behind the charts.</p>"
    + '<div class="table-scroll"><table><thead><tr><th>Indicator</th>' + headRow + "</tr></thead><tbody>"
    + dataRows
    + "</tbody></table></div></section>"
    + '<section><div class="callout"><h3>Keep exploring</h3>'
    + '<p style="margin-bottom:0.4rem">Other countries in ' + esc(country.region) + ": " + (peers || "—") + "</p>"
    + "<p style=\"margin:0\">Closest by GDP per person: " + similar + "</p>"
    + '<p style="margin:0.6rem 0 0"><a href="#/compare">Compare ' + esc(country.name) + " with another country →</a></p>"
    + "</div></section>"
    + "</div></main>";
}

export function renderCompare(codeA, codeB, indId) {
  const a = countryByCode(codeA) || COUNTRIES[0];
  const b = countryByCode(codeB) || COUNTRIES[1];
  const ind = indicatorById(indId);
  const seriesA = seriesOf(a, ind.id);
  const seriesB = seriesOf(b, ind.id);
  const vA = latest(seriesA);
  const vB = latest(seriesB);

  const rows = INDICATORS.map((item) => {
    const sa = seriesOf(a, item.id);
    const sb = seriesOf(b, item.id);
    const [dA, clsA] = deltaText(item, sa);
    const [dB, clsB] = deltaText(item, sb);
    return "<tr><td><strong>" + esc(item.label) + '</strong><br><span class="muted small">' + esc(item.unit) + "</span></td>"
      + "<td>" + fmtValue(item, latest(sa)) + ' <span class="delta ' + clsA + '">' + dA + "</span></td>"
      + "<td>" + fmtValue(item, latest(sb)) + ' <span class="delta ' + clsB + '">' + dB + "</span></td></tr>";
  }).join("\n");

  return '<div class="hero-band"><div class="wrap"><div class="hero">'
    + '<p class="crumbs"><a href="#/">Atlas</a> <span style="color:#67e8f9">›</span> <span style="color:#e0f2fe">Compare</span></p>'
    + "<h1>Compare two countries.</h1>"
    + '<p class="lede">Pick two countries and an indicator to see their decades side by side, on one chart and in one table.</p>'
    + "</div></div></div>"
    + '<main><div class="wrap">'
    + '<section><div class="panel"><div class="controls">'
    + '<div class="field"><label for="compare-a">First country</label><select id="compare-a">' + countryOptions(a.code) + "</select></div>"
    + '<div class="field"><label for="compare-b">Second country</label><select id="compare-b">' + countryOptions(b.code) + "</select></div>"
    + '<div class="field"><label>Indicator</label><div class="pill-row" id="compare-pills">' + indicatorPills(ind.id) + "</div></div>"
    + "</div>"
    + '<div id="compare-chart">' + compareChart(seriesA, seriesB, {
      colorA: colorFor(a.code), colorB: colorFor(b.code),
      label: a.name + " vs " + b.name + " — " + ind.label, decimals: ind.decimals,
    }) + "</div>"
    + '<div class="swatches"><span><span class="key" style="background:' + colorFor(a.code) + '"></span>' + esc(a.name) + ' — solid line</span>'
    + '<span><span class="key" style="background:' + colorFor(b.code) + '"></span>' + esc(b.name) + " — dashed line</span></div>"
    + '<div class="cols two" style="margin-top:1rem">'
    + '<div><div class="muted small">' + esc(a.name) + " — " + esc(ind.label) + " (" + LAST_YEAR + ')</div><div class="headline" id="compare-value-a">' + fmtValue(ind, vA) + "</div></div>"
    + '<div><div class="muted small">' + esc(b.name) + " — " + esc(ind.label) + " (" + LAST_YEAR + ')</div><div class="headline" id="compare-value-b">' + fmtValue(ind, vB) + "</div></div>"
    + "</div>"
    + '<p class="note">' + esc(ind.blurb) + " Source: World Bank, " + esc(ind.wbCode) + " (" + esc(ind.wbName) + ").</p>"
    + "</div></section>"
    + '<section><h2>Head to head — ' + LAST_YEAR + "</h2>"
    + '<p class="sub">Latest value and decade change for every indicator.</p>'
    + '<div class="table-scroll"><table><thead><tr><th>Indicator</th><th>' + esc(a.name) + "</th><th>" + esc(b.name) + "</th></tr></thead><tbody>"
    + rows
    + "</tbody></table></div></section>"
    + "</div></main>";
}
