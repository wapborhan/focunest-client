"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock, FileText, Plus, Target, Library } from "lucide-react";
import { toast } from "sonner";
import StatCard from "@/components/ui/StatCard";
import Select from "@/components/ui/Select";
import BookCard, { BookHistoryDialog, EditBookDialog } from "./BookCard";
import ReadingTimerCard from "./ReadingTimerCard";
import { LABELS, READING_CATEGORIES } from "@/lib/ibadat/constants";

export default function ReadingTracker({
  day,
  summary,
  settings,
  analytics,
  books = [],
  lang,
  onAddReading,
  onDeleteReading,
  onCreateBook,
  onUpdateBook,
  onReadAgainBook,
  onDeleteBook,
  onUpdateSettings,
  saving,
}) {
  const t = LABELS[lang];
  const r = t.reading;
  const bookInputRef = useRef(null);

  const [category, setCategory] = useState("islamic_book");
  const [selectedBookId, setSelectedBookId] = useState("");
  const [pages, setPages] = useState("");
  const [minutes, setMinutes] = useState("");
  const [note, setNote] = useState("");

  // New Book form
  const [bookTitle, setBookTitle] = useState("");
  const [bookAuthor, setBookAuthor] = useState("");
  const [bookCategory, setBookCategory] = useState("islamic_book");
  const [bookTotalPages, setBookTotalPages] = useState("");
  const [bookPrice, setBookPrice] = useState("");
  const [libraryFilter, setLibraryFilter] = useState("all");
  const [editingBook, setEditingBook] = useState(null);
  const [historyBook, setHistoryBook] = useState(null);

  const entries = day.reading?.entries ?? [];
  const goalMin = settings.readingDailyGoalMinutes || 20;

  const categoryBooks = books.filter(
    (b) => b.category === category || (category === "islamic_book" && b.category === "quran")
  );
  const activeBook = categoryBooks.find((b) => b.id === selectedBookId) ?? categoryBooks[0] ?? null;
  const remainingPages = activeBook ? Math.max(0, activeBook.totalPages - activeBook.readPages) : 0;

  const todayMin = summary.readingMinutes ?? 0;
  const todayPages = summary.readingPages ?? 0;
  const goalPct = Math.min(100, Math.round((todayMin / goalMin) * 100));
  const selectedBookTodayMin = activeBook
    ? entries
        .filter((e) =>
          e.bookId
            ? e.bookId === activeBook.id
            : (e.source ?? "").trim().toLowerCase() === activeBook.title.trim().toLowerCase()
        )
        .reduce((sum, e) => sum + (e.minutes ?? 0), 0)
    : todayMin;
  const selectedBookGoalPct = Math.min(100, Math.round((selectedBookTodayMin / goalMin) * 100));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeBook) return;
    const parsedPages = Math.max(0, parseInt(pages || "0", 10) || 0);
    if (parsedPages > remainingPages) {
      toast.error(
        lang === "bn"
          ? `বইয়ের বাকি পৃষ্ঠার (${remainingPages}) চেয়ে বেশি যোগ করা যাবে না`
          : `Cannot log ${parsedPages} pages — only ${remainingPages} of ${activeBook.totalPages} pages ${r.pagesLeft}`
      );
      return;
    }
    const ok = await onAddReading({
      category,
      source: activeBook.title,
      bookId: activeBook.id,
      pages: parsedPages,
      minutes: Math.max(0, parseInt(minutes || "0", 10) || 0),
      note: note.trim(),
    });
    if (ok !== false) {
      setPages("");
      setMinutes("");
      setNote("");
    }
  };

  const handleAddBook = async (e) => {
    e.preventDefault();
    const total = parseInt(bookTotalPages, 10);
    if (!bookTitle.trim() || !total || total < 1) return;
    await onCreateBook({
      title: bookTitle.trim(),
      author: bookAuthor.trim(),
      category: bookCategory,
      totalPages: total,
      readPages: 0,
      purchaseAmount: Math.max(0, parseFloat(bookPrice || "0") || 0),
    });
    setCategory(bookCategory);
    setBookTitle("");
    setBookAuthor("");
    setBookTotalPages("");
    setBookPrice("");
  };

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          i={0}
          icon={Clock}
          title={r.todayMinutes}
          value={`${todayMin} min`}
          tone="text-primary"
          note={`${goalPct}% of ${goalMin} min`}
        />
        <StatCard
          i={1}
          icon={FileText}
          title={r.todayPages}
          value={todayPages}
          note={t.common.today}
        />
        <StatCard
          i={2}
          icon={BookOpen}
          title={r.weeklyMinutes}
          value={`${analytics?.weekly?.readingMinutes ?? 0} min`}
          note={t.common.weekly}
        />
        <StatCard
          i={3}
          icon={Target}
          title={r.monthlyMinutes}
          value={`${analytics?.monthly?.readingMinutes ?? 0} min`}
          tone="text-amber-600 dark:text-amber-400"
          note={`${analytics?.monthly?.readingPages ?? 0} ${r.pages}`}
        />
      </div>

      {/* Top Section: Islamic Reading Tracker + Timer & Goal */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-ink">{r.title}</h2>
            <span className="badge text-xs">{selectedBookGoalPct}%</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Category Pills */}
            <div className="grid grid-cols-3 gap-1.5">
              {READING_CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => {
                    setCategory(c.key);
                    setSelectedBookId("");
                  }}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    category === c.key
                      ? "border-primary bg-primary text-white shadow-sm"
                      : "border-line bg-surface-2 text-ink hover:border-primary/40"
                  }`}
                >
                  {lang === "bn" ? c.bn : c.en}
                </button>
              ))}
            </div>

            {/* Book Selector (Strictly My Reading Library for selected category) */}
            {categoryBooks.length === 0 ? (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-3.5 text-xs">
                <p className="font-medium text-ink">{r.addBookFirst}</p>
                <button
                  type="button"
                  onClick={() => {
                    setBookCategory(category);
                    bookInputRef.current?.focus();
                  }}
                  className="btn btn-primary mt-2.5 py-1.5 text-xs"
                >
                  <Plus size={14} aria-hidden />
                  {r.addBook}
                </button>
              </div>
            ) : (
              <>
                <div>
                  <label className="lbl text-xs" htmlFor="reading-book-select">
                    {r.selectBook}
                  </label>
                  <Select
                    id="reading-book-select"
                    aria-label={r.selectBook}
                    value={activeBook?.id ?? ""}
                    onChange={(v) => setSelectedBookId(v)}
                    options={categoryBooks.map((b) => ({
                      value: b.id,
                      label: b.title,
                      sub: `${b.readPages}/${b.totalPages} ${r.pages}`,
                      hint: `${b.percent}%`,
                      icon: <BookOpen size={15} className="shrink-0 text-primary" aria-hidden />,
                    }))}
                  />
                </div>

                {/* Pages & Minutes */}
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="lbl text-xs" htmlFor="reading-pages">
                      {r.pages}{" "}
                      {activeBook && (
                        <span className="font-normal text-muted">
                          ({remainingPages} {r.pagesLeft})
                        </span>
                      )}
                    </label>
                    <input
                      id="reading-pages"
                      type="number"
                      min={0}
                      max={5000}
                      value={pages}
                      onChange={(e) => setPages(e.target.value)}
                      placeholder="0"
                      className="field"
                    />
                  </div>
                  <div>
                    <label className="lbl text-xs" htmlFor="reading-minutes">
                      {r.minutes}
                    </label>
                    <input
                      id="reading-minutes"
                      type="number"
                      min={0}
                      max={1440}
                      value={minutes}
                      onChange={(e) => setMinutes(e.target.value)}
                      placeholder="0"
                      className="field"
                    />
                  </div>
                </div>

                {/* Reflection / Bookmark Note */}
                <div>
                  <label className="lbl text-xs" htmlFor="reading-note">
                    {r.note}
                  </label>
                  <textarea
                    id="reading-note"
                    rows={3}
                    maxLength={300}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={r.notePlaceholder}
                    className="field"
                  />
                </div>
                <button type="submit" disabled={saving || !activeBook} className="btn btn-primary">
                  <Plus size={15} aria-hidden />
                  {r.addEntry}
                </button>
              </>
            )}
          </form>
        </section>

        {/* Side Column: Built-in Timer + Daily Goal */}
        <ReadingTimerCard
          activeBook={activeBook}
          goalMin={goalMin}
          selectedBookTodayMin={selectedBookTodayMin}
          selectedBookGoalPct={selectedBookGoalPct}
          lang={lang}
          saving={saving}
          onUseMinutes={setMinutes}
          onUpdateGoal={(g) => onUpdateSettings({ readingDailyGoalMinutes: g })}
        />
      </div>

      {/* My Reading Library (Category filter top, max 6 books + View All route) */}
      <section className="card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-semibold text-ink">
            <Library size={18} className="text-primary" aria-hidden />
            {r.myBooks} ({books.length})
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1">
              {[{ key: "all", en: r.allCategories, bn: r.allCategories }, ...READING_CATEGORIES].map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setLibraryFilter(c.key)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    libraryFilter === c.key
                      ? "border-primary bg-primary text-white"
                      : "border-line bg-surface-2 text-ink hover:border-primary/40"
                  }`}
                >
                  {lang === "bn" ? c.bn : c.en}
                </button>
              ))}
            </div>
            <Link href={`/ibadat/reading/books?date=${day.date}`} className="btn btn-ghost py-1.5 text-xs">
              {r.viewAllBooks}
              <ArrowRight size={13} aria-hidden />
            </Link>
          </div>
        </div>

        <form onSubmit={handleAddBook} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
          <input
            ref={bookInputRef}
            type="text"
            required
            value={bookTitle}
            onChange={(e) => setBookTitle(e.target.value)}
            placeholder={r.bookNamePlaceholder}
            aria-label={r.bookName}
            className="field sm:col-span-2 lg:col-span-5"
          />
          <input
            type="text"
            value={bookAuthor}
            onChange={(e) => setBookAuthor(e.target.value)}
            placeholder={r.authorPlaceholder}
            aria-label={r.author}
            className="field lg:col-span-4"
          />
          <div className="lg:col-span-3">
            <Select
              aria-label={r.category}
              value={bookCategory}
              onChange={(v) => setBookCategory(v)}
              options={READING_CATEGORIES.map((c) => ({
                value: c.key,
                label: lang === "bn" ? c.bn : c.en,
              }))}
            />
          </div>
          <input
            type="number"
            min={0}
            step="any"
            max={1000000}
            value={bookPrice}
            onChange={(e) => setBookPrice(e.target.value)}
            placeholder={r.purchaseAmount}
            aria-label={r.purchaseAmount}
            className="field lg:col-span-4"
          />
          <input
            type="number"
            required
            min={1}
            max={20000}
            value={bookTotalPages}
            onChange={(e) => setBookTotalPages(e.target.value)}
            placeholder={r.totalPages}
            aria-label={r.totalPages}
            className="field lg:col-span-4"
          />
          <button type="submit" disabled={saving} className="btn btn-primary sm:col-span-2 lg:col-span-4">
            <Plus size={15} aria-hidden />
            {r.addBook}
          </button>
        </form>

        {(() => {
          const shownBooks = books
            .filter(
              (b) =>
                libraryFilter === "all" ||
                b.category === libraryFilter ||
                (libraryFilter === "islamic_book" && b.category === "quran")
            )
            .slice(0, 6);
          if (shownBooks.length === 0) {
            return <p className="text-sm text-muted">{r.noBooks}</p>;
          }
          return (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {shownBooks.map((b) => (
                <BookCard
                  key={b.id}
                  book={b}
                  lang={lang}
                  selected={activeBook?.id === b.id}
                  onEdit={setEditingBook}
                  onViewHistory={setHistoryBook}
                  onReadAgain={onReadAgainBook}
                  onDelete={onDeleteBook}
                  onSelect={(item) => {
                    setCategory(item.category === "quran" ? "islamic_book" : item.category);
                    setSelectedBookId(item.id);
                  }}
                  saving={saving}
                />
              ))}
            </div>
          );
        })()}
        {editingBook && (
          <EditBookDialog
            book={editingBook}
            lang={lang}
            onClose={() => setEditingBook(null)}
            onSave={onUpdateBook}
            saving={saving}
          />
        )}
        {historyBook && (
          <BookHistoryDialog
            book={historyBook}
            lang={lang}
            onClose={() => setHistoryBook(null)}
          />
        )}
      </section>

      {/* Today's Reading Log */}
      <section className="card p-5">
        <h3 className="mb-4 font-semibold text-ink">{r.entries}</h3>
        {entries.length === 0 ? (
          <p className="text-sm text-muted">{r.empty}</p>
        ) : (
          <ul className="space-y-3">
            {entries.map((item) => {
              const cat = READING_CATEGORIES.find((c) => c.key === item.category);
              return (
                <li
                  key={item.id}
                  className="rounded-xl border border-line border-l-4 border-l-primary bg-surface-2 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="badge">{cat ? (lang === "bn" ? cat.bn : cat.en) : item.category}</span>
                      <span className="text-base font-semibold text-ink">{item.source}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-semibold tabular-nums">
                      <span className="rounded-lg bg-brand-soft px-2.5 py-1 text-primary">
                        {item.pages} {r.pages}
                      </span>
                      <span className="rounded-lg bg-surface-3 px-2.5 py-1 text-ink">
                        {item.minutes} {r.minutes}
                      </span>
                    </div>
                  </div>
                  {item.note && (
                    <p className="mt-2.5 rounded-lg bg-surface px-3 py-2 text-sm text-ink/90">
                      {item.note}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
