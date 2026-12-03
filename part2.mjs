import { unpack, validPrice, median, group, summary, fixedQuestions, q7, q8, q9, q10, filterExplore } from './analysis.mjs';
import { esc, money, number, percent, table, bars, columns, line } from './charts.mjs';

const el = id => document.getElementById(id);
const days = value => value == null ? '—' : `${number(value)} days`;
const miles = value => value == null ? '—' : `${number(value)} mi`;
const monthNames = 'January February March April May June July August September October November December'.split(' ');
const options = (values, blank) => (blank ? `<option value="">${esc(blank)}</option>` : '')
  + values.map(value => `<option value="${esc(value)}">${esc(value)}</option>`).join('');
const same = (rows, value) => rows.filter(row => row.value === value);
const winners = (rows, value) => same(rows, value).map(row => row.name);
const list = names => new Intl.ListFormat('en-US').format(names);
const marker = (label, value) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;
const metricRow = pairs => `<dl>${pairs.map(([label, value]) => marker(label, value)).join('')}</dl>`;
const empty = 'No sales match these settings.';
const questionSettings = ['question-beds','question-min','question-max','question-city','question-year',
  'question-campus','question-budget','question-minbeds'];
function setAddress(values) {
  const url = new URL(location.href);
  for (const [key,value] of Object.entries(values)) {
    if (value !== '') url.searchParams.set(key,value);
    else url.searchParams.delete(key);
  }
  history.replaceState(null,'',url);
}

const numeric = (id, label, value, step = 'any') =>
  `<label for="${id}">${label}<input id="${id}" type="number" min="0" step="${step}" value="${value}"></label>`;
const select = (id, label, values) =>
  `<label for="${id}">${label}<select id="${id}">${options(values)}</select></label>`;
const disclosure = (headers, rows) => `<details class="data-disclosure"><summary>View exact values</summary>${table(headers, rows)}</details>`;
const answerWithTable = (answer, headers, rows) => answer + disclosure(headers, rows);

const titles = [
  'Which city has the highest median sale price?', 'Where does the mean most exceed the median?',
  'Which cities change rank under the price rule?', 'How did median prices change from 2024 to 2025?',
  'Where do homes go under contract fastest?', 'Which campus areas have the highest tax burden?',
  'Which city is least expensive for this bedroom count?', 'Which city is quickest in this price range?',
  'How many sales closed each month?', 'How close to campus can this budget buy?',
];

function question(index, { answer = '', chart = '', controls = '' } = {}) {
  const dynamic = index > 6 ? ' · Interactive' : ' · Full dataset';
  return `<article class="question" id="q${index}">
    <div class="question-heading"><p class="eyebrow">Q${index}${dynamic}</p>
    <h3>${titles[index - 1]}</h3>${controls ? `<div class="controls q-controls">${controls}</div>` : ''}
    <div class="answer" id="answer-${index}" ${controls ? 'aria-live="polite"' : ''}>${answer}</div></div>
    <div class="question-chart" id="chart-${index}">${chart}</div>
  </article>`;
}

