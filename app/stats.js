// Atlas statistics helpers — pure functions over the dataset in
// data.js. Nothing here touches the network, the clock or the DOM,
// so every result is the same on every run.

import { COUNTRIES, FIRST_YEAR, INDICATORS, YEARS } from "./data.js";

// The series array for one indicator of one country.
export function seriesOf(country, id) {
  switch (id) {
    case "pop": return country.pop;
    case "gdp": return country.gdp;
    case "gdppc": return country.gdppc;
    case "life": return country.life;
    case "unemp": return country.unemp;
    case "infl": return country.infl;
    default: return country.net;
  }
}

export function indicatorById(id) {
  const found = INDICATORS.find((ind) => ind.id === id);
  if (!found) throw new Error("unknown indicator " + id);
  return found;
}

export function countryByCode(code) {
  return COUNTRIES.find((c) => c.code === code) ?? null;
}

// Last non-null value in a series, or null when the series is empty.
export function latest(series) {
  for (let i = series.length - 1; i >= 0; i--) {
    if (series[i] !== null && series[i] !== undefined) return series[i];
  }
  return null;
}

// First non-null value in a series, or null.
export function earliest(series) {
  for (const v of series) {
    if (v !== null && v !== undefined) return v;
  }
  return null;
}

// Percentage change from the first to the last non-null value.
export function changePct(series) {
  const a = earliest(series);
  const b = latest(series);
  if (a === null || b === null || a === 0) return null;
  return ((b - a) / Math.abs(a)) * 100;
}

// Rank of a country (1 = largest) by the latest value of an indicator.
export function rankOf(country, id) {
  const mine = latest(seriesOf(country, id));
  if (mine === null) return COUNTRIES.length;
  let rank = 1;
  for (const other of COUNTRIES) {
    if (other.code === country.code) continue;
    const v = latest(seriesOf(other, id));
    if (v !== null && v > mine) rank++;
  }
  return rank;
}

// Countries sorted by latest value of an indicator, largest first.
export function sortedBy(id) {
  return [...COUNTRIES].sort((a, b) => {
    const va = latest(seriesOf(a, id)) ?? -Infinity;
    const vb = latest(seriesOf(b, id)) ?? -Infinity;
    if (vb !== va) return vb - va;
    return a.name.localeCompare(b.name);
  });
}

// A number with thousands separators and fixed decimals.
export function fmtNum(v, decimals) {
  if (v === null || v === undefined) return "—";
  const parts = v.toFixed(decimals).split(".");
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return parts.join(".");
}

// A value in an indicator's own units, e.g. "$86,170" or "78.9 yrs".
export function fmtValue(ind, v) {
  if (v === null || v === undefined) return "—";
  const n = fmtNum(v, ind.decimals);
  if (ind.id === "gdp") return "$" + n + "bn";
  if (ind.id === "gdppc") return "$" + n;
  if (ind.id === "pop") return n + "m";
  if (ind.id === "life") return n + " yrs";
  return n + "%";
}

// Signed percentage change, e.g. "+12.4%" or "−3.1%".
export function fmtChange(pct) {
  if (pct === null || pct === undefined) return "—";
  const sign = pct > 0 ? "+" : pct < 0 ? "−" : "";
  return sign + Math.abs(pct).toFixed(1) + "%";
}

// Whether a change in an indicator is good news, bad news, or neutral.
function directionClass(ind, change) {
  if (change === 0 || change === null) return "flat";
  if (ind.goodWhen === "low") return change < 0 ? "rise" : "fall";
  if (ind.goodWhen === "high") return change > 0 ? "rise" : "fall";
  return "flat";
}

// The decade delta to show next to a value. For indicators measured
// in percent (unemployment, inflation, internet use) a percentage-
// point change is the honest figure: a relative % change off a
// near-zero base (inflation 0.1% → 2.9% is "+2800%") reads as a
// mistake. For the rest, a relative % change is right.
// Returns [text, css-class].
export function deltaText(ind, series) {
  const first = earliest(series);
  const last = latest(series);
  if (first === null || last === null) return ["—", "flat"];
  const isPctUnit = ind.id === "unemp" || ind.id === "infl" || ind.id === "net";
  if (isPctUnit) {
    const pp = last - first;
    const sign = pp > 0 ? "+" : pp < 0 ? "−" : "";
    return [sign + Math.abs(pp).toFixed(1) + " pts since " + FIRST_YEAR, directionClass(ind, pp)];
  }
  const pct = changePct(series);
  if (pct === null) return ["—", "flat"];
  return [fmtChange(pct) + " since " + FIRST_YEAR, directionClass(ind, pct)];
}

// The indicator that moved most over the decade, by percentage
// change — skipping any indicator whose starting value is near zero,
// where a percentage change would be meaningless.
export function biggestMover(country) {
  const scored = INDICATORS
    .map((ind) => ({
      ind,
      pct: changePct(seriesOf(country, ind.id)),
      first: earliest(seriesOf(country, ind.id)),
    }))
    .filter((x) => x.pct !== null && x.first !== null && Math.abs(x.first) >= 1)
    .sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct));
  return scored.length > 0 ? scored[0] : null;
}

// Escape text for safe inclusion in HTML.
export function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export { COUNTRIES, FIRST_YEAR, INDICATORS, YEARS };
