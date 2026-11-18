import { createSupabaseServerClient } from "./server";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

/** Returns the current session or null — never throws */
export async function getSession() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) return null;
  return data.session;
}

/** Returns the session or redirects to /sign-in */
export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  return session;
}

/** Returns the session and confirms the user has role = 'admin' or throws 403 */
export async function requireAdmin() {
  const session = await requireSession();
  const user = await db.query.users.findFirst({
    where: eq(users.id, session.user.id),
  });
  if (!user || user.role !== "admin") {
    throw new Error("FORBIDDEN");
  }
  return { session, user };
}

/** Ensures a row exists in the public users table after Supabase Auth sign-up */
export async function ensureUserRecord(
  id: string,
  email: string,
  displayName?: string
) {
  const existing = await db.query.users.findFirst({
    where: eq(users.id, id),
  });
  if (existing) return existing;

  const [created] = await db
    .insert(users)
    .values({ id, email, displayName: displayName ?? null, role: "user" })
    .returning();
  return created;
}
