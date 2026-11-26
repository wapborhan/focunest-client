"use client";
import { useEffect, useMemo, useState } from "react";
import { computePrayerTimes, getCity } from "@/lib/ibadat/prayer-times";

export function usePrayerTimes(date, cityKey = "dhaka", school = 1) {
  const city = getCity(cityKey);
  const fallback = useMemo(
    () => computePrayerTimes(date, { lat: city.lat, lng: city.lng, tz: 6, school }),
    [date, city.lat, city.lng, school]
  );

  const [state, setState] = useState({ times: fallback, source: "local" });

  useEffect(() => {
    setState({ times: fallback, source: "local" });
    let cancelled = false;
    fetch(`/api/ibadat/prayer-times?date=${date}&city=${city.key}&school=${school}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.times) {
          setState({ times: data.times, source: data.source || "aladhan" });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [date, city.key, school, fallback]);

  return state;
}
