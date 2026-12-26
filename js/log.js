// The record of one or more cracks, kept in this browser only. No DOM here, so the rules can be tested.
import { movement } from './measure.js';
export const FLOOR = .1; // mm: smaller movements are never reported, whatever the numbers say
const DAY = 864e5;
/** Everything the page says about a crack: movement of each visit from the first one, and whether it is more than chance. */
export function history(visits) {
  const V = [...visits].sort((a, b) => a.t - b.t); if (!V.length) return { rows: [], state: 'empty' };
  const rows = V.map((v, i) => { const m = i ? movement(V[0].r, v.r) : { open: 0, slip: 0, out: 0, size: 0, turn: 0, paper: 0, sd: v.r.sd }, limit = Math.max(FLOOR, 3 * m.sd); return { ...m, t: v.t, limit, real: i > 0 && m.size > limit, outReal: i > 0 && Math.abs(m.out) > Math.max(3 * FLOOR, 3 * Math.hypot(v.r.sdOut, V[0].r.sdOut)) }; });
  const last = rows.at(-1), span = (last.t - rows[0].t) / DAY; let rate = null;
  if (rows.length >= 3 && span >= 28) { const n = rows.length, mt = rows.reduce((s, r) => s + r.t, 0) / n, mo = rows.reduce((s, r) => s + r.open, 0) / n; rate = rows.reduce((s, r) => s + (r.t - mt) * (r.open - mo), 0) / rows.reduce((s, r) => s + (r.t - mt) ** 2, 0) * DAY * 30.44; }
  return { rows, last, span, rate, state: rows.length < 2 ? 'first' : last.real ? 'moved' : 'still' };
}
/** What is wrong with a set of photos, as a code for the page, or null. first is the first visit's reading. */
export function trouble(r, first) {
  if (!r) return 'read'; if (r.pxmm < 3.2) return 'far'; if (r.rms > .7) return 'bent'; if (r.n < 3) return 'few'; if (r.spread < 9) return 'side';
  if (first && Math.abs(r.base / first.base - 1) > .012) return 'loose'; return null;
}
export const CITIES = { almaty: [43.24, 76.89], shymkent: [42.32, 69.59], taraz: [42.9, 71.37], taldykorgan: [45.02, 78.37], oskemen: [49.95, 82.61], astana: [51.13, 71.43], bishkek: [42.87, 74.59], tashkent: [41.31, 69.28], istanbul: [41.01, 28.98] };
const rad = Math.PI / 180;
export const km = ([a, b], [c, d]) => 12742 * Math.asin(Math.sqrt(Math.sin((c - a) * rad / 2) ** 2 + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin((d - b) * rad / 2) ** 2));
export const quakeUrl = ([lat, lon], from) => `https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&orderby=time&limit=60&minmagnitude=4&latitude=${lat}&longitude=${lon}&maxradiuskm=300&starttime=${new Date(from).toISOString().slice(0, 10)}`;
export const quakes = (geo, place) => geo.features.map(f => ({ t: f.properties.time, mag: f.properties.mag, km: Math.round(km(place, [f.geometry.coordinates[1], f.geometry.coordinates[0]])), url: f.properties.url })).filter(q => q.mag >= 5 || q.km < 120);
