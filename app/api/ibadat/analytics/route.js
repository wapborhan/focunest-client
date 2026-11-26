import { route } from "@/lib/api";
import { analyticsQuerySchema } from "@/lib/schemas/ibadat";
import { getAnalytics } from "@/lib/services/ibadat";

const params = (req) => Object.fromEntries(new URL(req.url).searchParams);

export const GET = route(({ req, user }) => {
  const query = analyticsQuerySchema.parse(params(req));
  return getAnalytics(user.uid, query);
});
