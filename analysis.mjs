export const bounds = Object.freeze({ min: 10000, max: 5000000 });

export function unpack({ fields, rows }) {
  return rows.map(values => {
    const row = Object.fromEntries(fields.map((field, index) => [field, values[index]]));
    return {
      city: row.city, campus: row.university, year: row.sale_date?.slice(0, 4),
      month: Number(row.sale_date?.slice(5, 7)), price: row.sale_price,
      beds: row.beds, area: row.living_area_sqft, miles: row.miles_to_campus,
      basement: row.has_basement, tax: row.tax_annual_amount, days: row.days_on_market,
      lat: row.latitude, lon: row.longitude,
    };
  });
}

export function group(rows, key) {
  const groups = new Map();
  for (const row of rows) {
    const value = row[key];
    if (!groups.has(value)) groups.set(value, []);
    groups.get(value).push(row);
  }
  return groups;
}

export function median(numbers) {
  const sorted = numbers.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

const sum = numbers => numbers.reduce((a, b) => a + b, 0);
const mean = numbers => sum(numbers) / numbers.length;
export const validPrice = ({ price }) => price >= bounds.min && price <= bounds.max;

export function summary(rows, key, metric = 'price') {
  return Array.from(group(rows, key), ([name, sales]) => {
    const values = sales.map(r => r[metric]).filter(Number.isFinite);
    return { name, value: median(values), count: values.length };
  }).filter(r => r.count).sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
}

function means(rows) {
  return Array.from(group(rows, 'city'), ([name, sales]) => {
    const prices = sales.map(r => r.price);
    const average = mean(prices);
    const middle = median(prices);
    return { name, mean: average, median: middle, gap: (average - middle) / middle };
  }).sort((a, b) => b.mean - a.mean || a.name.localeCompare(b.name));
}

function rank(rows) {
  let value;
  let position;
  return new Map(rows.map((row, i) => {
    if (row.mean !== value) position = i + 1;
    value = row.mean;
    return [row.name, position];
  }));
}

export function fixedQuestions(all) {
  const valid = all.filter(validPrice);
  const rawMeans = means(all);
  const scopedMeans = means(valid);
  const rawRank = rank(rawMeans);
  const validRank = rank(scopedMeans);
  const rawCities = group(all, 'city');
  const rawByName = new Map(rawMeans.map(r => [r.name, r]));
  const scopedByName = new Map(scopedMeans.map(r => [r.name, r]));
  const q2 = [...rawMeans].sort((a, b) => b.gap - a.gap);
  const largestGaps = q2.filter(city => city.gap === q2[0].gap);
  const q3 = rawMeans.map(r => ({
    name: r.name, raw: rawRank.get(r.name), valid: validRank.get(r.name),
    rawMean: r.mean, validMean: scopedByName.get(r.name).mean,
  }));
  const q4 = Array.from(group(valid, 'campus'), ([name, rows]) => {
    const inYear = year => median(rows.filter(sale => sale.year === year).map(sale => sale.price));
    const p2024 = inYear('2024');
    const p2025 = inYear('2025');
    return { name, p2024, p2025, value: (p2025 - p2024) / p2024 };
  }).sort((a, b) => b.value - a.value);
  const q5 = summary(valid, 'campus', 'days');
  const tagged = valid.filter(r => r.tax > 0 && 10 * r.tax < r.price);
  const q6 = Array.from(group(tagged, 'campus'), ([name, sales]) => {
    const taxes = sum(sales.map(r => r.tax));
    const prices = sum(sales.map(r => r.price));
    return { name, value: taxes / prices, taxes, prices, count: sales.length };
  }).sort((a, b) => b.value - a.value);
  const extremes = largestGaps.map(({ name }) => {
    const sales = rawCities.get(name);
    return { name, max: Math.max(...sales.map(sale => sale.price)), raw: rawByName.get(name),
      valid: scopedByName.get(name), excluded: sales.filter(sale => !validPrice(sale)).length,
      removedHigh: sales.filter(sale => sale.price > bounds.max).length,
      count: sales.length };
  });
  const p1 = Array.from(group(valid, 'city'), ([name, sales]) => ({
    name, count: sales.length, missing: sales.filter(r => r.days === null).length,
    correct: median(sales.map(r => r.days)), zero: median(sales.map(r => r.days ?? 0)),
  })).sort((a, b) => b.missing / b.count - a.missing / a.count);
  return { q1: summary(valid, 'city'), q2, q3, q4, q5, q6, extremes, p1 };
}

export function q7(valid, beds) {
  return summary(valid.filter(r => r.beds === beds), 'city').reverse();
}

export function q8(valid, min, max) {
  return summary(valid.filter(r => r.price >= min && r.price <= max), 'city', 'days').reverse();
}

export function q9(all, city, year) {
  const counts = Array(12).fill(0);
  for (const row of all) {
    if (row.city === city && row.year === year && row.month >= 1 && row.month <= 12) counts[row.month - 1]++;
  }
  return counts;
}

export function q10(valid, campus, budget, bedrooms) {
  const matches = valid.filter(r => r.campus === campus && r.price <= budget && r.beds >= bedrooms);
  const distances = matches.map(r => r.miles).filter(Number.isFinite);
  return { count: matches.length, value: median(distances), distances };
}

// Upper cuts are exclusive. These are display bands, never additional filters.
export function priceBands(sales) {
  const cuts = [200000, 300000, 400000, 500000, 750000, 1000000];
  const bins = [...cuts, Infinity].map((upper, i) => ({
    lower: cuts[i - 1] ?? bounds.min, upper, value: 0,
  }));
  for (const sale of sales) bins.find(bin => sale.price < bin.upper).value++;
  return bins;
}

export function filterExplore(rows, settings) {
  const { place, year, beds, priceMin, priceMax, areaMin, areaMax, basement } = settings;
  const hasArea = areaMin !== '' || areaMax !== '';
  return rows.filter(r =>
    (!place || place === 'city:' + r.city || place === 'campus:' + r.campus)
    && (!year || year === r.year)
    && (beds === '' || r.beds === Number(beds))
    && (priceMin === '' || r.price >= Number(priceMin))
    && (priceMax === '' || r.price <= Number(priceMax))
    && (!hasArea || (r.area !== null && (areaMin === '' || r.area >= Number(areaMin))
      && (areaMax === '' || r.area <= Number(areaMax))))
    && (!basement || (basement === 'unknown' ? r.basement === null : r.basement === Number(basement))),
  );
}
