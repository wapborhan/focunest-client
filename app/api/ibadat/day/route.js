import { route } from "@/lib/api";
import { dayQuerySchema } from "@/lib/schemas/ibadat";
import { getDay } from "@/lib/services/ibadat";

const params = (req) => Object.fromEntries(new URL(req.url).searchParams);

export const GET = route(({ req, user }) => {
  const { date } = dayQuerySchema.parse(params(req));
  return getDay(user.uid, date);
});
