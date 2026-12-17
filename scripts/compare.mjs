import * as adhan from "adhan";
const { Coordinates, CalculationMethod, PrayerTimes, Madhab } = adhan;

const BASE = "https://www.esa.gov.eg/monthlymwaket.aspx";
const hidden = (h, n) => (h.match(new RegExp(`<input type="hidden" name="${n}"[^>]*value="([^"]*)"`)) || [, ""])[1];

async function getMonth(city, month) {
  const h = await fetch(BASE).then(r => r.text());
  const body = new URLSearchParams({
    __EVENTTARGET: "", __EVENTARGUMENT: "",
    __VIEWSTATE: hidden(h, "__VIEWSTATE"), __VIEWSTATEGENERATOR: hidden(h, "__VIEWSTATEGENERATOR"),
    __EVENTVALIDATION: hidden(h, "__EVENTVALIDATION"),
    "ctl00$placeholder1$DropDownList1": city, "ctl00$placeholder1$DropDownList2": String(month),
  });
  const r = await fetch(BASE, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", referer: BASE }, body: body.toString() });
  const rows = [];
  for (const m of (await r.text()).matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
    const cells = [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(x => x[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim());
    if (cells.length >= 9 && /^\d{4}-\d{2}-\d{2}$/.test(cells[1])) rows.push(cells);
  }
  return rows;
}

const tz = (d) => {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).formatToParts(d);
  const g = (t) => +p.find(x => x.type === t).value;
  return g("hour") % 24 * 3600 + g("minute") * 60 + g("second");
};

const parseOfficial = (s) => {
  const m = s.match(/(\d+):(\d+)\s*([صم])/);
  if (!m) return null;
  let h = +m[1];
  if (m[3] === "م" && h !== 12) h += 12;
  if (m[3] === "ص" && h === 12) h = 0;
  return h * 60 + +m[2];
};

const rows = await getMonth("القـاهـرة", 12);
const coords = new Coordinates(30.0444, 31.2357);
const params = CalculationMethod.Egyptian();
params.madhab = Madhab.Shafi;
const names = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
const per = Object.fromEntries(names.map(n => [n, { floor: 0, round: 0, ceil: 0, total: 0, diffs: {} }]));
const detail = [];
for (const cells of rows) {
  const [, date, , ...times] = cells;
  const [y, mo, d] = date.split("-").map(Number);
  const pt = new PrayerTimes(coords, new Date(Date.UTC(y, mo - 1, d, 12)), params);
  const offs = times.map(parseOfficial);
  const comp = names.map(n => tz(pt[n]));
  detail.push({ date, off: times, comp: comp.map(s => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`) });
  names.forEach((n, i) => {
    if (offs[i] == null) return;
    const exact = comp[i] / 60;
    const st = per[n];
    st.total++;
    st.floor += Math.floor(exact) === offs[i] ? 1 : 0;
    st.round += Math.round(exact) === offs[i] ? 1 : 0;
    st.ceil += Math.ceil(exact) === offs[i] ? 1 : 0;
    const diff = Math.floor(exact) - offs[i];
    st.diffs[diff] = (st.diffs[diff] || 0) + 1;
  });
}
console.log(JSON.stringify({ rows: rows.length, per, detail: detail.slice(0, 3) }, null, 1));
