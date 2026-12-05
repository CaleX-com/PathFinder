import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { getSavedOpportunities } from "@/modules/applications/queries";
import { unsaveOpportunityAction } from "@/modules/applications/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bookmark, Calendar, ExternalLink } from "lucide-react";
import { formatDeadline } from "@/lib/utils";

export default async function SavedPage() {
  const session = await requireSession();
  const saved = await getSavedOpportunities(session.user.id);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Saved opportunities</h1>
        <p className="text-[hsl(var(--muted-foreground))] mt-1">{saved.length} saved</p>
      </div>

      {saved.length === 0 ? (
        <div className="text-center py-16 text-[hsl(var(--muted-foreground))]">
          <Bookmark className="h-12 w-12 mx-auto mb-4 opacity-30" />
          <p className="text-lg">No saved opportunities yet</p>
          <Link href="/opportunities" className="mt-4 inline-block">
            <Button>Browse opportunities</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {saved.map((item) => (
            <Card key={item.savedId}>
              <CardContent className="pt-4 flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <Link href={`/opportunities/${item.opportunityId}`} className="font-medium hover:text-[hsl(var(--primary))] transition-colors">
                    {item.title}
                  </Link>
                  <div className="flex flex-wrap gap-3 mt-2 text-xs text-[hsl(var(--muted-foreground))]">
                    <Badge
                      variant={
                        item.lifecycleStatus === "closing_soon" ? "closing_soon" :
                        item.lifecycleStatus === "upcoming" ? "upcoming" :
                        item.lifecycleStatus === "published_open" ? "open" : "closed"
                      }
                    >
                      {item.lifecycleStatus.replace(/_/g, " ")}
                    </Badge>
                    {item.deadline && (
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDeadline(item.deadline, null)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link href={`/opportunities/${item.opportunityId}`}>
                    <Button variant="outline" size="sm" className="gap-1">
                      <ExternalLink className="h-3 w-3" /> View
                    </Button>
                  </Link>
                  <form action={async () => {
                    "use server";
                    await unsaveOpportunityAction(item.opportunityId);
                  }}>
                    <Button variant="ghost" size="sm" type="submit">Remove</Button>
                  </form>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
