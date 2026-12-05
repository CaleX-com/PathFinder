import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { getApplications } from "@/modules/applications/queries";
import { upsertApplicationAction } from "@/modules/applications/actions";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, Calendar } from "lucide-react";
import type { ApplicationStatus } from "@/modules/applications/types";

const STATUS_LABELS: Record<ApplicationStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  submitted: "Submitted",
  accepted: "Accepted",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

const STATUS_VARIANTS: Record<ApplicationStatus, "secondary" | "likely_eligible" | "eligible" | "not_eligible" | "needs_review"> = {
  not_started: "secondary",
  in_progress: "needs_review",
  submitted: "likely_eligible",
  accepted: "eligible",
  rejected: "not_eligible",
  withdrawn: "secondary",
};

const NEXT_STATUS: Record<ApplicationStatus, ApplicationStatus> = {
  not_started: "in_progress",
  in_progress: "submitted",
  submitted: "accepted",
  accepted: "accepted",
  rejected: "rejected",
  withdrawn: "withdrawn",
};

export default async function ApplicationsPage() {
  const session = await requireSession();
  const applications = await getApplications(session.user.id);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">My applications</h1>
        <p className="text-[hsl(var(--muted-foreground))] mt-1">{applications.length} tracked</p>
      </div>

      {applications.length === 0 ? (
        <div className="text-center py-16 text-[hsl(var(--muted-foreground))]">
          <FileText className="h-12 w-12 mx-auto mb-4 opacity-30" />
          <p className="text-lg">No applications tracked yet</p>
          <p className="text-sm mt-1">Save an opportunity and start tracking your progress</p>
          <Link href="/opportunities" className="mt-4 inline-block">
            <Button>Browse opportunities</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => {
            const currentStatus = app.status as ApplicationStatus;
            const nextStatus = NEXT_STATUS[currentStatus];
            const canAdvance = nextStatus !== currentStatus;

            async function advanceStatus(): Promise<void> {
              "use server";
              await upsertApplicationAction({
                opportunityId: app.opportunityId,
                status: nextStatus,
              });
            }

            return (
              <Card key={app.applicationId}>
                <CardContent className="pt-4">
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <Link href={`/opportunities/${app.opportunityId}`} className="font-medium hover:text-[hsl(var(--primary))] transition-colors">
                        {app.title}
                      </Link>
                      {app.appliedAt && (
                        <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1 flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Applied {new Date(app.appliedAt).toLocaleDateString()}
                        </p>
                      )}
                      {app.notes && (
                        <p className="text-sm text-[hsl(var(--muted-foreground))] mt-2 line-clamp-2">{app.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={STATUS_VARIANTS[currentStatus]}>
                        {STATUS_LABELS[currentStatus]}
                      </Badge>
                      {canAdvance && (
                        <form action={advanceStatus}>
                          <Button variant="outline" size="sm" type="submit">
                            Mark as {STATUS_LABELS[nextStatus].toLowerCase()}
                          </Button>
                        </form>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
