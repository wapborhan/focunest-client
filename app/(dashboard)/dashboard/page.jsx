import { requirePageUser } from "@/lib/auth";
import { dhakaToday } from "@/lib/dates";
import { resolvePeriod } from "@/lib/period";
import { getOverview } from "@/lib/services/overview";
import { getAnalytics, getDay, getIbadahRangeSummary } from "@/lib/services/ibadat";
import OverviewView from "@/components/dashboard/OverviewView";
export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";   // financial totals must never be served from a cache
export default async function Page({ searchParams }) {
  const user = await requirePageUser();
  const { preset, range } = resolvePeriod(await searchParams, "today");
  const today = dhakaToday();
  const [data, dayRes, analytics, rangeSummary] = await Promise.all([
    getOverview(user.uid, range),
    getDay(user.uid, today),
    getAnalytics(user.uid, { date: today, month: today.slice(0, 7) }),
    getIbadahRangeSummary(user.uid, range, today),
  ]);
  return (
    <OverviewView
      data={data}
      preset={preset}
      ibadat={{ day: dayRes.day, summary: dayRes.summary, settings: dayRes.settings, analytics, rangeSummary }}
    />
  );
}
