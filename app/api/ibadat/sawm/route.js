import { route } from "@/lib/api";
import { updateSawmSchema } from "@/lib/schemas/ibadat";
import { updateSawm } from "@/lib/services/ibadat";

export const PUT = route(async ({ req, user }) => {
  const body = updateSawmSchema.parse(await req.json().catch(() => null));
  return updateSawm(user.uid, body);
});
