import { route, created } from "@/lib/api";
import { createBookSchema, updateBookSchema } from "@/lib/schemas/ibadat";
import { createBook, deleteBook, getBookReadingHistory, listBooks, updateBook } from "@/lib/services/ibadat";

export const GET = route(({ req, user }) => {
  const historyBookId = new URL(req.url).searchParams.get("history");
  if (historyBookId) return getBookReadingHistory(user.uid, historyBookId);
  return listBooks(user.uid);
});

export const POST = route(async ({ req, user }) => {
  const body = createBookSchema.parse(await req.json().catch(() => null));
  return created(await createBook(user.uid, body));
});

export const PATCH = route(async ({ req, user }) => {
  const body = updateBookSchema.parse(await req.json().catch(() => null));
  return updateBook(user.uid, body);
});

export const DELETE = route(({ req, user }) => {
  const id = new URL(req.url).searchParams.get("id") || "";
  return deleteBook(user.uid, id);
});
