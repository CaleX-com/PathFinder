import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { getProfile } from "@/modules/profiles/queries";
import { getSavedOpportunities, getApplications } from "@/modules/applications/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { User, Bookmark, FileText, Search, ArrowRight } from "lucide-react";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export default async function DashboardPage() {
  const session = await requireSession();

  const [profile, saved, applications, user] = await Promise.all([
    getProfile(session.user.id),
    getSavedOpportunities(session.user.id),
    getApplications(session.user.id),
    db.query.users.findFirst({ where: eq(users.id, session.user.id) }),
  ]);

  const profileComplete = !!(
    profile?.nationality &&
    profile?.academicLevel &&
    profile?.courseField
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="text-3xl font-bold">
          Welcome back{user?.displayName ? `, ${user.displayName.split(" ")[0]}` : ""}
        </h1>
        <p className="text-[hsl(var(--muted-foreground))] mt-1">Here&apos;s your overview</p>
      </div>

      {/* Profile completion nudge */}
      {!profileComplete && (
        <div className="rounded-xl border border-[hsl(var(--primary))]/30 bg-[hsl(var(--primary))]/5 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-medium">Complete your profile</p>
            <p className="text-sm text-[hsl(var(--muted-foreground))] mt-0.5">
              Add your nationality, academic level and field of study to get eligibility results.
            </p>
          </div>
          <Link href="/dashboard/profile">
            <Button size="sm" className="shrink-0 gap-2">
              Complete profile <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { icon: Bookmark, label: "Saved opportunities", value: saved.length, href: "/dashboard/saved" },
          { icon: FileText, label: "Applications", value: applications.length, href: "/dashboard/applications" },
          { icon: User, label: "Profile", value: profileComplete ? "Complete" : "Incomplete", href: "/dashboard/profile" },
        ].map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <Card className="hover:border-[hsl(var(--primary))]/50 transition-colors cursor-pointer h-full">
              <CardContent className="pt-6 flex items-center gap-4">
                <div className="rounded-lg bg-[hsl(var(--primary))]/10 p-3">
                  <stat.icon className="h-5 w-5 text-[hsl(var(--primary))]" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-sm text-[hsl(var(--muted-foreground))]">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Recent applications</CardTitle></CardHeader>
          <CardContent>
            {applications.length === 0 ? (
              <p className="text-sm text-[hsl(var(--muted-foreground))]">No applications yet.</p>
            ) : (
              <div className="space-y-2">
                {applications.slice(0, 3).map((app) => (
                  <div key={app.applicationId} className="flex items-center justify-between text-sm">
                    <Link href={`/opportunities/${app.opportunityId}`} className="hover:text-[hsl(var(--primary))] truncate max-w-[200px]">
                      {app.title}
                    </Link>
                    <Badge variant={
                      app.status === "accepted" ? "eligible" :
                      app.status === "rejected" ? "not_eligible" :
                      app.status === "submitted" ? "likely_eligible" : "secondary"
                    }>
                      {app.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
            <Link href="/dashboard/applications">
              <Button variant="ghost" size="sm" className="mt-3 w-full">View all</Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Quick actions</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <Link href="/opportunities">
              <Button variant="outline" size="sm" className="w-full justify-start gap-2">
                <Search className="h-4 w-4" /> Browse opportunities
              </Button>
            </Link>
            <Link href="/dashboard/profile">
              <Button variant="outline" size="sm" className="w-full justify-start gap-2">
                <User className="h-4 w-4" /> Edit profile
              </Button>
            </Link>
            <Link href="/dashboard/saved">
              <Button variant="outline" size="sm" className="w-full justify-start gap-2">
                <Bookmark className="h-4 w-4" /> Saved opportunities
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
