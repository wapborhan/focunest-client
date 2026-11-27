"use client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LogOut, Globe2, Languages, MapPin, ShieldCheck, Palette } from "lucide-react";
import { signOutEverywhere } from "@/lib/firebase-client";
import { ThemeChoice } from "./ThemeSwitcher";
import { useLanguage } from "./LanguageProvider";
import PrayerLocationControl from "@/components/ibadat/PrayerLocationControl";
import { WEEK_START, TZ } from "@/lib/dates";

export default function SettingsView({ user, prayerCity, prayerSchool }) {
  const router = useRouter();
  const { lang, setLang, t } = useLanguage();
  const s = t.settings;

  async function logout() {
    try {
      await signOutEverywhere();
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error(s.signOutErr);
    }
  }

  const rows = [
    [s.currency, s.currencyVal],
    [s.timezone, TZ],
    [s.weekStart, WEEK_START === 6 ? s.saturday : WEEK_START === 1 ? s.monday : `Day ${WEEK_START}`],
    [s.negativeBalances, s.negativeBalancesVal],
  ];

  const initials = (user.name || user.email || "U").slice(0, 2).toUpperCase();

  return (
    <div className="max-w-4xl space-y-5">
      {/* Profile Hero */}
      <section className="card animate-fade-up overflow-hidden border-emerald-600/20">
        <div className="relative bg-gradient-to-br from-emerald-950 via-[#0c3a34] to-[#0b4f49] p-6 text-white">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-amber-400/15 blur-2xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              {user.picture ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={user.picture}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-2 ring-white/30"
                />
              ) : (
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/15 text-lg font-bold text-white ring-2 ring-white/25">
                  {initials}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-lg font-bold tracking-tight">{user.name}</p>
                <p className="truncate text-sm text-emerald-100/80">{user.email}</p>
              </div>
            </div>
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-emerald-100">
              Google
            </span>
          </div>
        </div>
        <p className="px-5 py-3 text-xs text-muted">{s.googleNote}</p>
      </section>

      {/* Main Bento Grid */}
      <div className="grid gap-5 md:grid-cols-2">
        {/* Appearance */}
        <section style={{ "--i": 1 }} className="card animate-fade-up p-5">
          <h2 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
            <Palette size={18} className="text-primary" aria-hidden />
            {s.appearance}
          </h2>
          <p className="mb-4 text-xs text-muted">{s.appearanceDesc}</p>
          <ThemeChoice />
        </section>

        {/* Language */}
        <section style={{ "--i": 2 }} className="card animate-fade-up flex flex-col justify-between p-5">
          <div>
            <h2 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
              <Languages size={18} className="text-primary" aria-hidden />
              {lang === "bn" ? "ভাষা" : "Language"}
            </h2>
            <p className="mb-4 text-xs text-muted">
              {lang === "bn"
                ? "অ্যাপের ইন্টারফেসের ভাষা নির্বাচন করুন।"
                : "Choose your preferred display language across the app."}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface-2 p-1.5">
            {[
              { key: "en", label: "English" },
              { key: "bn", label: "বাংলা" },
            ].map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setLang(opt.key)}
                className={`rounded-lg py-2 text-xs font-medium transition ${
                  lang === opt.key
                    ? "bg-surface text-primary shadow-sm ring-1 ring-line"
                    : "text-muted hover:text-ink"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Prayer Location & Method */}
      <section style={{ "--i": 3 }} className="card animate-fade-up p-5">
        <h2 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
          <MapPin size={18} className="text-primary" aria-hidden />
          {lang === "bn" ? "নামাজের সময় ও অবস্থান" : "Prayer Location & Method"}
        </h2>
        <p className="mb-4 text-xs text-muted">
          {lang === "bn"
            ? "আপনার নির্বাচিত শহর ও মাযহাব অনুযায়ী নামাজের সময় হিসাব করা হয়।"
            : "Prayer times are calculated using your selected city and Asr method."}
        </p>
        <PrayerLocationControl initialCity={prayerCity} initialSchool={prayerSchool} />
      </section>

      {/* App Preferences */}
      <section style={{ "--i": 3 }} className="card animate-fade-up p-5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-ink">
          <Globe2 size={18} className="text-primary" aria-hidden />
          {s.preferences}
        </h2>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {rows.map(([k, v]) => (
            <div key={k} className="rounded-xl border border-line bg-surface-2 px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-muted">{k}</p>
              <p className="mt-0.5 text-sm font-semibold text-ink">{v}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">{s.preferencesNote}</p>
      </section>

      {/* Security */}
      <section style={{ "--i": 4 }} className="card animate-fade-up flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
            <ShieldCheck size={18} className="text-primary" aria-hidden />
            {s.security}
          </h2>
          <p className="mt-1 text-xs text-muted">{s.securityDesc}</p>
        </div>
        <button
          onClick={logout}
          className="btn btn-ghost shrink-0 hover:!border-danger/40 hover:!bg-danger-soft hover:!text-danger"
        >
          <LogOut size={15} aria-hidden />
          {s.signOutAll}
        </button>
      </section>
    </div>
  );
}
