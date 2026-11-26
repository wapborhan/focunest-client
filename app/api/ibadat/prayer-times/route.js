import { route } from "@/lib/api";
import { dhakaToday } from "@/lib/dates";
import { ymdSchema } from "@/lib/schemas/ibadat";
import { aladhanTimingsToWindows, computePrayerTimes, getCity } from "@/lib/ibadat/prayer-times";

export const GET = route(async ({ req }) => {
  const sp = new URL(req.url).searchParams;
  const parsedDate = ymdSchema.safeParse(sp.get("date"));
  const date = parsedDate.success ? parsedDate.data : dhakaToday();
  const city = getCity(sp.get("city"));
  const school = sp.get("school") === "0" ? 0 : 1;

  const [y, m, d] = date.split("-");
  const aladhanDate = `${d}-${m}-${y}`;
  const url = `https://api.aladhan.com/v1/timings/${aladhanDate}?latitude=${city.lat}&longitude=${city.lng}&method=1&school=${school}`;

  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(4000),
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      if (json?.data?.timings) {
        return {
          source: "aladhan",
          city: city.key,
          school,
          times: aladhanTimingsToWindows(json.data.timings),
        };
      }
    }
  } catch {
    // Fall back to local astronomical calculation when offline or timed out
  }

  return {
    source: "local",
    city: city.key,
    school,
    times: computePrayerTimes(date, { lat: city.lat, lng: city.lng, tz: 6, school }),
  };
});