function staticQuestions(f) {
  const highest = f.q1[0].value;
  const q1names = winners(f.q1, highest);
  const q2names = f.extremes.map(row => row.name);
  const outlier = f.extremes.map(r => `In ${r.name}, the high-price tail includes a recorded ${money(r.max)} sale. Applying the price rule removes ${r.excluded} of ${number(r.count)} rows (${r.removedHigh} above the ceiling), reducing the mean from ${money(r.raw.mean)} to ${money(r.valid.mean)} while the median stays at ${money(r.valid.median)}.`).join(' ');
  const movers = f.q3.filter(row => row.raw !== row.valid);
  const q3bars = movers.map(r => ({ name: r.name, value: r.raw - r.valid }));
  const q4names = winners(f.q4, f.q4[0].value);
  const drops = f.q4.filter(r => r.value < 0);
  const fastest = winners(f.q5, f.q5.at(-1).value);
  const slowest = winners(f.q5, f.q5[0].value);
  const expensive = winners(f.q6, f.q6[0].value);
  const inexpensive = winners(f.q6, f.q6.at(-1).value);
  return [
    question(1, {
      answer: answerWithTable(`<p><strong>${esc(list(q1names))}</strong> leads at <strong>${money(highest)}</strong>.</p>`,
        ['City','Median sale price','Sales'], f.q1.map(r => [r.name,money(r.value),number(r.count)])),
      chart: bars('Median sale price by city', 'Median sale price (USD)', f.q1, money, { highlights: q1names }),
    }),
    question(2, {
      answer: answerWithTable(`<p><strong>${esc(list(q2names))}</strong> has the largest relative gap at <strong>${percent(f.q2[0].gap)}</strong>.</p><p>${esc(outlier)}</p>`,
        ['City','Mean','Median','Gap vs. median'], f.q2.map(r => [r.name,money(r.mean),money(r.median),percent(r.gap)])),
      chart: bars('Mean and median price, all records', 'Sale price (USD)', f.q2.map(r => ({ ...r, value:r.mean })),
        money, { highlights:q2names, alternate:{ key:'median',first:'Mean',second:'Median' } }),
    }),
    question(3, {
      answer: answerWithTable(`<p>${esc(movers.map(r => `${r.name} moves ${r.raw > r.valid ? 'up' : 'down'} ${Math.abs(r.raw-r.valid)} (${r.raw} to ${r.valid})`).join('. '))}. The other ${f.q3.length-movers.length} cities stay in place.</p>`,
        ['City','All-row mean','Valid-price mean','All-row rank','Valid-price rank'], f.q3.map(r => [r.name,money(r.rawMean),money(r.validMean),r.raw,r.valid])),
      chart: bars('Rank changes after applying the price rule', 'Rank positions moved · positive means higher rank', q3bars, v => v > 0 ? `+${v}` : String(v), { highlights:q3bars.map(r => r.name) }),
    }),
    question(4, {
      answer: answerWithTable(`<p><strong>${esc(list(q4names))}</strong> has the largest increase at <strong>${percent(f.q4[0].value)}</strong>. Decreases: ${esc(drops.map(r => `${r.name} (${percent(r.value)})`).join('; '))}.</p>`,
        ['Campus area','2024 median','2025 median','Change'], f.q4.map(r => [r.name,money(r.p2024),money(r.p2025),percent(r.value)])),
      chart: bars('Change in median price by campus area', 'Percent change from 2024 to 2025', f.q4, percent, { highlights:[...q4names,...drops.map(r => r.name)] }),
    }),
    question(5, {
      answer: answerWithTable(`<p><strong>${esc(list(slowest))}</strong> is slowest at <strong>${days(f.q5[0].value)}</strong>. Fastest at <strong>${days(f.q5.at(-1).value)}</strong>: ${esc(list(fastest))}.</p>`,
        ['Campus area','Median days','Sales used'], f.q5.map(r => [r.name,number(r.value),number(r.count)])),
      chart: bars('Time from listing to contract', 'Median days on market', f.q5, number, { highlights:[...fastest,...slowest] }),
    }),
    question(6, {
      answer: answerWithTable(`<p><strong>${esc(list(expensive))}</strong> is highest at <strong>${percent(f.q6[0].value)}</strong>, and <strong>${esc(list(inexpensive))}</strong> is lowest at <strong>${percent(f.q6.at(-1).value)}</strong>.</p>`,
        ['Campus area','Total annual tax','Total sale price','Tax / price'], f.q6.map(r => [r.name,money(r.taxes),money(r.prices),percent(r.value)])),
      chart: bars('Total annual property tax relative to total price', 'Annual tax as a share of sale price', f.q6, percent, { highlights:[...expensive,...inexpensive] }),
    }),
  ];
}

function updateQuestion(index, answer, chart) {
  const panel = el(`answer-${index}`);
  const wasOpen = panel.querySelector('details')?.open;
  panel.innerHTML = answer;
  if (wasOpen && panel.querySelector('details')) panel.querySelector('details').open = true;
  const target = el(`chart-${index}`);
  const animateBars = (index === 7 || index === 8)
    && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const widths = new Map();
  if (animateBars) {
    for (const row of target.querySelectorAll('.bars li')) {
      const bar = row.querySelector('.chart-bar');
      widths.set(row.querySelector('.bar-name').textContent,bar.getBoundingClientRect().width);
    }
  }
  target.innerHTML = chart;
  if (widths.size) {
    for (const row of target.querySelectorAll('.bars li')) {
      const bar = row.querySelector('.chart-bar');
      const start = widths.get(row.querySelector('.bar-name').textContent);
      const end = bar.getBoundingClientRect().width;
      if (start == null || Math.abs(start-end)<1) continue;
      const cap = bar.parentElement.getBoundingClientRect().width;
      bar.animate([{width:`${Math.min(start,cap)}px`},{width:`${end}px`}],{
        duration:220,easing:'cubic-bezier(.2,.75,.2,1)',
      });
    }
  }
}

