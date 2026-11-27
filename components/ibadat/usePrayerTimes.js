"use client";
import { useEffect, useMemo, useState } from "react";
import { computePrayerTimes, getCity } from "@/lib/ibadat/prayer-times";

const CACHE_PREFIX = "focunest:prayer-times:";
const inflight = new Map();

function readCached(key) {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.times ? parsed : null;
  } catch {
    return null;
  }
}

function writeCached(key, value) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

export function usePrayerTimes(date, cityKey = "dhaka", school = 1) {
  const city = getCity(cityKey);
  const fallback = useMemo(
    () => computePrayerTimes(date, { lat: city.lat, lng: city.lng, tz: 6, school }),
    [date, city.lat, city.lng, school]
  );
  const cacheKey = `${CACHE_PREFIX}${date}:${city.key}:${school}`;

  const [state, setState] = useState(() => readCached(cacheKey) ?? { times: fallback, source: "local" });

  useEffect(() => {
    const cached = readCached(cacheKey);
    if (cached) {
      setState(cached);
      return;
    }

    setState({ times: fallback, source: "local" });
    let cancelled = false;

    let req = inflight.get(cacheKey);
    if (!req) {
      req = fetch(`/api/ibadat/prayer-times?date=${date}&city=${city.key}&school=${school}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!data?.times) return null;
          const next = { times: data.times, source: data.source || "aladhan" };
          writeCached(cacheKey, next);
          return next;
        })
        .catch(() => null)
        .finally(() => {
          inflight.delete(cacheKey);
        });
      inflight.set(cacheKey, req);
    }

    req.then((next) => {
      if (!cancelled && next) {
        setState(next);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [cacheKey, date, city.key, school, fallback]);

  return state;
}
