import { z } from "zod";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { requireAdminUser } from "@/lib/auth";
import { ApiError } from "@/lib/errors";
import { listUsers, updateUserAccess } from "@/lib/services/users";

const patchSchema = z.object({
  uid: z.string().min(1).max(128),
  approved: z.boolean().optional(),
  role: z.enum(["admin", "user"]).optional(),
});

function handleErr(e) {
  if (e instanceof Response) return e;
  if (e instanceof ZodError) {
    return NextResponse.json(
      { error: { code: "invalid_input", message: "Invalid input", details: e.flatten().fieldErrors } },
      { status: 400 }
    );
  }
  if (e instanceof ApiError) {
    return NextResponse.json({ error: { code: e.code, message: e.message } }, { status: e.status });
  }
  console.error(e);
  return NextResponse.json({ error: { code: "server_error", message: "Something went wrong." } }, { status: 500 });
}

export async function GET() {
  try {
    await requireAdminUser();
    return NextResponse.json(await listUsers());
  } catch (e) {
    return handleErr(e);
  }
}

export async function PATCH(req) {
  try {
    await requireAdminUser();
    const body = patchSchema.parse(await req.json().catch(() => null));
    const updated = await updateUserAccess(body.uid, {
      approved: body.approved,
      role: body.role,
    });
    return NextResponse.json(updated);
  } catch (e) {
    return handleErr(e);
  }
}
