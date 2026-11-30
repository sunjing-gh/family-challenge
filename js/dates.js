// Dates are stored as local wall-clock strings: "YYYY-MM-DD" for days and
// "YYYY-MM-DDTHH:MM" for moments. The whole family lives in one time zone,
// so this keeps the CSV files easy to read and edit by hand.

const pad = n => String(n).padStart(2, '0');

export function localDay(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function localMoment(d = new Date()) {
  return `${localDay(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function dayOf(moment) { return String(moment || '').slice(0, 10); }

// Whole-day arithmetic on "YYYY-MM-DD" strings, independent of time zone.
export function dayNum(day) {
  const [y, m, d] = String(day).slice(0, 10).split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}
export function numDay(n) {
  const d = new Date(n * 86400000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
export function addDays(day, n) { return numDay(dayNum(day) + n); }
export function daysBetween(a, b) { return dayNum(b) - dayNum(a); }

// Monday of the week that holds `day`.
export function weekStart(day) {
  const n = dayNum(day);
  const dow = (new Date(n * 86400000).getUTCDay() + 6) % 7; // Mon=0
  return numDay(n - dow);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOWS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function prettyDay(day) {
  const n = dayNum(day);
  const d = new Date(n * 86400000);
  return `${DOWS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}
export function shortDay(day) {
  const d = new Date(dayNum(day) * 86400000);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}
export function prettyMoment(m) {
  const t = String(m || '').slice(11, 16);
  return t ? `${prettyDay(m)}, ${t}` : prettyDay(m);
}
