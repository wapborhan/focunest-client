"use client";
import { useState, useCallback, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import DatePicker from "@/components/ui/DatePicker";
import { useLanguage } from "@/components/layout/LanguageProvider";
import { api } from "@/lib/client-api";
import { addDays, dhakaToday } from "@/lib/dates";
import { LABELS } from "@/lib/ibadat/constants";
import IbadahDashboard from "./IbadahDashboard";
import SalahTracker, { LiveSalahBanner } from "./SalahTracker";
import PrayerTimesBar from "./PrayerTimesBar";
import SawmTracker from "./SawmTracker";
import DhikrTracker from "./DhikrTracker";
import AmalTracker from "./AmalTracker";
import ReadingTracker from "./ReadingTracker";
import BooksLibraryView from "./BooksLibraryView";
import IbadahAnalytics from "./IbadahAnalytics";

const EMPTY_BOOKS = [];

export default function IbadahWorkspace({ view = "overview", initialDay, initialSummary, initialSettings, initialAnalytics, initialBooks = EMPTY_BOOKS }) {
  const router = useRouter();
  const pathname = usePathname();
  const [day, setDay] = useState(initialDay);
  const [summary, setSummary] = useState(initialSummary);
  const [settings, setSettings] = useState(initialSettings);
  const [analytics, setAnalytics] = useState(initialAnalytics);
  const [books, setBooks] = useState(initialBooks);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDay(initialDay);
    setSummary(initialSummary);
    setSettings(initialSettings);
    setAnalytics(initialAnalytics);
    setBooks(initialBooks);
  }, [initialDay, initialSummary, initialSettings, initialAnalytics, initialBooks]);

  const { lang } = useLanguage();
  const t = LABELS[lang];

  const refreshAnalytics = useCallback(async (targetDate) => {
    const month = targetDate.slice(0, 7);
    const data = await api(`/api/ibadat/analytics?date=${targetDate}&month=${month}`);
    setAnalytics(data);
  }, []);

  const handleSelectDate = useCallback(async (nextDate) => {
    if (!nextDate) return;
    setSaving(true);
    try {
      const [dayRes, analyticsRes] = await Promise.all([
        api(`/api/ibadat/day?date=${nextDate}`),
        api(`/api/ibadat/analytics?date=${nextDate}&month=${nextDate.slice(0, 7)}`),
      ]);
      setDay(dayRes.day);
      setSummary(dayRes.summary);
      setSettings(dayRes.settings);
      setAnalytics(analyticsRes);
      router.replace(`${pathname}?date=${nextDate}`, { scroll: false });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }, [pathname, router]);

  const handleUpdateSalah = useCallback(
    async (payload) => {
      setSaving(true);
      try {
        const res = await api("/api/ibadat/salah", {
          method: "PUT",
          body: { date: day.date, ...payload },
        });
        setDay(res.day);
        setSummary(res.summary);
        await refreshAnalytics(day.date);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setSaving(false);
      }
    },
    [day.date, refreshAnalytics]
  );

  const handleUpdateSawm = useCallback(
    async (payload) => {
      setSaving(true);
      try {
        const res = await api("/api/ibadat/sawm", {
          method: "PUT",
          body: { date: day.date, ...payload },
        });
        setDay(res.day);
        setSummary(res.summary);
        await refreshAnalytics(day.date);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setSaving(false);
      }
    },
    [day.date, refreshAnalytics]
  );

  const handleUpdateDhikr = useCallback(
    async (payload) => {
      setSaving(true);
      try {
        const res = await api("/api/ibadat/dhikr", {
          method: "PUT",
          body: { date: day.date, ...payload },
        });
        setDay(res.day);
        setSummary(res.summary);
        await refreshAnalytics(day.date);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setSaving(false);
      }
    },
    [day.date, refreshAnalytics]
  );

  const handleUpdateAmal = useCallback(
    async (payload) => {
      setSaving(true);
      try {
        const res = await api("/api/ibadat/amal", {
          method: "PUT",
          body: { date: day.date, ...payload },
        });
        setDay(res.day);
        setSummary(res.summary);
        await refreshAnalytics(day.date);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setSaving(false);
      }
    },
    [day.date, refreshAnalytics]
  );

  const handleAddReading = useCallback(
    async (payload) => {
      setSaving(true);
      try {
        const res = await api("/api/ibadat/reading", {
          method: "POST",
          body: { date: day.date, ...payload },
        });
        setDay(res.day);
        setSummary(res.summary);
        if (payload.bookId) {
          const nextBooks = await api("/api/ibadat/books");
          setBooks(nextBooks);
        }
        await refreshAnalytics(day.date);
        toast.success(lang === "bn" ? "পড়া সংরক্ষিত হয়েছে" : "Reading logged");
        return true;
      } catch (err) {
        toast.error(err.message);
        return false;
      } finally {
        setSaving(false);
      }
    },
    [day.date, lang, refreshAnalytics]
  );

  const handleCreateBook = useCallback(async (payload) => {
    setSaving(true);
    try {
      const created = await api("/api/ibadat/books", { method: "POST", body: payload });
      setBooks((prev) => [created, ...prev]);
      toast.success(lang === "bn" ? "বই যোগ করা হয়েছে" : "Book added");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }, [lang]);

  const handleUpdateBook = useCallback(async (payload) => {
    setSaving(true);
    try {
      const updated = await api("/api/ibadat/books", { method: "PATCH", body: payload });
      if (updated) {
        setBooks((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
        toast.success(lang === "bn" ? "বই আপডেট হয়েছে" : "Book updated");
        return true;
      }
      return false;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally {
      setSaving(false);
    }
  }, [lang]);

  const handleReadAgainBook = useCallback(async (id) => {
    setSaving(true);
    try {
      const updated = await api("/api/ibadat/books", {
        method: "PATCH",
        body: { id, action: "read_again" },
      });
      if (updated) {
        setBooks((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
        toast.success(lang === "bn" ? "আবার পড়ার জন্য প্রস্তুত" : "Ready to read again");
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }, [lang]);

  const handleDeleteBook = useCallback(async (id) => {
    setSaving(true);
    try {
      await api(`/api/ibadat/books?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      setBooks((prev) => prev.filter((b) => b.id !== id));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }, []);

  const handleDeleteReading = useCallback(
    async (id) => {
      setSaving(true);
      try {
        const res = await api(`/api/ibadat/reading?date=${day.date}&id=${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        setDay(res.day);
        setSummary(res.summary);
        await refreshAnalytics(day.date);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setSaving(false);
      }
    },
    [day.date, refreshAnalytics]
  );

  const handleUpdateSettings = useCallback(
    async (payload) => {
      setSaving(true);
      try {
        const nextSettings = await api("/api/ibadat/settings", {
          method: "PUT",
          body: payload,
        });
        setSettings(nextSettings);
        const dayRes = await api(`/api/ibadat/day?date=${day.date}`);
        setSummary(dayRes.summary);
        await refreshAnalytics(day.date);
        toast.success(lang === "bn" ? "আপডেট সম্পন্ন" : "Settings saved");
      } catch (err) {
        toast.error(err.message);
      } finally {
        setSaving(false);
      }
    },
    [day.date, lang, refreshAnalytics]
  );

  return (
    <div className="space-y-6">
      {/* Top Bar: Title, Date Controls, Language Toggle */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-ink">{t.appTitle}</h2>
          <p className="text-sm text-muted">{t.appSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="badge px-3 py-1.5 text-xs font-semibold">
            {new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-US", {
              weekday: "long",
              timeZone: "UTC",
            }).format(new Date(`${day.date}T00:00:00Z`))}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous day"
              onClick={() => handleSelectDate(addDays(day.date, -1))}
              className="btn btn-ghost px-2.5 py-2"
            >
              <ChevronLeft size={16} aria-hidden />
            </button>
            <div className="w-40">
              <DatePicker value={day.date} onChange={handleSelectDate} aria-label="Select Ibadah date" />
            </div>
            <button
              type="button"
              aria-label="Next day"
              onClick={() => handleSelectDate(addDays(day.date, 1))}
              className="btn btn-ghost px-2.5 py-2"
            >
              <ChevronRight size={16} aria-hidden />
            </button>
            <button
              type="button"
              disabled={day.date === dhakaToday()}
              onClick={() => handleSelectDate(dhakaToday())}
              className="btn btn-ghost px-3 py-2 text-xs"
            >
              {t.common.today}
            </button>
          </div>
        </div>
      </div>

      {/* Live Prayer Times / Current & Next Salah Banner */}
      {view === "overview" && (
        <PrayerTimesBar
          date={day.date}
          lang={lang}
          city={settings?.prayerCity}
          school={settings?.prayerSchool}
          onChangeLocation={handleUpdateSettings}
        />
      )}
      {view === "salah" && (
        <LiveSalahBanner
          date={day.date}
          lang={lang}
          city={settings?.prayerCity}
          school={settings?.prayerSchool}
          onChangeLocation={handleUpdateSettings}
        />
      )}

      {/* Active View */}
      <div>
        {view === "overview" && (
          <IbadahDashboard
            day={day}
            summary={summary}
            analytics={analytics}
            lang={lang}
            onSelectDate={handleSelectDate}
          />
        )}
        {view === "salah" && (
          <SalahTracker
            day={day}
            summary={summary}
            analytics={analytics}
            settings={settings}
            lang={lang}
            onUpdateSalah={handleUpdateSalah}
            onSelectDate={handleSelectDate}
            saving={saving}
          />
        )}
        {view === "sawm" && (
          <SawmTracker
            day={day}
            analytics={analytics}
            lang={lang}
            onUpdateSawm={handleUpdateSawm}
            onSelectDate={handleSelectDate}
            saving={saving}
          />
        )}
        {view === "dhikr" && (
          <DhikrTracker
            day={day}
            summary={summary}
            settings={settings}
            analytics={analytics}
            lang={lang}
            onUpdateDhikr={handleUpdateDhikr}
            onUpdateSettings={handleUpdateSettings}
            saving={saving}
          />
        )}
        {view === "amal" && (
          <AmalTracker
            day={day}
            summary={summary}
            settings={settings}
            analytics={analytics}
            lang={lang}
            onUpdateAmal={handleUpdateAmal}
            onUpdateSettings={handleUpdateSettings}
            saving={saving}
          />
        )}
        {view === "reading" && (
          <ReadingTracker
            day={day}
            summary={summary}
            settings={settings}
            analytics={analytics}
            books={books}
            lang={lang}
            onAddReading={handleAddReading}
            onDeleteReading={handleDeleteReading}
            onCreateBook={handleCreateBook}
            onUpdateBook={handleUpdateBook}
            onReadAgainBook={handleReadAgainBook}
            onDeleteBook={handleDeleteBook}
            onUpdateSettings={handleUpdateSettings}
            saving={saving}
          />
        )}
        {view === "books" && (
          <BooksLibraryView
            books={books}
            lang={lang}
            onCreateBook={handleCreateBook}
            onUpdateBook={handleUpdateBook}
            onReadAgainBook={handleReadAgainBook}
            onDeleteBook={handleDeleteBook}
            saving={saving}
            date={day.date}
          />
        )}
        {view === "analytics" && (
          <IbadahAnalytics
            summary={summary}
            analytics={analytics}
            lang={lang}
            onSelectDate={(d) => {
              router.push(`/ibadat?date=${d}`);
            }}
          />
        )}
      </div>
    </div>
  );
}
