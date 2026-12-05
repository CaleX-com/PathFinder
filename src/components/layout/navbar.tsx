import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/auth/server";
import { signOutAction } from "@/modules/identity/actions";
import { Button } from "@/components/ui/button";
import { Compass } from "lucide-react";

export async function Navbar() {
  const supabase = await createSupabaseServerClient();
  const { data: { session } } = await supabase.auth.getSession();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[hsl(var(--border))] bg-[hsl(var(--background))]/80 backdrop-blur">
      <div className="mx-auto max-w-7xl flex h-16 items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg text-[hsl(var(--primary))]">
          <Compass className="h-6 w-6" />
          PathFinder
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm">
          <Link href="/opportunities" className="text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] transition-colors">
            Opportunities
          </Link>
          {session && (
            <>
              <Link href="/dashboard" className="text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] transition-colors">
                Dashboard
              </Link>
              <Link href="/dashboard/saved" className="text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] transition-colors">
                Saved
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {session ? (
            <form action={signOutAction}>
              <Button variant="ghost" size="sm" type="submit">Sign out</Button>
            </form>
          ) : (
            <>
              <Link href="/sign-in">
                <Button variant="ghost" size="sm">Sign in</Button>
              </Link>
              <Link href="/sign-up">
                <Button size="sm">Get started</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
