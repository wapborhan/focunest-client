"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, Pencil, Archive, ArchiveRestore, ArrowDownToLine, ArrowUpFromLine, Tags } from "lucide-react";
import Dialog from "../ui/Dialog";
import Field from "../ui/Field";
import DataTable from "../ui/DataTable";
import StatCard from "../ui/StatCard";
import { api } from "@/lib/client-api";
import { useLanguage } from "../layout/LanguageProvider";

const KINDS = {
  income: ["incomeTitle", ArrowDownToLine, "incomeNoun"],
  expense: ["expenseTitle", ArrowUpFromLine, "expenseNoun"],
};
const schema = z.object({ nameEn: z.string().trim().min(1, "Enter a name").max(40, "At most 40 characters"), nameBn: z.string().trim().max(40, "At most 40 characters") });

function CategoryForm({ kind, category, onClose, onSaved }) {
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { nameEn: category?.nameEn ?? "", nameBn: category?.nameBn ?? "" } });
  async function submit(v) {
    try {
      if (category) await api(`/api/categories/${category.id}`, { method: "PATCH", body: { nameEn: v.nameEn, nameBn: v.nameBn || null } });
      else await api("/api/categories", { method: "POST", body: { kind, nameEn: v.nameEn, nameBn: v.nameBn || undefined } });
      toast.success(category ? "Category updated" : "Category added"); onSaved();
    } catch (e) { if (e.status === 409) setError("nameEn", { message: e.message }); else toast.error(e.message); }
  }
  return (
    <Dialog title={category ? "Edit category" : `Add ${KINDS[kind][2]}`} onClose={onClose}>
      <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        <Field label="Name (English)" error={errors.nameEn}><input className="field" {...register("nameEn")} /></Field>
        <Field label={<>Name (বাংলা) <span className="font-normal text-muted">(optional)</span></>} error={errors.nameBn}><input lang="bn" className="field" {...register("nameBn")} /></Field>
        <div className="flex justify-end gap-2 pt-1"><button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button><button disabled={isSubmitting} className="btn btn-primary">{isSubmitting ? "Saving…" : "Save category"}</button></div>
      </form>
    </Dialog>
  );
}

/** Manage income and expense categories. Categories are archived, never deleted, so old transactions keep their category. */
export default function CategoriesView({ categories, initialKind }) {
  const router = useRouter(); const [kind, setKind] = useState(initialKind); const [form, setForm] = useState(null); const [showArchived, setShowArchived] = useState(false); const [busy, setBusy] = useState(null);
  const { t } = useLanguage(); const ct = t.categories, c = t.common, txT = t.transactions;
  const all = categories[kind], archived = all.filter((cat) => cat.archived), rows = showArchived ? all : all.filter((cat) => !cat.archived);
  const pick = (k) => { setKind(k); window.history.replaceState(null, "", `?kind=${k}`); };
  async function setArchived(cat, value) {
    setBusy(cat.id);
    try { await api(`/api/categories/${cat.id}`, { method: "PATCH", body: { archived: value } }); toast.success(value ? `${cat.nameEn} archived` : `${cat.nameEn} restored`); router.refresh(); }
    catch (e) { toast.error(e.message); } finally { setBusy(null); }
  }
  const columns = [
    { key: "n", header: c.category, role: "title", cell: (cat) => (<span className={`flex flex-wrap items-center gap-2 ${cat.archived ? "text-muted" : "font-medium"}`}>{cat.nameEn}{cat.isDefault && <span className="badge !bg-surface-3 !text-muted">{ct.defaultBadge}</span>}</span>) },
    { key: "bn", header: "বাংলা", cell: (cat) => cat.nameBn ? <span lang="bn">{cat.nameBn}</span> : <span className="text-muted">—</span> },
    { key: "u", header: ct.usedIn, nowrap: true, cell: (cat) => <span className="tabular-nums">{cat.used} {cat.used === 1 ? txT.entry : txT.entries}</span> },
    { key: "s", header: c.status, cell: (cat) => <span className={`badge ${cat.archived ? "!bg-surface-3 !text-muted" : ""}`}>{cat.archived ? c.archived : c.active}</span> },
    { key: "a", role: "actions", align: "right", cell: (cat) => (<div className="flex justify-end gap-1"><button aria-label={`Edit ${cat.nameEn}`} onClick={() => setForm(cat)} className="icon-btn"><Pencil size={16} /></button>
      <button aria-label={`${cat.archived ? "Restore" : "Archive"} ${cat.nameEn}`} title={cat.archived ? "Restore" : "Archive"} disabled={busy === cat.id} onClick={() => setArchived(cat, !cat.archived)} className="icon-btn">{cat.archived ? <ArchiveRestore size={16} /> : <Archive size={16} />}</button></div>) },
  ];
  const [titleKey, , nounKey] = KINDS[kind];
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3"><StatCard i={0} icon={Tags} title={ct[titleKey]} value={all.length - archived.length} note={c.active} /><StatCard i={1} icon={Archive} title={c.archived} value={archived.length} note={ct.hiddenFromPickers} /></div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Category type" className="flex rounded-2xl border border-line bg-surface p-1 shadow-sm">{Object.entries(KINDS).map(([k, [tk, Icon]]) => (
          <button key={k} role="tab" aria-selected={kind === k} onClick={() => pick(k)} className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium transition-all duration-200 ${kind === k ? "bg-gradient-to-br from-brand to-brand-dark text-white shadow-md shadow-brand/25" : "text-muted hover:bg-brand-soft hover:text-primary"}`}><Icon size={16} aria-hidden />{ct[tk]}</button>))}</div>
        <button onClick={() => setForm("new")} className="btn btn-primary"><Plus size={16} aria-hidden />{ct[nounKey]}</button></div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm"><p className="max-w-xl text-muted">{ct.archivedDesc}</p>
        {archived.length > 0 && <label className="flex items-center gap-2.5"><input type="checkbox" className="h-4 w-4 accent-[#0f766e]" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />{ct.showArchived} ({archived.length})</label>}</div>
      <div key={kind} role="tabpanel" className="animate-fade-up"><DataTable columns={columns} rows={rows} caption={ct[titleKey]} /></div>
      {form && <CategoryForm kind={kind} category={form === "new" ? null : form} onClose={() => setForm(null)} onSaved={() => { setForm(null); router.refresh(); }} />}
    </div>
  );
}
