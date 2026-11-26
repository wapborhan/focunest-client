"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, ArrowRight, Info } from "lucide-react";
import TransferForm from "./TransferForm";
import DataTable from "../ui/DataTable";
import Pagination from "../ui/Pagination";
import StatCard from "../ui/StatCard";
import ProviderIcon from "../ui/ProviderIcon";
import { formatBDT } from "@/lib/money";
import { formatDhaka } from "@/lib/dates";
import { useUrlFilters } from "@/lib/use-url-filters";
import { useLanguage } from "../layout/LanguageProvider";

const Side = ({ x }) => (<div className="flex min-w-0 items-center gap-2"><ProviderIcon kind={x?.type} code={x?.providerCode} name={x?.provider ?? x?.name} size={22} />
  <span className="truncate">{x?.provider ? `${x.provider} · ${x.name}` : x?.name}</span></div>);

/** Transfer history is a permanent record: there is no edit or delete. A mistake is fixed with a transfer the other way. */
export default function TransfersView({ transfers, accounts }) {
  const router = useRouter(); const { update, pending } = useUrlFilters(); const [open, setOpen] = useState(false);
  const { t } = useLanguage(); const tr = t.transfers, c = t.common;
  const columns = [
    { key: "d", header: c.date, nowrap: true, cell: (item) => formatDhaka(item.date) },
    { key: "ft", header: tr.fromTo, role: "title", cell: (item) => (<div className="flex flex-wrap items-center gap-x-2 gap-y-1"><Side x={item.from ?? { name: item.fromAccountName }} /><ArrowRight size={14} aria-hidden className="shrink-0 text-primary" /><Side x={item.to ?? { name: item.toAccountName }} /></div>) },
    { key: "n", header: c.note, wide: true, cell: (item) => item.note ?? <span className="text-muted">—</span> },
    { key: "a", header: c.amount, align: "right", role: "amount", nowrap: true, cell: (item) => <span className="font-semibold tabular-nums">{formatBDT(item.amountMinor)}</span> },
  ];
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3"><StatCard i={0} icon={ArrowLeftRight} title={tr.recorded} value={transfers.total} /></div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex max-w-xl items-start gap-2 text-sm text-muted"><Info size={16} aria-hidden className="mt-0.5 shrink-0 text-primary" />{tr.permanentNote}</p>
        <button onClick={() => setOpen(true)} className="btn btn-primary"><ArrowLeftRight size={16} aria-hidden />{tr.transferMoney}</button></div>
      <DataTable columns={columns} rows={transfers.items} caption="Transfer history" loading={pending}
        empty={<><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-primary"><ArrowLeftRight aria-hidden /></span><p className="mt-4 font-semibold">{tr.empty}</p><p className="mt-1 text-muted">{tr.emptyHint}</p></>} />
      <Pagination page={transfers.page} total={transfers.total} limit={transfers.limit} onPage={(p) => update({ page: p > 1 ? p : "" })} />
      {open && <TransferForm accounts={accounts} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); router.refresh(); }} />}
    </div>
  );
}
