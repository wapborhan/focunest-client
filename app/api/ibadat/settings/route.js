import { route } from "@/lib/api";
import { updateSettingsSchema } from "@/lib/schemas/ibadat";
import { getOrCreateSettings, updateSettings } from "@/lib/services/ibadat";

export const GET = route(({ user }) => getOrCreateSettings(user.uid));

export const PUT = route(async ({ req, user }) => {
  const body = updateSettingsSchema.parse(await req.json().catch(() => null));
  return updateSettings(user.uid, body);
});