function valueOf(id, fallback = null) {
  const input = el(id);
  return input.value === '' ? fallback : Number(input.value);
}

function allCityRows(rows, cities, format) {
  const byCity = new Map(rows.map(r => [r.name,r]));
  return [...rows.map(r => [r.name,format(r.value),number(r.count)]),
    ...cities.filter(city => !byCity.has(city)).map(city => [city,'—','0'])];
}

function wireQuestions(all, valid, fixed, cities, campuses, years, beds) {
  el('question-nav').innerHTML = titles.map((_, index) => `<a href="#q${index+1}">Q${index+1}</a>`).join('');
  el('questions').innerHTML = [...staticQuestions(fixed),
    question(7,{controls: select('question-beds','Exact bedrooms',beds)}),
    question(8,{controls: numeric('question-min','Minimum price (USD)',200000)+numeric('question-max','Maximum price (USD)',500000)}),
    question(9,{controls: select('question-city','City',cities)+select('question-year','Sale year',years)}),
    question(10,{controls: select('question-campus','Campus area',campuses)+numeric('question-budget','Maximum budget (USD)',400000)+numeric('question-minbeds','Minimum bedrooms',3,'1')}),
  ].join('');
  el('question-beds').value = '3';
  el('question-city').value = 'Champaign, IL';
  el('question-year').value = '2025';
  el('question-campus').value = 'University of Illinois Urbana-Champaign';
  const saved = new URLSearchParams(location.search);
  for (const id of questionSettings) {
    if (!saved.has(id)) continue;
    const input = el(id);
    const initial = input.value;
    input.value = saved.get(id);
    if (!input.value && input.tagName === 'SELECT') input.value = initial;
  }


  const update7 = () => {
    const beds = valueOf('question-beds');
    const rows = q7(valid, beds);
    const names = winners(rows, rows[0]?.value);
    const answer = rows.length ? `<strong>${esc(list(names))}</strong> ${names.length === 1 ? 'has' : 'share'} the lowest median for ${beds} bedrooms at <strong>${money(rows[0].value)}</strong>.` : empty;
    updateQuestion(7, answerWithTable(`<p>${answer}</p>`,['City','Median price','Sales'],allCityRows(rows,cities,money)),bars('Prices for the selected bedroom count','Median sale price (USD)',rows,money,{highlights:names}));
  };
  const update8 = () => {
    const min = valueOf('question-min');
    const max = valueOf('question-max');
    const ready = min != null && max != null && min <= max && min >= 0;
    const rows = ready ? q8(valid, min, max) : [];
    const names = winners(rows, rows[0]?.value);
    const answer = rows.length ? `<strong>${esc(list(names))}</strong> ${names.length === 1 ? 'is quickest' : 'tie for quickest'} at <strong>${days(rows[0].value)}</strong> in the ${money(min)} to ${money(max)} range.`
      : ready ? 'No valid-price sales in this range have both dates.' : 'Enter a minimum and maximum price in ascending order.';
    updateQuestion(8, answerWithTable(`<p>${answer}</p>`,['City','Median days','Sales used'],allCityRows(rows,cities,number)),bars('Market speed for the selected prices','Median days on market',rows,number,{highlights:names}));
  };
  const update9 = () => {
    const city = el('question-city').value;
    const year = el('question-year').value;
    const counts = q9(all, city, year);
    const peak = Math.max(...counts);
    const names = counts.flatMap((count,i) => count === peak ? [monthNames[i]] : []);
    const total = counts.reduce((sum,value) => sum + value, 0);
    const answer = peak ? `<strong>${esc(list(names))}</strong> ${names.length === 1 ? 'has' : 'share'} the highest count at <strong>${number(peak)}</strong>. Total: ${number(total)} dated sales in ${esc(city)} in ${esc(year)}.` : 'No dated sales match this city and year.';
    updateQuestion(9,answerWithTable(`<p>${answer}</p>`,['Month','Sale records'],counts.map((count,i) => [monthNames[i],number(count)])),
      line('Monthly recorded sales',counts.map((count,i) => ({label:monthNames[i].slice(0,3),value:count}))));
  };
  const update10 = () => {
    const campus = el('question-campus').value;
    const budget = valueOf('question-budget');
    const minBeds = valueOf('question-minbeds');
    const ready = budget != null && budget >= 0 && minBeds != null && Number.isInteger(minBeds) && minBeds >= 0;
    const r = ready ? q10(valid,campus,budget,minBeds) : {count:0,value:null,distances:[]};
    const answer = r.count ? `<strong>${number(r.count)} sales</strong> meet the conditions in ${esc(campus)}. Their median distance is <strong>${miles(r.value)}</strong> based on ${number(r.distances.length)} reported distances.`
      : ready ? empty : 'Enter a maximum budget and a whole minimum bedroom count.';
    const countBins = [0,0,0,0,0];
    const binLabels = ['<1','1–<2','2–<3','3–<5','5+'];
    for (const value of r.distances) {
      const index = [1,2,3,5,Infinity].findIndex(bound => value < bound);
      countBins[index]++;
    }
    updateQuestion(10,`<p>${answer}</p>`,columns('Distance distribution for qualifying sales','Miles to campus · range',
      r.count ? `Sales · ${number(r.count)} qualify · median ${miles(r.value)}` : 'Sales',
      r.distances.length ? countBins.map((value,i) => ({label:binLabels[i],value})) : []));
  };
  for (const [ids, update] of [
    [['question-beds'],update7],[['question-min','question-max'],update8],
    [['question-city','question-year'],update9],[['question-campus','question-budget','question-minbeds'],update10],
  ]) {
    for (const id of ids) el(id).addEventListener('input', () => {
      update();
      setAddress({[id]:el(id).value});
    });
    update();
  }
}

