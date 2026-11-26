"use client";
import { useEffect, useState } from "react";
import { BookOpen, Calendar, History, Pencil, RotateCcw, Trash2, User } from "lucide-react";
import Dialog from "@/components/ui/Dialog";
import Select from "@/components/ui/Select";
import { api } from "@/lib/client-api";
import { LABELS, READING_CATEGORIES } from "@/lib/ibadat/constants";

export function EditBookDialog({ book, lang, onClose, onSave, saving }) {
  const t = LABELS[lang];
  const r = t.reading;
  const [title, setTitle] = useState(book.title);
  const [author, setAuthor] = useState(book.author ?? "");
  const [category, setCategory] = useState(book.category === "quran" ? "islamic_book" : book.category);
  const [totalPages, setTotalPages] = useState(String(book.totalPages));
  const [purchaseAmount, setPurchaseAmount] = useState(String(book.purchaseAmount ?? 0));

  const submit = async (e) => {
    e.preventDefault();
    const total = parseInt(totalPages, 10);
    if (!title.trim() || !total || total < 1) return;
    const ok = await onSave({
      id: book.id,
      title: book.isDefault ? book.title : title.trim(),
      author: author.trim(),
      category: book.isDefault ? book.category : category,
      totalPages: total,
      purchaseAmount: Math.max(0, parseFloat(purchaseAmount || "0") || 0),
    });
    if (ok !== false) onClose();
  };

  return (
    <Dialog title={r.editBook} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3.5">
        <div>
          <label className="lbl">{r.bookName}</label>
          <input
            type="text"
            required
            disabled={book.isDefault}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="field"
          />
        </div>

        <div>
          <label className="lbl">{r.author}</label>
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder={r.authorPlaceholder}
            className="field"
          />
        </div>

        {!book.isDefault && (
          <div>
            <label className="lbl">{r.category}</label>
            <Select
              aria-label={r.category}
              value={category}
              onChange={(v) => setCategory(v)}
              options={READING_CATEGORIES.map((c) => ({
                value: c.key,
                label: lang === "bn" ? c.bn : c.en,
              }))}
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="lbl">{r.totalPages}</label>
            <input
              type="number"
              required
              min={1}
              max={20000}
              value={totalPages}
              onChange={(e) => setTotalPages(e.target.value)}
              className="field"
            />
          </div>
          <div>
            <label className="lbl">{r.purchaseAmount}</label>
            <input
              type="number"
              min={0}
              step="any"
              max={1000000}
              value={purchaseAmount}
              onChange={(e) => setPurchaseAmount(e.target.value)}
              className="field"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn btn-ghost">
            {lang === "bn" ? "বাতিল" : "Cancel"}
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary">
            {t.common.save}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function BookHistoryDialog({ book, lang, onClose }) {
  const t = LABELS[lang];
  const r = t.reading;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api(`/api/ibadat/books?history=${encodeURIComponent(book.id)}`)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [book.id]);

  return (
    <Dialog title={`${book.title} — ${r.readingLog}`} onClose={onClose} wide>
      <div className="space-y-4">
        {loading ? (
          <p className="py-6 text-center text-sm text-muted">...</p>
        ) : error ? (
          <p className="py-4 text-center text-sm text-danger">{error}</p>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-surface-2 p-2.5">
                <p className="text-[11px] text-muted">{r.sessions}</p>
                <p className="text-base font-semibold tabular-nums text-ink">{data.logs.length}</p>
              </div>
              <div className="rounded-xl bg-surface-2 p-2.5">
                <p className="text-[11px] text-muted">{r.pages}</p>
                <p className="text-base font-semibold tabular-nums text-primary">{data.totalPagesLogged}</p>
              </div>
              <div className="rounded-xl bg-surface-2 p-2.5">
                <p className="text-[11px] text-muted">{r.minutes}</p>
                <p className="text-base font-semibold tabular-nums text-ink">{data.totalMinutesLogged}</p>
              </div>
            </div>

            {data.logs.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">{r.noLogsForBook}</p>
            ) : (
              <ul className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
                {data.logs.map((log) => (
                  <li
                    key={`${log.date}_${log.id}`}
                    className="rounded-xl border border-line border-l-4 border-l-primary bg-surface-2 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-semibold tabular-nums text-ink">
                        <Calendar size={13} className="text-primary" aria-hidden />
                        {log.date}
                      </span>
                      <div className="flex items-center gap-1.5 text-xs font-semibold tabular-nums">
                        <span className="rounded-lg bg-brand-soft px-2 py-0.5 text-primary">
                          {log.pages} {r.pages}
                        </span>
                        <span className="rounded-lg bg-surface-3 px-2 py-0.5 text-ink">
                          {log.minutes} {r.minutes}
                        </span>
                      </div>
                    </div>
                    {log.note && (
                      <p className="mt-2 rounded-lg bg-surface px-2.5 py-1.5 text-xs text-ink/90">{log.note}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}

export default function BookCard({
  book: b,
  lang,
  selected = false,
  onEdit,
  onDelete,
  onSelect,
  onReadAgain,
  onViewHistory,
  selectHref,
  saving,
}) {
  const t = LABELS[lang];
  const r = t.reading;
  const cat = READING_CATEGORIES.find((c) => c.key === b.category);
  const isFinished = b.readPages >= b.totalPages;

  return (
    <div
      className={`rounded-xl border p-3.5 space-y-2.5 transition ${
        selected ? "border-primary bg-brand-soft/35" : "border-line bg-surface-2"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="badge text-[10px]">{cat ? (lang === "bn" ? cat.bn : cat.en) : b.category}</span>
            <span className="rounded-full bg-surface-3 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-ink">
              ৳{b.purchaseAmount ?? 0}
            </span>
            {(b.readCount ?? 0) > 0 && (
              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold tabular-nums text-primary">
                {b.readCount}×
              </span>
            )}
          </div>
          <h4 className="mt-1.5 truncate font-semibold text-ink">{b.title}</h4>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted">
            <User size={11} className="shrink-0" aria-hidden />
            <span className="truncate">{b.author || "—"}</span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {onViewHistory && (
            <button
              type="button"
              aria-label={r.readingLog}
              title={r.readingLog}
              onClick={() => onViewHistory(b)}
              className="icon-btn"
            >
              <History size={14} aria-hidden />
            </button>
          )}
          {!b.isDefault && onEdit && (
            <button
              type="button"
              disabled={saving}
              aria-label={r.editBook}
              onClick={() => onEdit(b)}
              className="icon-btn"
            >
              <Pencil size={14} aria-hidden />
            </button>
          )}
          {!b.isDefault && onDelete && (
            <button
              type="button"
              disabled={saving}
              aria-label={t.common.delete}
              onClick={() => onDelete(b.id)}
              className="icon-btn hover:!bg-danger-soft hover:!text-danger"
            >
              <Trash2 size={14} aria-hidden />
            </button>
          )}
        </div>
      </div>

      <div>
        <div className="mb-1 flex justify-between text-xs text-muted tabular-nums">
          <span>
            {b.readPages} / {b.totalPages} {r.pages}
          </span>
          <span className="font-semibold text-primary">{b.percent}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-3">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${b.percent}%` }}
          />
        </div>
      </div>

      {isFinished && onReadAgain ? (
        <button
          type="button"
          disabled={saving}
          onClick={() => onReadAgain(b.id)}
          className="btn btn-primary w-full py-1.5 text-xs"
        >
          <RotateCcw size={13} aria-hidden />
          {r.readAgain}
        </button>
      ) : selectHref ? (
        <a href={selectHref} className="btn btn-ghost w-full py-1.5 text-xs">
          <BookOpen size={13} aria-hidden />
          {r.readNow}
        </a>
      ) : (
        <button type="button" onClick={() => onSelect?.(b)} className="btn btn-ghost w-full py-1.5 text-xs">
          <BookOpen size={13} aria-hidden />
          {r.readNow}
        </button>
      )}
    </div>
  );
}
