import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

const API_URL = process.env.API_URL ?? "http://localhost:8121";

/**
 * Called by the dashboard after a save: drops the cached public pages so the change shows
 * straight away. Only a signed-in admin may do this (checked with the API).
 */
export async function POST(req: NextRequest) {
  const cookie = req.headers.get("cookie") ?? "";
  const me = await fetch(`${API_URL}/api/admin/auth/me`, { headers: { cookie }, cache: "no-store" });
  if (!me.ok) return NextResponse.json({ message: "Please sign in" }, { status: 401 });
  revalidateTag("content", { expire: 0 });
  revalidatePath("/", "layout");
  return new NextResponse(null, { status: 204 });
}