function renderInsights(p1) {
  const examples = ['Pittsboro, NC','Champaign, IL','Lafayette, IN'].map(city => p1.find(r => r.name === city));
  const [pittsboro,champaign,lafayette] = examples;
  el('insight-copy').innerHTML = `<article class="insight"><div class="prose"><h3>P1. A missing listing date is never zero days</h3>
    <p>To measure time on market, I subtracted the listing date from the contract date and kept only records with both dates, after applying the valid-price range. This matters because missing dates are uneven across cities. I compared the median from complete records with what would happen if every incomplete record were counted as zero days. This comparison tests one data-handling decision while keeping the price scope fixed.</p>
    <p>In Pittsboro, ${pittsboro.missing} of ${pittsboro.count} valid-price records lack the date pair. The median falls from ${number(pittsboro.correct)} to ${number(pittsboro.zero)} days when missing values become zero. Champaign’s median drops from ${number(champaign.correct)} to ${number(champaign.zero)} days, and Lafayette’s from ${number(lafayette.correct)} to ${number(lafayette.zero)}. The size of the effect depends on both the missing share and the distribution of the complete records.</p>
    <p>The complete-date median answers a narrower question: how long homes with an observed listing and contract date took to go under contract. It cannot describe the speed of homes without a recorded listing history. The count used in Q5 and Q8 makes that distinction visible so that readers can judge how much of the market each median represents.</p></div>
    ${table(['City','Missing date pair','Median, complete dates','Median, blanks as zero'], examples.map(r => [r.name,`${number(r.missing)} / ${number(r.count)}`,days(r.correct),days(r.zero)]))}</article>
    <article class="insight prose"><h3>P2. Working with a coding agent</h3>
    <p>In my coursework, I used pandas and SQLite notebooks to build analyses step by step. A notebook makes it easy to inspect a filtered table, count its rows, check its missing values, and trace a result back to the query that produced it. That matters for this project because several questions use similar-looking inputs with different rules.</p>
    <p>For Campus Comps, I asked Codex to extend an existing repository and match a selected visual concept while implementing the Canvas questions. One concrete example is Q8: changing either endpoint must recompute each city’s median from the eligible rows, update the answer, and keep records with incomplete dates out of the denominator. The agent could wire those pieces into one screen and exercise the controls in a browser. A notebook would have been quicker for inspecting a few boundary records, but would not by itself validate what happened when a visitor typed a new budget or reopened a shared view.</p>
    <p>My preferred workflow for this kind of assignment is to use a coding agent for implementation and a notebook or independent script for numeric checks. Q9 is a good example: a monthly series can look right even when it silently drops sales outside the usual price range. I want a separate count against the source before trusting the chart. That division makes it easier to review changes and explain how each answer was calculated.</p></article>`;
}

