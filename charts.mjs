export const esc = value => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
export const money = value => value == null ? '—' : new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0,
}).format(value);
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

export function bars(title, axis, rows, format, { highlights = [], alternate, scale } = {}) {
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
    ${alternate ? `<p class="legend">${esc(alternate.first)} <span>${esc(alternate.second)}</span></p>` : ''}
    <ul class="bars">${rows.map(r => `<li class="${highlights.includes(r.name) ? 'highlight' : ''}">
       <span class="bar-name">${esc(r.name)}</span><div>${bar(r.value)}${alternate ? bar(r[alternate.key], true) : ''}</div>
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
  const max = Math.max(1, ...entries.map(r => r.value));
  const left = 42, right = 582, top = 34, base = 190;
  const x = i => left + i * (right - left) / (entries.length - 1);
  const y = v => base - v * (base - top) / max;
  return `<figure class="chart"><figcaption>${esc(title)}</figcaption><p class="chart-axis">Completed sale records</p>
    <svg class="line-chart" viewBox="0 0 620 225" aria-hidden="true">
      <path class="line-grid" d="M ${left} ${top} H ${right} M ${left} ${base} H ${right}"/>
      <text x="4" y="${top + 4}">${number(max)}</text><text x="15" y="${base + 4}">0</text>
      <polyline class="trend" points="${entries.map((r, i) => `${x(i)},${y(r.value)}`).join(' ')}"/>
      ${entries.map((r, i) => `<circle class="${r.value === max ? 'peak' : ''}" cx="${x(i)}" cy="${y(r.value)}" r="4"><title>${esc(r.label)}: ${r.value}</title></circle>
      <text x="${x(i)}" y="${base + 23}" text-anchor="middle">${esc(r.label)}</text>
      <text x="${x(i)}" y="${y(r.value) - 10}" text-anchor="middle">${r.value}</text>`).join('')}
    </svg><p class="chart-axis">Month of sale</p></figure>`;
}
