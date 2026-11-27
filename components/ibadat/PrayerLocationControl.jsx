"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/client-api";
import { BD_CITIES } from "@/lib/ibadat/prayer-times";
import { useLanguage } from "@/components/layout/LanguageProvider";

const LOC_KEY = "focunest:prayer-location";

export default function PrayerLocationControl({ compact = false, initialCity, initialSchool }) {
  const router = useRouter();
  const { lang } = useLanguage();
  const [city, setCity] = useState(initialCity || "dhaka");
  const [school, setSchool] = useState(initialSchool ?? 1);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialCity) {
      setCity(initialCity);
      return;
    }
    try {
      const cached = JSON.parse(localStorage.getItem(LOC_KEY) || "null");
      if (cached?.city) setCity(cached.city);
      if (cached?.school !== undefined) setSchool(cached.school);
    } catch {
      // ignore
    }
    api("/api/ibadat/settings")
      .then((s) => {
        if (s?.prayerCity) setCity(s.prayerCity);
        if (s?.prayerSchool !== undefined) setSchool(s.prayerSchool);
        try {
          localStorage.setItem(
            LOC_KEY,
            JSON.stringify({ city: s?.prayerCity || "dhaka", school: s?.prayerSchool ?? 1 })
          );
        } catch {
          // ignore
        }
      })
      .catch(() => {});
  }, [initialCity]);

  const update = async (patch) => {
    const nextCity = patch.prayerCity ?? city;
    const nextSchool = patch.prayerSchool ?? school;
    setCity(nextCity);
    setSchool(nextSchool);
    try {
      localStorage.setItem(LOC_KEY, JSON.stringify({ city: nextCity, school: nextSchool }));
    } catch {
      // ignore
    }
    setSaving(true);
    try {
      await api("/api/ibadat/settings", { method: "PUT", body: patch });
      toast.success(lang === "bn" ? "অবস্থান আপডেট হয়েছে" : "Location updated");
      router.refresh();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (compact) {
    return (
      <label className="hidden items-center gap-1.5 rounded-xl border border-line bg-surface-2 px-2.5 py-1.5 text-xs text-muted sm:inline-flex">
        <MapPin size={13} className="shrink-0 text-primary" aria-hidden />
        <select
          aria-label={lang === "bn" ? "শহর নির্বাচন" : "Select city"}
          value={city}
          disabled={saving}
          onChange={(e) => update({ prayerCity: e.target.value })}
          className="bg-transparent text-xs font-medium text-ink focus:outline-none [&>option]:bg-surface [&>option]:text-ink"
        >
          {BD_CITIES.map((c) => (
            <option key={c.key} value={c.key}>
              {lang === "bn" ? c.bn : c.en}
            </option>
          ))}
        </select>
      </label>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label className="lbl" htmlFor="settings-prayer-city">
          {lang === "bn" ? "নামাজের শহর" : "Prayer City"}
        </label>
        <select
          id="settings-prayer-city"
          value={city}
          disabled={saving}
          onChange={(e) => update({ prayerCity: e.target.value })}
          className="field"
        >
          {BD_CITIES.map((c) => (
            <option key={c.key} value={c.key}>
              {lang === "bn" ? c.bn : c.en}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="lbl" htmlFor="settings-prayer-school">
          {lang === "bn" ? "আসর মাযহাব" : "Asr Method"}
        </label>
        <select
          id="settings-prayer-school"
          value={school}
          disabled={saving}
          onChange={(e) => update({ prayerSchool: Number(e.target.value) })}
          className="field"
        >
          <option value={1}>{lang === "bn" ? "হানাফি" : "Hanafi"}</option>
          <option value={0}>{lang === "bn" ? "শাফিঈ / স্ট্যান্ডার্ড" : "Standard / Shafi'i"}</option>
        </select>
      </div>
    </div>
  );
}