function placesOptions(cities,campuses,blank) {
  return (blank ? '<option value="">All campus areas and cities</option>' : '')
    + `<optgroup label="Campus areas">${campuses.map(name => `<option value="campus:${esc(name)}">${esc(name)}</option>`).join('')}</optgroup>
      <optgroup label="Cities">${cities.map(name => `<option value="city:${esc(name)}">${esc(name)}</option>`).join('')}</optgroup>`;
}

function wireHero(fixed, all, valid) {
  el('market-stats').innerHTML = metricRow([
    ['Cities',number(fixed.q1.length)],['Sale records',number(all.length)],
    ['Median valid sale price',money(median(valid.map(r => r.price)))],
  ]);
  const featured = el('featured-city');
  const byCity = new Map(fixed.q1.map(r => [r.name,r]));
  featured.innerHTML = options([...byCity.keys()].sort());
  featured.value = 'Champaign, IL';
  const base = ['Davis, CA','Chapel Hill, NC'];
  const fill = () => {
    const anchors = base.filter(name => name !== featured.value);
    if (anchors.length < 2) anchors.push('Pittsboro, NC');
    const names = [...anchors,featured.value];
    const comparison = names.map(name => byCity.get(name));
    const holder = el('featured-chart');
    if (!holder.querySelector('.featured-bars')) {
      holder.innerHTML = '<p class="chart-axis">Median valid sale price (USD)</p><ul class="featured-bars"></ul>';
    }
    const list = holder.querySelector('ul');
    while (list.children.length < names.length) {
      list.insertAdjacentHTML('beforeend','<li><span class="feature-label"></span><span class="feature-value"></span><span class="feature-track"><i></i></span></li>');
    }
    while (list.children.length > names.length) list.lastElementChild.remove();
    comparison.forEach((row,i) => {
      const bar = list.children[i];
      bar.classList.toggle('focused',row.name === featured.value);
      bar.querySelector('.feature-label').textContent = row.name;
      bar.querySelector('.feature-value').textContent = money(row.value);
      bar.querySelector('i').style.setProperty('--scale', row.value / fixed.q1[0].value);
    });
  };
  featured.addEventListener('change',fill);
  fill();
}

function makeMap(all, outline, place) {
  const project = (lon,lat) => [(lon + 126) / 60 * 850,(51 - lat) / 28 * 405];
  const svg = (outline?.features?.[0]?.geometry.coordinates ?? []).filter(polygon => polygon[0].some(([lon,lat]) =>
    lon > -125 && lon < -66 && lat > 24 && lat < 50))
    .map(polygon => `<path d="${polygon[0].map(([lon,lat],i) => {
      const [x,y] = project(lon,lat);
      return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ')} Z"/>`).join('');
  const points = [...group(all,'city')].sort(([a],[b]) => a.localeCompare(b)).map(([name,sales]) => {
    const [x,y] = project(median(sales.map(r => r.lon)),median(sales.map(r => r.lat)));
    return { name,x,y, px:x,py:y };
  });
  // Separate labels for close city pairs using a repeatable, bounded collision layout.
  for (let i=0;i<points.length;i++) {
    const point = points[i];
    let ring = 0;
    while (points.slice(0,i).some(other => Math.hypot(point.px-other.px,point.py-other.py) < 38)) {
      ring++;
      const angle = ring * 2.4;
      const radius = 15 + 9 * ring;
      point.px = point.x + Math.cos(angle)*radius;
      point.py = point.y + Math.sin(angle)*radius;
    }
  }
  el('map').innerHTML = `<svg viewBox="0 0 850 405" preserveAspectRatio="none" class="map-base" aria-hidden="true">
    <g class="map-land">${svg}</g>
    <g class="map-leaders">${points.map(p => `<line x1="${p.x}" x2="${p.px}" y1="${p.y}" y2="${p.py}"/>`).join('')}</g>
    </svg>${points.map(p => `<button type="button" class="map-pin" title="${esc(p.name)}" aria-label="Filter to ${esc(p.name)}" data-city="${esc(p.name)}" aria-pressed="false" style="left:${p.px/8.5}%;top:${p.py/4.05}%"></button>`).join('')}`;
  el('map').addEventListener('click',event => {
    const pin = event.target.closest('[data-city]');
    if (!pin) return;
    const value = 'city:' + pin.dataset.city;
    place.value = place.value === value ? '' : value;
    place.dispatchEvent(new Event('input',{bubbles:true}));
  });
}

