const BASE = 'https://api.misrquran.gov.eg';
const CAIRO = 'lat=30.0444&lng=31.2357&dayLightSaving=false&timezone=Africa%2FCairo';

const urls = [
  `/api/PrayerTimes/GetTodaysTimes?${CAIRO}`,
  `/api/PrayerTimes/GetTodaysTimes?lat=30.0444&lng=31.2357&dayLightSaving=true&timezone=Africa%2FCairo`,
  `/api/PrayerTimes/GetTodaysTimes?lat=24.0889&lng=32.8998&dayLightSaving=false&timezone=Africa%2FCairo`,
  `/api/PrayerTimes/GetTimes?${CAIRO}`,
  `/api/PrayerTimes/GetTimes?${CAIRO}&date=2026-12-07`,
  `/api/PrayerTimes/GetMonthlyTimes?${CAIRO}`,
  `/api/PrayerTimes/GetMonthlyTimes?${CAIRO}&year=2026&month=12`,
  `/api/PrayerTimes/GetYearlyTimes?${CAIRO}&year=2026`,
  `/api/PrayerTimes?${CAIRO}`,
  `/api/PrayerTimes/GetTimes?${CAIRO}&date=2027-03-15`,
  `/swagger/v1/swagger.json`,
  `/swagger/index.html`,
  `/api/values`,
];

for (const u of urls) {
  try {
    const r = await fetch(BASE + u, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const t = await r.text();
    console.log(`\n=== ${r.status} ${r.headers.get('content-type')} len=${t.length}\n${u}`);
    console.log(t.slice(0, 420).replace(/\s+/g, ' '));
  } catch (e) {
    console.log(`\n=== ERR ${u} :: ${e.message}`);
  }
}
