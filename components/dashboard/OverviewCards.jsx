"use client";
import { TrendingUp, TrendingDown, Wallet, HandCoins, Landmark } from "lucide-react";
import StatCard from "../ui/StatCard";
import { formatBDT } from "@/lib/money";
import { useLanguage } from "../layout/LanguageProvider";

/** The five cards of the main dashboard. `periodNote` says which period income and expenses cover. */
export default function OverviewCards({ data, periodNote = "Selected period" }) {
  const { totals, balances, loans, periodLoans } = data;
  const { t } = useLanguage();
  const ov = t.overview;
  const lentValue = periodLoans ? periodLoans.lentMinor : loans.lentOutstandingMinor;
  const borrowedValue = periodLoans ? periodLoans.borrowedMinor : loans.borrowedOutstandingMinor;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
      <StatCard i={0} icon={TrendingUp} title={ov.income} value={formatBDT(totals.incomeMinor)} tone="text-primary" note={periodNote} />
      <StatCard i={1} icon={TrendingDown} title={ov.expense} value={formatBDT(totals.expenseMinor)} tone="text-danger" note={periodNote} />
      <StatCard i={2} icon={Wallet} title={ov.balance} value={formatBDT(balances.availableMinor)} tone={balances.availableMinor < 0 ? "text-danger" : ""} note={ov.balanceNote} className="col-span-2 sm:col-span-1" />
      <StatCard i={3} icon={HandCoins} title={ov.lent} value={formatBDT(lentValue)} note={periodLoans ? periodNote : ov.lentNote} />
      <StatCard i={4} icon={Landmark} title={ov.borrowed} value={formatBDT(borrowedValue)} note={periodLoans ? periodNote : ov.borrowedNote} />
    </div>
  );
}
