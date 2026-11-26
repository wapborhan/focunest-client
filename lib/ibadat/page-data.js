import { requirePageUser } from "@/lib/auth";
import { dhakaToday } from "@/lib/dates";
import { ymdSchema } from "@/lib/schemas/ibadat";
import { getAnalytics, getDay, listBooks } from "@/lib/services/ibadat";

export async function loadIbadahPageData(searchParams) {
  const user = await requirePageUser();
  const sp = searchParams ? await searchParams : {};
  const parsed = ymdSchema.safeParse(sp?.date);
  const date = parsed.success ? parsed.data : dhakaToday();

  const [{ day, settings, summary }, analytics, books] = await Promise.all([
    getDay(user.uid, date),
    getAnalytics(user.uid, { date, month: date.slice(0, 7) }),
    listBooks(user.uid),
  ]);

  return { day, settings, summary, analytics, books };
}
