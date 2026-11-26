import { route } from "@/lib/api";
import { updateAmalSchema } from "@/lib/schemas/ibadat";
import { updateAmal } from "@/lib/services/ibadat";

export const PUT = route(async ({ req, user }) => {
  const body = updateAmalSchema.parse(await req.json().catch(() => null));
  return updateAmal(user.uid, body);
});
