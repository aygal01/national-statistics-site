// Atlas charts — SVG line charts, bar rankings and sparklines,
// drawn in the browser from the dataset. No library, no network:
// the markup is built as strings and dropped into the page.

import { COUNTRIES, FIRST_YEAR, LAST_YEAR, YEARS } from "./data.js";
import { esc, fmtNum, fmtValue, indicatorById, latest, seriesOf, sortedBy } from "./stats.js";

const PALETTE = [
  "#0e7490", "#b45309", "#15803d", "#b91c1c", "#4d7c0f",
  "#6d28d9", "#be185d", "#0369a1", "#a16207", "#0f766e",
  "#9f1239", "#365314", "#7c2d12", "#1e40af", "#831843", "#44403c",
];

// A stable chart colour for a country, by its position in the list.
export function colorFor(code) {
  const i = COUNTRIES.findIndex((c) => c.code === code);
  return PALETTE[i >= 0 ? i % PALETTE.length : 0];
}

function chartScale(seriesList, height, padT, padB) {
  const vals = seriesList.flat().filter((v) => v !== null && v !== undefined);
  if (vals.length === 0) return null;
  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  if (lo === hi) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.08;
  lo -= pad;
  hi += pad;
  return {
    lo, hi,
    x: (i) => 56 + (i / (YEARS.length - 1)) * (640 - 56 - 16),
    y: (v) => padT + (1 - (v - lo) / (hi - lo)) * (height - padT - padB),
  };
}

function gridLines(scale, height, decimals) {
  return [0, 0.25, 0.5, 0.75, 1].map((f) => {
    const gv = scale.lo + (scale.hi - scale.lo) * f;
    const gy = 18 + (1 - f) * (height - 18 - 30);
    return '<line x1="56" y1="' + gy.toFixed(1) + '" x2="624" y2="' + gy.toFixed(1) + '" stroke="#e2e8f0" stroke-width="1"/>'
      + '<text x="48" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#64748b">' + fmtNum(gv, decimals) + "</text>";
  }).join("");
}

function yearLabels(scale, height) {
  return YEARS.map((yr, i) =>
    '<text x="' + scale.x(i).toFixed(1) + '" y="' + (height - 8) + '" text-anchor="middle" font-size="11" fill="#64748b">' + yr + "</text>",
  ).join("");
}

function linePath(series, scale) {
  return series
    .map((v, i) => (v === null || v === undefined ? null : scale.x(i).toFixed(1) + "," + scale.y(v).toFixed(1)))
    .filter((p) => p !== null)
    .join(" ");
}

function dotMarks(series, scale, color, decimals) {
  return series.map((v, i) => {
    if (v === null || v === undefined) return "";
    return '<circle cx="' + scale.x(i).toFixed(1) + '" cy="' + scale.y(v).toFixed(1) + '" r="4" fill="' + color + '"><title>'
      + YEARS[i] + ": " + fmtNum(v, decimals) + "</title></circle>";
  }).join("");
}

// A labelled line chart of one series over YEARS, with a soft fill
// under the line so the shape reads at a glance.
export function lineChart(series, opts) {
  const height = opts.height || 260;
  const scale = chartScale([series], height, 18, 30);
  if (!scale) return '<p class="muted">No data available.</p>';
  const pts = linePath(series, scale);
  const first = series.findIndex((v) => v !== null && v !== undefined);
  const last = series.length - 1 - [...series].reverse().findIndex((v) => v !== null && v !== undefined);
  const area = pts === "" ? "" : '<polygon points="' + scale.x(first).toFixed(1) + "," + (height - 30) + " " + pts + " " + scale.x(last).toFixed(1) + "," + (height - 30)
    + '" fill="' + opts.color + '" fill-opacity="0.08" stroke="none"/>';
  return '<svg viewBox="0 0 640 ' + height + '" role="img" aria-label="' + esc(opts.label) + " trend " + FIRST_YEAR + "–" + LAST_YEAR + '" preserveAspectRatio="xMidYMid meet" class="chart">'
    + gridLines(scale, height, opts.decimals)
    + area
    + '<polyline points="' + pts + '" fill="none" stroke="' + opts.color + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>'
    + dotMarks(series, scale, opts.color, opts.decimals)
    + yearLabels(scale, height)
    + "</svg>";
}

// Two series on one chart, for the compare view: each line keeps its
// own colour, and the legend names both countries.
export function compareChart(seriesA, seriesB, opts) {
  const height = 280;
  const scale = chartScale([seriesA, seriesB], height, 18, 30);
  if (!scale) return '<p class="muted">No data available.</p>';
  return '<svg viewBox="0 0 640 ' + height + '" role="img" aria-label="' + esc(opts.label) + " " + FIRST_YEAR + "–" + LAST_YEAR + '" preserveAspectRatio="xMidYMid meet" class="chart">'
    + gridLines(scale, height, opts.decimals)
    + '<polyline points="' + linePath(seriesA, scale) + '" fill="none" stroke="' + opts.colorA + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>'
    + '<polyline points="' + linePath(seriesB, scale) + '" fill="none" stroke="' + opts.colorB + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="7 4"/>'
    + dotMarks(seriesA, scale, opts.colorA, opts.decimals)
    + dotMarks(seriesB, scale, opts.colorB, opts.decimals)
    + yearLabels(scale, height)
    + "</svg>";
}

// A horizontal bar chart ranking countries by their latest value.
export function barChart(id, top) {
  const ind = indicatorById(id);
  const rows = sortedBy(id).slice(0, top);
  const maxV = latest(seriesOf(rows[0], id)) || 1;
  const bars = rows.map((c) => {
    const v = latest(seriesOf(c, id));
    const pct = v === null ? 0 : (v / maxV) * 100;
    return '<div class="bar-row"><a class="bar-name" href="#/country/' + c.code + '">' + esc(c.name) + '</a>'
      + '<div class="bar-track"><div class="bar-fill" style="width:' + pct.toFixed(1) + "%;background:" + colorFor(c.code) + '"></div></div>'
      + '<span class="bar-value">' + fmtValue(ind, v) + "</span></div>";
  }).join("\n");
  return '<div class="bars" role="img" aria-label="Top ' + top + " countries by " + esc(ind.label) + '">' + bars + "</div>";
}

// A tiny sparkline for table cells.
export function spark(series, color) {
  const width = 96;
  const height = 28;
  const vals = series.filter((v) => v !== null && v !== undefined);
  if (vals.length < 2) return "";
  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  if (lo === hi) { lo -= 1; hi += 1; }
  const x = (i) => (i / (YEARS.length - 1)) * width;
  const y = (v) => 3 + (1 - (v - lo) / (hi - lo)) * (height - 6);
  const pts = series
    .map((v, i) => (v === null || v === undefined ? null : x(i).toFixed(1) + "," + y(v).toFixed(1)))
    .filter((p) => p !== null)
    .join(" ");
  return '<svg viewBox="0 0 ' + width + " " + height + '" class="spark" aria-hidden="true"><polyline points="' + pts + '" fill="none" stroke="' + color + '" stroke-width="1.8" stroke-linejoin="round"/></svg>';
}
