// Map lookups on free OpenStreetMap services:
//  - Nominatim (address search): https://operations.osmfoundation.org/policies/nominatim/ — max 1 request/second
//  - Valhalla (routing): https://valhalla1.openstreetmap.de
// No API keys. Requests go straight from the user's browser.

const NOM = 'https://nominatim.openstreetmap.org';
const VALHALLA = 'https://valhalla1.openstreetmap.de/route?json=';

let lastNominatim = 0;
const cache = new Map();

async function nominatim(path, params) {
  const url = `${NOM}/${path}?` + new URLSearchParams({ format: 'json', 'accept-language': 'he,en', ...params });
  if (cache.has(url)) return cache.get(url);
  const wait = lastNominatim + 1100 - Date.now(); // respect the 1 request/second policy
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  lastNominatim = Date.now();
  const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('Address search failed (' + r.status + ')');
  const j = await r.json();
  cache.set(url, j);
  if (cache.size > 300) cache.delete(cache.keys().next().value);
  return j;
}

export function meters(a, b) {
  const dx = (a.lon - b.lon) * 111320 * Math.cos((a.lat * Math.PI) / 180);
  const dy = (a.lat - b.lat) * 110540;
  return Math.hypot(dx, dy);
}

const box = (o, d = 0.08) => `${o.lon - d},${o.lat + d},${o.lon + d},${o.lat - d}`;
const isRoad = r => r.class === 'highway' || r.addresstype === 'road' || r.type === 'house' || r.class === 'place' || r.class === 'building';

function cityOf(r) {
  const a = r.address || {};
  return a.city || a.town || a.village || a.suburb || '';
}

// Home address typed in settings -> { lat, lon, label }
export async function geocodeAddress(q) {
  const res = await nominatim('search', { q, limit: 1, addressdetails: 1 });
  if (!res.length) return null;
  return { lat: +res[0].lat, lon: +res[0].lon, label: res[0].display_name };
}

// One street (optionally with house number) -> { lat, lon, city } nearest to origin, preferring `city`
export async function findStreet(street, number, city, origin) {
  const q = number ? `${number} ${street}` : street;
  let res = [];
  if (city) res = (await nominatim('search', { street: q, city, limit: 5, addressdetails: 1 })).filter(isRoad);
  if (!res.length) res = (await nominatim('search', { q, viewbox: box(origin), bounded: 1, limit: 8, addressdetails: 1 })).filter(isRoad);
  if (!res.length && number) return findStreet(street, undefined, city, origin);
  if (!res.length) return null;
  const pts = res.map(r => ({ lat: +r.lat, lon: +r.lon, city: cityOf(r) }));
  pts.sort((a, b) => meters(a, origin) - meters(b, origin));
  return pts[0];
}

function linePoints(results) {
  const pts = [];
  for (const r of results) {
    if (r.class !== 'highway') continue;
    const g = r.geojson || {};
    const add = p => pts.push({ lon: p[0], lat: p[1], city: cityOf(r) });
    if (g.type === 'LineString') g.coordinates.forEach(add);
    else if (g.type === 'MultiLineString') g.coordinates.flat().forEach(add);
    else if (g.type === 'Point') add(g.coordinates);
  }
  return pts;
}

async function streetLines(street, city, origin) {
  let pts = [];
  if (city) pts = linePoints(await nominatim('search', { street, city, limit: 10, polygon_geojson: 1, addressdetails: 1 }));
  if (!pts.length) pts = linePoints(await nominatim('search', { q: street, viewbox: box(origin), bounded: 1, limit: 10, polygon_geojson: 1, addressdetails: 1 }));
  return pts;
}

// Corner of two streets -> the point where they meet (closest points within 150 m), or null
export async function findCorner(a, b, city, origin) {
  const pa = await streetLines(a, city, origin);
  const pb = pa.length ? await streetLines(b, city, origin) : [];
  let best = null;
  for (const p of pa) for (const q of pb) {
    const d = meters(p, q);
    if (!best || d < best.d) best = { d, p, q };
  }
  if (!best || best.d > 150) return null;
  return { lat: (best.p.lat + best.q.lat) / 2, lon: (best.p.lon + best.q.lon) / 2, city: best.p.city };
}

// Travel distance and time from origin to dest. Falls back to a straight-line estimate if routing is down.
const SPEED = { pedestrian: 80, bicycle: 250, motorcycle: 500, auto: 450 }; // metres per minute, for the fallback
export async function route(origin, dest, mode) {
  const body = {
    locations: [{ lat: origin.lat, lon: origin.lon }, { lat: dest.lat, lon: dest.lon }],
    costing: mode,
    directions_type: 'none'
  };
  try {
    const r = await fetch(VALHALLA + encodeURIComponent(JSON.stringify(body)), { signal: AbortSignal.timeout(12000) });
    const j = await r.json();
    const s = j.trip?.summary;
    if (s) return { km: s.length, min: s.time / 60, approx: false };
  } catch { /* fall through */ }
  const km = (meters(origin, dest) * 1.3) / 1000;
  return { km, min: (km * 1000) / (SPEED[mode] || 80), approx: true };
}
