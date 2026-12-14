export const esc = value => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const dollars = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', maximumFractionDigits:0});
const precise = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', minimumFractionDigits:0, maximumFractionDigits:2});
export const money = value => value == null ? '—' : dollars.format(value);
export const amount = value => precise.format(value);
export const number = value => value == null ? '—' : new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
}).format(value);
export const percent = value => value == null ? '—' : new Intl.NumberFormat('en-US', {
  style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1,
}).format(value);

export function table(headers, rows, { sort, caption = '' } = {}) {
  return `<table>${caption ? `<caption>${esc(caption)}</caption>` : ''}
    <thead><tr>${headers.map((header, index) => {
      const order = sort?.index === index ? (sort.direction === 1 ? 'ascending' : 'descending') : 'none';
      return sort
        ? `<th scope="col" aria-sort="${order}"><button type="button" data-sort="${index}">${esc(header)}<i class="sort-icon" aria-hidden="true"></i></button></th>`
        : `<th scope="col">${esc(header)}</th>`;
    }).join('')}</tr></thead>
    <tbody>${rows.map(row => `<tr>${row.map((cell, index) => index === 0
      ? `<th scope="row" data-label="${esc(headers[index])}">${esc(cell)}</th>`
      : `<td data-label="${esc(headers[index])}">${esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

export function bars(title, axis, rows, format, { highlights = [], alternate, scale, counts = false } = {}) {
  if (!rows.length) return '<p class="empty">No sales match these settings.</p>';
  const values = rows.flatMap(r => alternate ? [r.value, r[alternate.key]] : [r.value]);
  const max = scale || Math.max(...values.map(Math.abs), 1e-12);
  const signed = values.some(v => v < 0);
  const extent = signed ? 50 : 100;
  const bar = (value, other = false) => {
    const size = extent * Math.abs(value) / max;
    const start = signed ? (value < 0 ? 50 - size : 50) : 0;
    return `<div class="bar-track${signed ? ' signed' : ''}"><i class="chart-bar${other ? ' alternate' : ''}" style="--start:${start}%;--size:${size}%"></i></div>`;
  };
  return `<figure class="chart"><figcaption>${esc(title)}</figcaption><p class="chart-axis">${esc(axis)}${signed ? ' · centered at zero' : ''}</p>
    ${alternate ? `<p class="legend"><span>${esc(alternate.first)}</span><span>${esc(alternate.second)}</span></p>` : ''}
    <ul class="bars">${rows.map(r => `<li class="${highlights.includes(r.name) ? 'highlight' : ''}">
       <span class="bar-name">${esc(r.name)}${counts ? `<small>${number(r.count)} ${r.count === 1 ? 'sale' : 'sales'}</small>` : ''}</span><div>${bar(r.value)}${alternate ? bar(r[alternate.key], true) : ''}</div>
       <span class="bar-value">${esc(format(r.value))}${alternate ? `<small>${esc(format(r[alternate.key]))}</small>` : ''}</span>
    </li>`).join('')}</ul></figure>`;
}

export function columns(title, xLabel, yLabel, entries) {
  if (!entries.length) return '<p class="empty">No reported distances match these settings.</p>';
  const max = Math.max(1, ...entries.map(r => r.value));
  return `<figure class="chart"><figcaption>${esc(title)}</figcaption><p class="chart-axis">${esc(yLabel)}</p>
    <ol class="columns" style="--cols:${entries.length}">${entries.map(({ label, value }) =>
      `<li><div class="column-mark" style="--height:${100 * value / max}%"><span>${number(value)}</span></div><span>${esc(label)}</span></li>`).join('')}</ol>
    <p class="chart-axis">${esc(xLabel)}</p></figure>`;
}

export function line(title, entries) {
  const max = Math.max(...entries.map(r => r.value));
  const x = i => (i + .5) * 100 / entries.length;
  const y = v => 100 - v * 100 / (max || 1);
  // HTML labels retain a readable type size when the chart narrows.
  return `<figure class="chart"><figcaption>${esc(title)}</figcaption>
    <p class="chart-axis">Completed sales by month</p>
    <div class="line-chart">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polyline class="trend" vector-effect="non-scaling-stroke"
          points="${entries.map((r,i) => `${x(i)},${y(r.value)}`).join(' ')}"/>
      </svg>
      <ol>${entries.map(({label,value}) => `<li class="${max && max === value ? 'peak' : ''}">
        <span class="month">${esc(label)}</span>
        <span class="month-value" style="top:${y(value)}%">${number(value)}</span>
      </li>`).join('')}</ol>
    </div></figure>`;
}

export function slope(rows) {
  const start = Math.min(...rows.flatMap(r => [r.raw, r.valid]));
  const end = Math.max(...rows.flatMap(r => [r.raw, r.valid]));
  const pos = r => 100 * (r - start + .5) / (end - start + 1);
  const label = (r, key) => `<span class="slope-label ${key} ${r.valid > r.raw ? 'down' : ''}"
    style="top:${pos(r[key])}%"><b>${r[key]}</b> ${esc(r.name)}</span>`;
  return `<figure class="chart">
    <figcaption>Mean sale price rank before and after the price rule</figcaption>
    <p class="chart-axis">Cities that changed rank · 1 is the highest mean</p>
    <div class="slope-head"><span>All sales</span><span>Valid prices</span></div>
    <div class="slope" style="--ranks:${end-start+1}" aria-hidden="true">
      <div>${rows.map(r => label(r, 'raw')).join('')}</div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        ${rows.map(r => `<line class="${r.valid > r.raw ? 'down' : 'up'}" x1="0" x2="100"
          y1="${pos(r.raw)}" y2="${pos(r.valid)}" vector-effect="non-scaling-stroke"/>`).join('')}
      </svg>
      <div>${rows.map(r => label(r, 'valid')).join('')}</div>
    </div></figure>`;
}
