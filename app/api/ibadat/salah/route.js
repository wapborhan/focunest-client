import { route } from "@/lib/api";
import { updateSalahSchema } from "@/lib/schemas/ibadat";
import { updateSalah } from "@/lib/services/ibadat";

export const PUT = route(async ({ req, user }) => {
  const body = updateSalahSchema.parse(await req.json().catch(() => null));
  return updateSalah(user.uid, body);
});
