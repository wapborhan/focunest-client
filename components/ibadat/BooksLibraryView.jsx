"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Library, Plus, Search } from "lucide-react";
import Select from "@/components/ui/Select";
import BookCard, { BookHistoryDialog, EditBookDialog } from "./BookCard";
import { LABELS, READING_CATEGORIES } from "@/lib/ibadat/constants";

export default function BooksLibraryView({
  books = [],
  lang,
  onCreateBook,
  onUpdateBook,
  onReadAgainBook,
  onDeleteBook,
  saving,
  date,
}) {
  const t = LABELS[lang];
  const r = t.reading;
  const [filterCat, setFilterCat] = useState("all");
  const [query, setQuery] = useState("");
  const [bookTitle, setBookTitle] = useState("");
  const [bookAuthor, setBookAuthor] = useState("");
  const [bookCategory, setBookCategory] = useState("islamic_book");
  const [bookTotalPages, setBookTotalPages] = useState("");
  const [bookPrice, setBookPrice] = useState("");
  const [editingBook, setEditingBook] = useState(null);
  const [historyBook, setHistoryBook] = useState(null);

  const filtered = books.filter((b) => {
    const catOk =
      filterCat === "all" ||
      b.category === filterCat ||
      (filterCat === "islamic_book" && b.category === "quran");
    const q = query.trim().toLowerCase();
    const qOk = !q || b.title.toLowerCase().includes(q) || (b.author ?? "").toLowerCase().includes(q);
    return catOk && qOk;
  });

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
    setBookTitle("");
    setBookAuthor("");
    setBookTotalPages("");
    setBookPrice("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Library size={20} className="text-primary" aria-hidden />
          <h2 className="text-lg font-semibold text-ink">
            {r.myBooks} ({books.length})
          </h2>
        </div>
        <Link href={`/ibadat/reading?date=${date}`} className="btn btn-ghost text-xs">
          <ArrowLeft size={15} aria-hidden />
          {r.backToReading}
        </Link>
      </div>

      {/* Add Book + Filters */}
      <section className="card p-5 space-y-4">
        <form onSubmit={handleAddBook} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
          <input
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

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <div className="flex flex-wrap gap-1.5">
            {[{ key: "all", en: r.allCategories, bn: r.allCategories }, ...READING_CATEGORIES].map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setFilterCat(c.key)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  filterCat === c.key
                    ? "border-primary bg-primary text-white"
                    : "border-line bg-surface-2 text-ink hover:border-primary/40"
                }`}
              >
                {lang === "bn" ? c.bn : c.en}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search size={15} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={r.searchBooks}
              className="field pl-9 py-1.5 text-xs"
            />
          </div>
        </div>
      </section>

      {/* All Books Grid */}
      {filtered.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted">{r.noBooks}</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((b) => (
            <BookCard
              key={b.id}
              book={b}
              lang={lang}
              onEdit={setEditingBook}
              onViewHistory={setHistoryBook}
              onReadAgain={onReadAgainBook}
              onDelete={onDeleteBook}
              selectHref={`/ibadat/reading?date=${date}`}
              saving={saving}
            />
          ))}
        </div>
      )}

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
    </div>
  );
}
