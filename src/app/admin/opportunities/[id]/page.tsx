import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getOpportunityById } from "@/modules/opportunities/queries";
import { getVerificationHistory } from "@/modules/verification/queries";
import { transitionStatusAction } from "@/modules/opportunities/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, CheckCircle, XCircle, Archive, AlertTriangle } from "lucide-react";
import { formatDeadline } from "@/lib/utils";

interface PageProps {
  params: Promise<{ id: string }>;
}

async function publishAction(id: string): Promise<void> {
  "use server";
  await transitionStatusAction(id, "published_open");
}
async function closeAction(id: string): Promise<void> {
  "use server";
  await transitionStatusAction(id, "closed_expired");
}
async function recheckAction(id: string): Promise<void> {
  "use server";
  await transitionStatusAction(id, "needs_recheck");
}
async function archiveAction(id: string): Promise<void> {
  "use server";
  await transitionStatusAction(id, "archived");
}

export default async function AdminOpportunityPage({ params }: PageProps) {
  await requireAdmin();
  const { id } = await params;

  const [opportunity, history] = await Promise.all([
    getOpportunityById(id),
    getVerificationHistory(id),
  ]);

  if (!opportunity) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-8">
      <div className="flex items-center gap-4">
        <Link href="/admin">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{opportunity.title}</h1>
          <Badge
            variant={
              opportunity.lifecycleStatus === "published_open" ? "open" :
              opportunity.lifecycleStatus === "needs_recheck" ? "needs_review" :
              opportunity.lifecycleStatus === "closed_expired" ? "closed" : "secondary"
            }
            className="mt-1"
          >
            {opportunity.lifecycleStatus.replace(/_/g, " ")}
          </Badge>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Details</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          {[
            { label: "Deadline", value: formatDeadline(opportunity.deadline, opportunity.deadlineTimezone) },
            { label: "Delivery mode", value: opportunity.deliveryMode?.replace("_", " ") ?? "Not specified" },
            { label: "Official URL", value: opportunity.officialUrl },
            { label: "Last verified", value: opportunity.lastVerifiedAt ? new Date(opportunity.lastVerifiedAt).toLocaleDateString() : "Never" },
          ].map((row) => row.value && (
            <div key={row.label} className="flex gap-4">
              <span className="text-[hsl(var(--muted-foreground))] w-32 shrink-0">{row.label}</span>
              <span>{row.value}</span>
            </div>
          ))}
          {opportunity.description && (
            <div className="pt-2 border-t border-[hsl(var(--border))]">
              <p className="text-[hsl(var(--muted-foreground))] mb-1">Description</p>
              <p className="leading-relaxed">{opportunity.description}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Lifecycle actions</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <form action={publishAction.bind(null, id)}>
              <Button type="submit" size="sm" className="gap-2" disabled={opportunity.lifecycleStatus === "published_open"}>
                <CheckCircle className="h-4 w-4" /> Publish
              </Button>
            </form>
            <form action={closeAction.bind(null, id)}>
              <Button type="submit" size="sm" variant="outline" className="gap-2">
                <XCircle className="h-4 w-4" /> Close
              </Button>
            </form>
            <form action={recheckAction.bind(null, id)}>
              <Button type="submit" size="sm" variant="outline" className="gap-2">
                <AlertTriangle className="h-4 w-4" /> Flag for recheck
              </Button>
            </form>
            <form action={archiveAction.bind(null, id)}>
              <Button type="submit" size="sm" variant="outline" className="gap-2">
                <Archive className="h-4 w-4" /> Archive
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>

      {history.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Verification history</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {history.map((event) => (
                <div key={event.id} className="flex items-start gap-4 text-sm border-b border-[hsl(var(--border))] last:border-0 pb-2 last:pb-0">
                  <span className="text-[hsl(var(--muted-foreground))] shrink-0 w-24">
                    {new Date(event.createdAt).toLocaleDateString()}
                  </span>
                  <div>
                    <span className="capitalize">{event.outcome}</span>
                    <span className="text-[hsl(var(--muted-foreground))]"> · {event.previousStatus} → {event.newStatus}</span>
                    {event.notes && <p className="text-[hsl(var(--muted-foreground))] mt-0.5">{event.notes}</p>}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
