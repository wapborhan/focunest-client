import { requirePageUser } from "@/lib/auth";
import { getOrCreateSettings } from "@/lib/services/ibadat";
import SettingsView from "@/components/layout/SettingsView";
export const metadata = { title: "Settings" };
export default async function Page() {
  const u = await requirePageUser();
  const ibadatSettings = await getOrCreateSettings(u.uid);
  return (
    <SettingsView
      user={{ name: u.name, email: u.email, picture: u.picture }}
      prayerCity={ibadatSettings?.prayerCity}
      prayerSchool={ibadatSettings?.prayerSchool}
    />
  );
}
