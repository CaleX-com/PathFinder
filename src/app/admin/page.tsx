import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getAllOpportunitiesForAdmin, getOpportunitiesNeedingRecheck } from "@/modules/verification/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, AlertTriangle } from "lucide-react";

export default async function AdminPage() {
  await requireAdmin();

  const [all, needsRecheck] = await Promise.all([
    getAllOpportunitiesForAdmin(),
    getOpportunitiesNeedingRecheck(),
  ]);

  const byStatus = all.reduce<Record<string, number>>((acc, opp) => {
    acc[opp.lifecycleStatus] = (acc[opp.lifecycleStatus] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Admin</h1>
          <p className="text-[hsl(var(--muted-foreground))] mt-1">{all.length} total opportunities</p>
        </div>
        <Link href="/admin/opportunities/new">
          <Button className="gap-2"><Plus className="h-4 w-4" /> Add opportunity</Button>
        </Link>
      </div>

      {needsRecheck.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-amber-400">{needsRecheck.length} opportunities need recheck</p>
            <p className="text-sm text-[hsl(var(--muted-foreground))] mt-0.5">
              These listings have been flagged and require verification before they can be published.
            </p>
          </div>
        </div>
      )}

      {/* Status summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {Object.entries(byStatus).map(([status, count]) => (
          <Card key={status}>
            <CardContent className="pt-4">
              <p className="text-2xl font-bold">{count}</p>
              <p className="text-xs text-[hsl(var(--muted-foreground))] capitalize mt-1">
                {status.replace(/_/g, " ")}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Opportunity list */}
      <Card>
        <CardHeader>
          <CardTitle>All opportunities</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {all.map((opp) => (
              <div key={opp.id} className="flex items-center justify-between gap-4 py-2 border-b border-[hsl(var(--border))] last:border-0">
                <div className="flex-1 min-w-0">
                  <Link href={`/admin/opportunities/${opp.id}`} className="font-medium hover:text-[hsl(var(--primary))] transition-colors truncate block">
                    {opp.title}
                  </Link>
                  <p className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">
                    Created {new Date(opp.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Badge
                  variant={
                    opp.lifecycleStatus === "published_open" ? "open" :
                    opp.lifecycleStatus === "needs_recheck" ? "needs_review" :
                    opp.lifecycleStatus === "closed_expired" ? "closed" :
                    opp.lifecycleStatus === "upcoming" ? "upcoming" :
                    opp.lifecycleStatus === "closing_soon" ? "closing_soon" :
                    "secondary"
                  }
                >
                  {opp.lifecycleStatus.replace(/_/g, " ")}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
