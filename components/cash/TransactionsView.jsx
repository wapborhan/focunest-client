"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Trash2,
  Download,
  Search,
  FilterX,
  Inbox,
  CalendarDays,
  CalendarRange,
  CalendarCheck,
} from "lucide-react";
import TransactionForm from "./TransactionForm";
import Dialog from "../ui/Dialog";
import Select from "../ui/Select";
import AccountSelect from "../ui/AccountSelect";
import DatePicker from "../ui/DatePicker";
import DataTable from "../ui/DataTable";
import FilterBar from "../ui/FilterBar";
import Pagination from "../ui/Pagination";
import StatCard from "../ui/StatCard";
import { api } from "@/lib/client-api";
import { formatBDT } from "@/lib/money";
import { formatDhaka } from "@/lib/dates";
import { KIND_COPY } from "@/lib/tx-labels";
import { useUrlFilters } from "@/lib/use-url-filters";
import { useLanguage } from "../layout/LanguageProvider";

export default function TransactionsView({
  kind,
  query,
  data,
  totals,
  accounts,
  categories,
  budgetHints,
}) {
  const copy = KIND_COPY[kind],
    tone = kind === "income" ? "text-primary" : "text-danger";
  const router = useRouter();
  const { update, pending } = useUrlFilters();
  const { lang, t } = useLanguage();
  const txT = t.transactions,
    c = t.common;
  const [qInput, setQInput] = useState(query.q ?? "");
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  // Typing is debounced so a search costs one server render, not one per keystroke.
  useEffect(() => {
    if ((query.q ?? "") === qInput.trim()) return;
    const timer = setTimeout(() => update({ q: qInput.trim() }), 450);
    return () => clearTimeout(timer);
  }, [qInput, query.q, update]);
  const filterCount = [
    query.from,
    query.to,
    query.categoryId,
    query.accountId,
    query.q,
  ].filter(Boolean).length;
  const hasFilters = !!(
    query.from ||
    query.to ||
    query.categoryId ||
    query.accountId ||
    query.q
  );
  const clear = () => {
    setQInput("");
    update({ from: "", to: "", categoryId: "", accountId: "", q: "" });
  };
  const exportHref = `/api/transactions/export?${new URLSearchParams(Object.entries({ kind, from: query.from, to: query.to, categoryId: query.categoryId, accountId: query.accountId, q: query.q, sort: query.sort, dir: query.dir }).filter(([, v]) => v))}`;
  const refresh = () => {
    setForm(null);
    router.refresh();
  };
  async function remove(item) {
    try {
      await api(`/api/transactions/${item.id}`, { method: "DELETE" });
      toast.success(txT.deleted);
      setDel(null);
      router.refresh();
    } catch (e) {
      toast.error(e.message);
      setDel(null);
    }
  }
  const columns = [
    {
      key: "date",
      header: c.date,
      nowrap: true,
      cell: (item) => formatDhaka(item.date),
    },
    {
      key: "title",
      header: kind === "income" ? txT.incomeTitle : txT.expenseTitle,
      role: "title",
      cell: (item) => (
        <>
          <span className="font-medium">{item.title}</span>
          {item.reference && (
            <span className="block text-xs text-muted">Ref {item.reference}</span>
          )}
        </>
      ),
    },
    {
      key: "category",
      header: c.category,
      cell: (item) => <span className="badge">{item.categoryName}</span>,
    },
    {
      key: "account",
      header: c.account,
      cell: (item) => item.accountName,
    },
    {
      key: "amount",
      header: c.amount,
      align: "right",
      role: "amount",
      nowrap: true,
      cell: (item) => (
        <span className={`font-semibold tabular-nums ${tone}`}>
          {formatBDT(item.amountMinor)}
        </span>
      ),
    },
    {
      key: "actions",
      role: "actions",
      align: "right",
      cell: (item) => (
        <div className="flex justify-end gap-1">
          <button
            aria-label={`Edit ${item.title}`}
            onClick={() => setForm(item)}
            className="icon-btn"
          >
            <Pencil size={16} />
          </button>
          <button
            aria-label={`Delete ${item.title}`}
            onClick={() => setDel(item)}
            className="icon-btn hover:!bg-danger-soft hover:!text-danger"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <StatCard
          i={0}
          icon={CalendarCheck}
          title={c.today}
          value={formatBDT(totals.today)}
          tone={tone}
        />
        <StatCard
          i={1}
          icon={CalendarDays}
          title={c.thisMonth}
          value={formatBDT(totals.month)}
          tone={tone}
        />
        <StatCard
          i={2}
          icon={CalendarRange}
          title={c.thisYear}
          value={formatBDT(totals.year)}
          tone={tone}
        />
      </div>
      <FilterBar
        count={filterCount}
        actions={
          <>
            <a
              href={exportHref}
              aria-label="Export CSV"
              className="btn btn-ghost !px-3 sm:!px-4"
            >
              <Download size={16} aria-hidden />
              <span className="hidden sm:inline">{txT.exportCsv}</span>
            </a>
            <button onClick={() => setForm("new")} className="btn btn-primary">
              <Plus size={16} aria-hidden />
              {kind === "income" ? txT.addIncome : txT.addExpense}
            </button>
          </>
        }
      >
        <div
          className="card animate-fade-up space-y-3 p-4"
          style={{ "--i": 3 }}
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="lg:col-span-2">
              <span className="lbl">{c.search}</span>
              <div className="relative">
                <Search
                  size={16}
                  aria-hidden
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  type="search"
                  aria-label="Search"
                  placeholder={txT.searchPlaceholder}
                  className="field pl-10"
                  value={qInput}
                  onChange={(e) => setQInput(e.target.value)}
                />
              </div>
            </div>
            <div>
              <span className="lbl">{c.from}</span>
              <DatePicker
                aria-label="From date"
                clearable
                placeholder={c.any}
                value={query.from ?? ""}
                max={query.to}
                onChange={(v) => update({ from: v })}
              />
            </div>
            <div>
              <span className="lbl">{c.to}</span>
              <DatePicker
                aria-label="To date"
                clearable
                placeholder={c.any}
                value={query.to ?? ""}
                min={query.from}
                onChange={(v) => update({ to: v })}
              />
            </div>
            <div>
              <span className="lbl">{c.category}</span>
              <Select
                aria-label="Category"
                value={query.categoryId ?? ""}
                onChange={(v) => update({ categoryId: v })}
                options={[
                  { value: "", label: c.allCategories },
                  ...categories.map((cat) => ({
                    value: cat.id,
                    label: lang === "bn" && cat.nameBn ? cat.nameBn : cat.nameEn,
                    hint: lang === "bn" ? cat.nameEn : cat.nameBn,
                  })),
                ]}
              />
            </div>
            <div>
              <span className="lbl">{c.account}</span>
              <AccountSelect
                aria-label="Account"
                accounts={accounts}
                includeInactive
                all={c.allAccounts}
                value={query.accountId ?? ""}
                onChange={(v) => update({ accountId: v })}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="w-full sm:w-52">
              <Select
                aria-label="Sort"
                value={`${query.sort}:${query.dir}`}
                onChange={(v) => {
                  const [sort, dir] = v.split(":");
                  update({ sort, dir });
                }}
                options={txT.sorts}
              />
            </div>
            {hasFilters && (
              <button onClick={clear} className="btn btn-ghost">
                <FilterX size={16} aria-hidden />
                {c.clearFilters}
              </button>
            )}
          </div>
        </div>
      </FilterBar>
      <p className="text-sm text-muted">
        {txT.totalView}{" "}
        <strong className={`text-base tabular-nums ${tone}`}>
          {formatBDT(data.totalAmountMinor)}
        </strong>{" "}
        ({data.total} {data.total === 1 ? txT.entry : txT.entries})
      </p>
      <DataTable
        columns={columns}
        rows={data.items}
        caption={`${copy.noun} entries`}
        loading={pending}
        empty={
          <>
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-primary">
              <Inbox aria-hidden />
            </span>
            <p className="mt-4 font-semibold">{txT.empty}</p>
            <p className="mt-1 text-muted">{txT.emptyHint}</p>
          </>
        }
      />
      <Pagination
        page={data.page}
        total={data.total}
        limit={data.limit}
        onPage={(p) => update({ page: p > 1 ? p : "" })}
      />
      {form && (
        <TransactionForm
          kind={kind}
          tx={form === "new" ? null : form}
          accounts={accounts}
          categories={categories}
          budgetHints={budgetHints}
          onClose={() => setForm(null)}
          onSaved={refresh}
        />
      )}
      {del && (
        <Dialog
          title={`Delete this ${copy.noun}?`}
          onClose={() => setDel(null)}
        >
          <p className="text-muted">
            <b className="text-ink">{del.title}</b> for{" "}
            {formatBDT(del.amountMinor)} will be removed and the account balance
            corrected. A reversal stays in the account history.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button onClick={() => setDel(null)} className="btn btn-ghost">
              Cancel
            </button>
            <button onClick={() => remove(del)} className="btn btn-danger">
              Delete {copy.noun}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