function wireExplore(all, valid, cities, campuses, years, beds, outline) {
  const form = el('filters');
  const entries = ['place','year','beds','priceMin','priceMax','areaMin','areaMax','basement'];
  const place = el('place');
  place.innerHTML = placesOptions(cities,campuses,true);
  el('year').innerHTML = options(years,'All years');
  el('beds').innerHTML = options(beds,'Any bedrooms');
  const ceiling = Math.max(...all.map(r => r.area));
  const low = el('areaLow');
  const high = el('areaHigh');
  for (const slider of [low,high]) slider.max = ceiling;
  const minField = el('areaMin');
  const maxField = el('areaMax');
  const params = new URLSearchParams(location.search);
  for (const key of entries) {
    const field = form.elements.namedItem(key);
    if (params.has(key)) field.value = params.get(key);
  }
  function syncSliders() {
    low.value = minField.value || 0;
    high.value = maxField.value || ceiling;
    low.setAttribute('aria-valuetext',number(Number(low.value))+' square feet');
    high.setAttribute('aria-valuetext',number(Number(high.value))+' square feet');
  }
  function syncNumbers(event) {
    if (Number(low.value)>Number(high.value)) {
      if (event.target === low) high.value = low.value;
      else low.value = high.value;
    }
    minField.value = low.value;
    maxField.value = high.value;
    syncSliders();
  }

  const cmpA = el('compare-a');
  const cmpB = el('compare-b');
  cmpA.innerHTML = cmpB.innerHTML = placesOptions(cities,campuses,false);
  cmpA.value = 'city:Champaign, IL';
  cmpB.value = 'city:Urbana, IL';
  if (params.has('compareA')) cmpA.value = params.get('compareA');
  if (params.has('compareB')) cmpB.value = params.get('compareB');
  if (!cmpA.value) cmpA.value = 'city:Champaign, IL';
  if (!cmpB.value) cmpB.value = 'city:Urbana, IL';
  const cityGroups = group(valid,'city');
  const campusGroups = group(valid,'campus');
  const compare = () => {
    el('compare').innerHTML = [cmpA.value,cmpB.value].map(value => {
      const [kind,name] = value.split(':');
      const sales = (kind === 'city' ? cityGroups : campusGroups).get(name) ?? [];
      return `<div><h4>${esc(name)}</h4>${metricRow([['Median sale price',money(median(sales.map(r => r.price)))],['Sales',number(sales.length)]])}</div>`;
    }).join('');
  };
  makeMap(all,outline,place);
  let data = [];
  let sort = {index:2,direction:-1};
  const headings = ['City','Sales','Median price','Median days'];
  const sortValues = ['name','count','value','days'];
  function updateTable(restoreFocus) {
    const key = sortValues[sort.index];
    data.sort((a,b) => {
      if (typeof a[key] === 'string') return sort.direction * a[key].localeCompare(b[key]);
      if (a[key] === b[key]) return a.name.localeCompare(b.name);
      if (a[key] === null) return 1;
      if (b[key] === null) return -1;
      return sort.direction * (a[key]-b[key]);
    });
    el('explore-table').innerHTML = table(headings,data.map(r => [r.name,number(r.count),money(r.value),r.days == null ? '—' : number(r.days)]),{sort});
    el('download').disabled = !data.length;
    if (restoreFocus) el('explore-table').querySelector(`[data-sort="${sort.index}"]`)?.focus();
  }
  el('explore-table').addEventListener('click',event => {
    const button = event.target.closest('[data-sort]');
    if (!button) return;
    const index = Number(button.dataset.sort);
    sort = {index,direction: index === sort.index ? -sort.direction : (index === 0 ? 1 : -1)};
    updateTable(true);
  });
  el('download').addEventListener('click',() => {
    const cell = value => `"${String(value ?? '').replaceAll('"','""')}"`;
    const csv = [headings,...data.map(r => [r.name,r.count,r.value,r.days])].map(row => row.map(cell).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'campus-comps-filtered-sales.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  });
  const read = () => Object.fromEntries(entries.map(key => [key,form.elements.namedItem(key).value]));
  function writeUrl(settings) {
    setAddress({...settings,compareA:cmpA.value,compareB:cmpB.value});
  }
  function update() {
    syncSliders();
    const settings = read();
    const ordered = (min,max) => min === '' || max === '' || Number(min) <= Number(max);
    const rangesOk = ordered(settings.priceMin,settings.priceMax) && ordered(settings.areaMin,settings.areaMax);
    const sales = rangesOk ? filterExplore(valid,settings) : [];
    const byCity = group(sales,'city');
    const sorted = summary(sales,'city');
    data = sorted.map(r => ({...r,days:median(byCity.get(r.name).map(sale => sale.days))}));
    const med = median(sales.map(r => r.price));
    el('explore-stats').innerHTML = metricRow([['Matching sales',number(sales.length)],
      ['Median sale price',money(med)],['Median days on market',days(median(sales.map(r => r.days)))]])
      + (sales.length ? '' : `<p class="empty">${rangesOk ? empty + ' Try widening the range or resetting the filters.' : 'A minimum is greater than its maximum. Update the range to continue.'}</p>`);
    for (const pin of el('map').querySelectorAll('[data-city]')) {
      const selected = settings.place === 'city:'+pin.dataset.city;
      pin.setAttribute('aria-pressed',String(selected));
      pin.classList.toggle('quiet',!byCity.has(pin.dataset.city));
    }
    el('map-selection').textContent = (settings.place ? settings.place.split(':')[1] : 'All locations')
      + ' · Map points use the median coordinates of each city’s sales.';
    updateTable(false);
    writeUrl(settings);
  }
  let frame;
  form.addEventListener('submit',event => event.preventDefault());
  form.addEventListener('input',event => {
    if (event.target === low || event.target === high) syncNumbers(event);
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(update);
  });
  el('reset-filters').addEventListener('click',() => {
    form.reset();
    update();
  });
  for (const input of [cmpA,cmpB]) input.addEventListener('change',() => { compare(); writeUrl(read()); });
  el('share').addEventListener('click',async () => {
    const url = new URL(location.href);
    url.hash = 'explore';
    try {
      await navigator.clipboard.writeText(url.href);
      el('share-status').textContent = 'Link copied.';
    } catch {
      el('share-status').textContent = 'Copy the address from your browser.';
    }
  });
  update();
  compare();
}

function wireTheme() {
  const button = el('theme');
  let saved;
  try { saved = localStorage.getItem('campus-theme'); } catch {}
  function theme(dark) {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    button.setAttribute('aria-pressed',String(dark));
    button.textContent = dark ? 'Light mode' : 'Dark mode';
  }
  theme(saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  button.addEventListener('click',() => {
    const dark = document.documentElement.dataset.theme !== 'dark';
    theme(dark);
    try { localStorage.setItem('campus-theme',dark ? 'dark' : 'light'); } catch {}
  });
}

async function load() {
  wireTheme();
  const readJson = async path => {
    const response = await fetch(path);
    if (!response.ok) throw new Error(path + ' returned ' + response.status);
    return response.json();
  };
  const [packed,outline] = await Promise.all([readJson('./data/part2_sales.json'),readJson('./assets/us-outline.geojson').catch(() => null)]);
  const all = unpack(packed);
  const valid = all.filter(validPrice);
  const fixed = fixedQuestions(all);
  const labels = key => [...new Set(all.map(r => r[key]))].filter(value => value != null);
  const cities = labels('city').sort();
  const campuses = labels('campus').sort();
  const years = labels('year').sort().reverse();
  const beds = labels('beds').sort((a,b) => a-b);
  wireHero(fixed,all,valid);
  wireQuestions(all,valid,fixed,cities,campuses,years,beds);
  wireExplore(all,valid,cities,campuses,years,beds,outline);
  renderInsights(fixed.p1);
  el('content').hidden = false;
  el('loading').hidden = true;
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

load().catch(error => {
  console.error(error);
  el('loading').textContent = 'The data could not be loaded. Refresh the page to try again.';
});
