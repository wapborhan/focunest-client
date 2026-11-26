import { route } from "@/lib/api";
import { addReadingSchema, deleteReadingSchema } from "@/lib/schemas/ibadat";
import { addReadingEntry, deleteReadingEntry } from "@/lib/services/ibadat";

const params = (req) => Object.fromEntries(new URL(req.url).searchParams);

export const POST = route(async ({ req, user }) => {
  const body = addReadingSchema.parse(await req.json().catch(() => null));
  return addReadingEntry(user.uid, body);
});

export const DELETE = route(({ req, user }) => {
  const query = deleteReadingSchema.parse(params(req));
  return deleteReadingEntry(user.uid, query);
});
