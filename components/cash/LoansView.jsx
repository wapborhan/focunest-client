"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Search, FilterX, Eye, HandCoins, AlertTriangle, Landmark, Inbox, CheckCircle2, Hourglass } from "lucide-react";
import { COPY, LoanForm, RepayForm } from "./LoanForms";
import Select from "../ui/Select";
import DatePicker from "../ui/DatePicker";
import DataTable from "../ui/DataTable";
import FilterBar from "../ui/FilterBar";
import Pagination from "../ui/Pagination";
import StatCard from "../ui/StatCard";
import { formatBDT } from "@/lib/money";
import { loanHref } from "@/lib/loan-routes";
import { formatDhaka } from "@/lib/dates";
import { useUrlFilters } from "@/lib/use-url-filters";
import { useLanguage } from "../layout/LanguageProvider";

export const StatusBadge = ({ l }) => {
  const { t } = useLanguage();
  return (<span className="flex flex-wrap gap-1"><span className={`badge ${l.status === "repaid" ? "!bg-emerald-100 !text-emerald-800 dark:!bg-emerald-500/15 dark:!text-emerald-300" : l.status === "partial" ? "!bg-amber-100 !text-amber-800 dark:!bg-amber-500/15 dark:!text-amber-300" : ""}`}>{t.loans.statuses[l.status]}</span>{l.overdue && <span className="badge !bg-danger-soft !text-danger">{t.loans.overdue}</span>}</span>);
};
export const Progress = ({ l }) => { const pct = Math.min(100, Math.round((l.repaidMinor / l.principalMinor) * 100)); return (<div className="min-w-24"><span className="tabular-nums">{formatBDT(l.repaidMinor)}</span><div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Repaid" className="mt-1 h-1.5 overflow-hidden rounded-full bg-line-strong"><div className="h-full rounded-full bg-gradient-to-r from-accent to-brand transition-all duration-700" style={{ width: `${pct}%` }} /></div></div>); };

export default function LoansView({ query, data, accounts }) {
  const router = useRouter(); const { update, pending } = useUrlFilters(); const dir = query.direction, c = COPY[dir], st = data.stats;
  const { t } = useLanguage(); const ln = t.loans, cm = t.common;
  const [qInput, setQInput] = useState(query.q ?? ""); const [dialog, setDialog] = useState(null);
  useEffect(() => { if ((query.q ?? "") === qInput.trim()) return; const timer = setTimeout(() => update({ q: qInput.trim() }), 450); return () => clearTimeout(timer); }, [qInput, query.q, update]);
  const filterCount = [query.q, query.status, query.dueFrom, query.dueTo, query.overdue === "true"].filter(Boolean).length;
  const hasFilters = !!(query.q || query.status || query.dueFrom || query.dueTo || query.overdue === "true");
  const clear = () => { setQInput(""); update({ q: "", status: "", dueFrom: "", dueTo: "", overdue: "" }); };
  const done = () => { setDialog(null); router.refresh(); };
  const columns = [
    { key: "who", header: ln.person, role: "title", cell: (l) => (<><Link href={loanHref(l)} className="font-semibold text-primary hover:underline">{l.counterparty}</Link>{l.phone && <span className="block text-xs text-muted">{l.phone}</span>}{l.address && <span className="block max-w-56 truncate text-xs text-muted" title={l.address}>{l.address}</span>}</>) },
    { key: "date", header: cm.date, nowrap: true, cell: (l) => formatDhaka(l.date) },
    { key: "due", header: ln.due, nowrap: true, cell: (l) => l.dueDate ? <span className={l.overdue ? "font-medium text-danger" : ""}>{formatDhaka(l.dueDate)}</span> : <span className="text-muted">—</span> },
    { key: "principal", header: ln.principal, align: "right", nowrap: true, cell: (l) => <span className="tabular-nums">{formatBDT(l.principalMinor)}</span> },
    { key: "repaid", header: ln.repaid, cell: (l) => <Progress l={l} /> },
    { key: "status", header: cm.status, cell: (l) => <StatusBadge l={l} /> },
    { key: "out", header: ln.outstanding, align: "right", role: "amount", nowrap: true, cell: (l) => <span className="font-semibold tabular-nums">{formatBDT(l.outstandingMinor)}</span> },
    { key: "actions", role: "actions", align: "right", cell: (l) => (<div className="flex justify-end gap-1"><Link href={loanHref(l)} aria-label={`View ${l.counterparty}`} className="icon-btn"><Eye size={16} /></Link>
      {l.status !== "repaid" && <button onClick={() => setDialog({ type: "repay", loan: l })} aria-label={`${c.back}: ${l.counterparty}`} className="btn btn-ghost whitespace-nowrap !px-3 !py-1.5">{ln.repayAction}</button>}</div>) },
  ];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard i={0} icon={dir === "lent" ? HandCoins : Landmark} title={dir === "lent" ? ln.amountLent : ln.amountBorrowed} value={formatBDT(st.principalMinor)} note={`${st.count} ${st.count === 1 ? ln.loanSingular : ln.loanPlural}`} />
        <StatCard i={1} icon={CheckCircle2} title={ln.repaidSoFar} value={formatBDT(st.repaidMinor)} tone="text-primary" />
        <StatCard i={2} icon={Hourglass} title={dir === "lent" ? ln.stillOwedToYou : ln.stillOwedByYou} value={formatBDT(st.outstandingMinor)} tone={dir === "lent" ? "text-primary" : "text-danger"} />
        <StatCard i={3} icon={AlertTriangle} title={ln.overdue} value={`${st.overdueCount} ${st.overdueCount === 1 ? ln.loanSingular : ln.loanPlural}`} tone={st.overdueCount ? "text-danger" : ""} />
      </div>
      <FilterBar count={filterCount} actions={<button onClick={() => setDialog({ type: "new" })} className="btn btn-primary"><Plus size={16} aria-hidden />{dir === "lent" ? ln.addLent : ln.addBorrowed}</button>}>
      <div className="card space-y-3 p-4"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2"><span className="lbl">{ln.person}</span><div className="relative"><Search size={16} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><input type="search" aria-label="Person" placeholder={ln.searchPerson} className="field pl-10" value={qInput} onChange={(e) => setQInput(e.target.value)} /></div></div>
        <div><span className="lbl">{cm.status}</span><Select aria-label="Status" value={query.status ?? ""} onChange={(v) => update({ status: v })} options={[{ value: "", label: ln.allStatuses }, ...Object.entries(ln.statuses).map(([value, label]) => ({ value, label }))]} /></div>
        <div><span className="lbl">{ln.dueFrom}</span><DatePicker aria-label="Due from" clearable placeholder={cm.any} value={query.dueFrom ?? ""} max={query.dueTo} onChange={(v) => update({ dueFrom: v })} /></div>
        <div><span className="lbl">{ln.dueTo}</span><DatePicker aria-label="Due to" clearable placeholder={cm.any} value={query.dueTo ?? ""} min={query.dueFrom} onChange={(v) => update({ dueTo: v })} /></div></div>
        <div className="flex flex-wrap items-center justify-between gap-3"><label className="flex items-center gap-2.5 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#0f766e]" checked={query.overdue === "true"} onChange={(e) => update({ overdue: e.target.checked ? "true" : "" })} />{ln.overdueOnly}</label>
          {hasFilters && <button onClick={clear} className="btn btn-ghost"><FilterX size={16} aria-hidden />{cm.clearFilters}</button>}</div></div>
      </FilterBar>
      <DataTable columns={columns} rows={data.items} caption={`${c.tab} records`} loading={pending}
        empty={<><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-primary"><Inbox aria-hidden /></span><p className="mt-4 font-semibold">{ln.empty}</p><p className="mt-1 text-muted">{ln.emptyHint}</p></>} />
      <Pagination page={data.page} total={data.total} limit={data.limit} onPage={(p) => update({ page: p > 1 ? p : "" })} />
      {dialog?.type === "new" && <LoanForm direction={dir} accounts={accounts} onClose={() => setDialog(null)} onSaved={done} />}
      {dialog?.type === "repay" && <RepayForm loan={dialog.loan} accounts={accounts} onClose={() => setDialog(null)} onSaved={done} />}
    </div>
  );
}
