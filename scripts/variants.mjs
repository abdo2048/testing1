import * as adhan from "adhan";
const { Coordinates, CalculationMethod, PrayerTimes, Madhab, Rounding } = adhan;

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
    const c = [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(x => x[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim());
    if (c.length >= 9 && /^\d{4}-\d{2}-\d{2}$/.test(c[1])) rows.push(c);
  }
  return rows;
}
const tzsec = (d) => {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).formatToParts(d);
  const g = t => +p.find(x => x.type === t).value;
  return (g("hour") % 24) * 3600 + g("minute") * 60 + g("second");
};
const parse = (s) => {
  const m = s.match(/(\d+):(\d+)\s*([صم])/);
  if (!m) return null;
  let h = +m[1];
  if (m[3] === "م" && h !== 12) h += 12;
  if (m[3] === "ص" && h === 12) h = 0;
  return h * 60 + +m[2];
};
const names = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
const cities = { "القـاهـرة": [30.0444, 31.2357], "الأسكندرية": [31.2001, 29.9187], "أســوان": [24.0889, 32.8998], "مطـروح": [31.3543, 27.2373], "الغردقـة": [27.2579, 33.8116] };
const variants = {
  "nearest,dhuhr0": { rounding: Rounding.Nearest, dhuhr: 0 },
  "none,dhuhr0": { rounding: Rounding.None, dhuhr: 0 },
  "up,dhuhr0": { rounding: Rounding.Up, dhuhr: 0 },
  "nearest,dhuhr-1": { rounding: Rounding.Nearest, dhuhr: -1 },
};
const res = {};
for (const [label, v] of Object.entries(variants)) res[label] = Object.fromEntries(names.map(n => [n, { exact: 0, total: 0, hist: {} }]));
for (const [city, ll] of Object.entries(cities)) {
  const rows = await getMonth(city, 12);
  for (const row of rows) {
    const [y, mo, d] = row[1].split("-").map(Number);
    const off = row.slice(3, 9).map(parse);
    for (const [label, v] of Object.entries(variants)) {
      const params = CalculationMethod.Egyptian();
      params.madhab = Madhab.Shafi;
      params.rounding = v.rounding;
      params.adjustments.dhuhr = v.dhuhr;
      params.methodAdjustments.dhuhr = 0;
      const pt = new PrayerTimes(new Coordinates(ll[0], ll[1]), new Date(Date.UTC(y, mo - 1, d, 12)), params);
      names.forEach((n, i) => {
        if (off[i] == null) return;
        const mins = Math.floor(tzsec(pt[n]) / 60);
        const diff = mins - off[i];
        const st = res[label][n];
        st.total++;
        if (diff === 0) st.exact++;
        st.hist[diff] = (st.hist[diff] || 0) + 1;
      });
    }
  }
}
console.log(JSON.stringify(res, null, 1));
