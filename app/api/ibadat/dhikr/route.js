import { route } from "@/lib/api";
import { updateDhikrSchema } from "@/lib/schemas/ibadat";
import { updateDhikr } from "@/lib/services/ibadat";

export const PUT = route(async ({ req, user }) => {
  const body = updateDhikrSchema.parse(await req.json().catch(() => null));
  return updateDhikr(user.uid, body);
});
