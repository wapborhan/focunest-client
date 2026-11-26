import { loadIbadahPageData } from "@/lib/ibadat/page-data";
import IbadahWorkspace from "@/components/ibadat/IbadahWorkspace";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }) {
  const data = await loadIbadahPageData(searchParams);
  return (
    <IbadahWorkspace
      view="reading"
      initialDay={data.day}
      initialSummary={data.summary}
      initialSettings={data.settings}
      initialAnalytics={data.analytics}
      initialBooks={data.books}
    />
  );
}
