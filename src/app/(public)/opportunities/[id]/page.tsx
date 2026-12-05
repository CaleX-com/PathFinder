import { notFound } from "next/navigation";
import Link from "next/link";
import { getOpportunityById } from "@/modules/opportunities/queries";
import { getSession } from "@/lib/auth";
import { getLatestAssessment } from "@/modules/eligibility/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDeadline } from "@/lib/utils";
import { ExternalLink, Calendar, MapPin, CheckCircle, XCircle, HelpCircle, AlertCircle } from "lucide-react";
import { db } from "@/db";
import { fundingComponents, eligibilityCriteria, opportunityLocations } from "@/db/schema";
import { eq } from "drizzle-orm";

interface PageProps {
  params: Promise<{ id: string }>;
}

const criterionIcon = {
  met: <CheckCircle className="h-4 w-4 text-green-400 shrink-0" />,
  not_met: <XCircle className="h-4 w-4 text-red-400 shrink-0" />,
  unknown: <HelpCircle className="h-4 w-4 text-slate-400 shrink-0" />,
  needs_review: <AlertCircle className="h-4 w-4 text-amber-400 shrink-0" />,
};

export default async function OpportunityDetailPage({ params }: PageProps) {
  const { id } = await params;

  const [opportunity, session] = await Promise.all([
    getOpportunityById(id),
    getSession(),
  ]);

  if (!opportunity) notFound();

  if (
    !["published_open", "closing_soon", "upcoming"].includes(opportunity.lifecycleStatus) &&
    !session
  ) {
    notFound();
  }

  const [funding, criteria, locations] = await Promise.all([
    db.select().from(fundingComponents).where(eq(fundingComponents.opportunityId, id)),
    db.select().from(eligibilityCriteria).where(eq(eligibilityCriteria.opportunityId, id)),
    db.select().from(opportunityLocations).where(eq(opportunityLocations.opportunityId, id)),
  ]);

  const assessment = session
    ? await getLatestAssessment(session.user.id, id)
    : null;

  const criterionResults = assessment
    ? (assessment.criterionResults as { criterionId: string; result: string; reason: string }[])
    : [];

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Badge
            variant={
              opportunity.lifecycleStatus === "closing_soon"
                ? "closing_soon"
                : opportunity.lifecycleStatus === "upcoming"
                ? "upcoming"
                : opportunity.lifecycleStatus === "published_open"
                ? "open"
                : "closed"
            }
          >
            {opportunity.lifecycleStatus.replace(/_/g, " ")}
          </Badge>
          {opportunity.isSiwesRelevant && (
            <Badge variant="outline">SIWES/IT relevant</Badge>
          )}
        </div>
        <h1 className="text-3xl font-bold">{opportunity.title}</h1>

        <div className="flex flex-wrap gap-4 text-sm text-[hsl(var(--muted-foreground))]">
          {opportunity.deadline && (
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              Deadline: {formatDeadline(opportunity.deadline, opportunity.deadlineTimezone)}
            </span>
          )}
          {opportunity.deadlineIsRolling && (
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              Rolling deadline
            </span>
          )}
          {opportunity.deliveryMode && (
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4" />
              {opportunity.deliveryMode.replace("_", " ")}
            </span>
          )}
          {locations.map((loc) => (
            <span key={loc.id} className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4" />
              {loc.isRemote ? "Remote" : [loc.city, loc.country].filter(Boolean).join(", ")}
            </span>
          ))}
        </div>
      </div>

      {/* Apply button */}
      {(opportunity.officialUrl || opportunity.applicationUrl) && (
        <a
          href={opportunity.applicationUrl ?? opportunity.officialUrl ?? "#"}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Button size="lg" className="gap-2">
            Apply on official site <ExternalLink className="h-4 w-4" />
          </Button>
        </a>
      )}

      {/* Description */}
      {opportunity.description && (
        <Card>
          <CardHeader><CardTitle>About this opportunity</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-[hsl(var(--muted-foreground))] whitespace-pre-line">
              {opportunity.description}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Funding */}
      {funding.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Funding</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {funding.map((f) => (
                <div key={f.id} className="flex items-start justify-between gap-4 text-sm border-b border-[hsl(var(--border))] last:border-0 pb-3 last:pb-0">
                  <div>
                    <p className="font-medium capitalize">{f.componentType.replace(/_/g, " ")}</p>
                    {f.amount && f.currency && (
                      <p className="text-[hsl(var(--muted-foreground))]">
                        {f.currency} {Number(f.amount).toLocaleString()}
                        {f.frequency ? ` / ${f.frequency.replace("_", " ")}` : ""}
                      </p>
                    )}
                  </div>
                  <Badge
                    variant={
                      f.evidenceState === "confirmed"
                        ? "eligible"
                        : f.evidenceState === "unconfirmed"
                        ? "needs_review"
                        : "unknown"
                    }
                  >
                    {f.evidenceState.replace("_", " ")}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Eligibility criteria */}
      {criteria.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Eligibility criteria</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {criteria.map((c) => {
                const result = criterionResults.find((r) => r.criterionId === c.id);
                return (
                  <div key={c.id} className="flex items-start gap-3 text-sm border-b border-[hsl(var(--border))] last:border-0 pb-3 last:pb-0">
                    {result ? criterionIcon[result.result as keyof typeof criterionIcon] : <div className="h-4 w-4 shrink-0" />}
                    <div className="flex-1">
                      <p className={c.isMandatory ? "font-medium" : "text-[hsl(var(--muted-foreground))]"}>
                        {c.displayText}
                        {!c.isMandatory && <span className="ml-2 text-xs opacity-60">(preferred)</span>}
                      </p>
                      {result && (
                        <p className="text-xs mt-0.5 text-[hsl(var(--muted-foreground))]">{result.reason}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {!session && (
              <div className="mt-4 rounded-lg bg-[hsl(var(--secondary))] p-4 text-sm text-center">
                <Link href="/sign-up" className="text-[hsl(var(--primary))] hover:underline font-medium">
                  Create an account
                </Link>{" "}
                to check your eligibility against these criteria.
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Eligibility result for logged-in user */}
      {assessment && (
        <Card>
          <CardHeader><CardTitle>Your eligibility result</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Badge
              variant={assessment.overallOutcome as "eligible" | "not_eligible" | "likely_eligible" | "needs_review"}
              className="text-sm px-3 py-1"
            >
              {assessment.overallOutcome.replace(/_/g, " ")}
            </Badge>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">
              Computed {new Date(assessment.computedAt).toLocaleString()}
            </p>
            <form action={`/api/ai/readiness`} method="POST">
              <Link href={`/dashboard/saved`}>
                <Button variant="outline" size="sm">Save opportunity</Button>
              </Link>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Source / verification */}
      {opportunity.lastVerifiedAt && (
        <p className="text-xs text-[hsl(var(--muted-foreground))]">
          Last verified: {new Date(opportunity.lastVerifiedAt).toLocaleDateString()}
          {opportunity.officialUrl && (
            <>
              {" · "}
              <a
                href={opportunity.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[hsl(var(--primary))] hover:underline"
              >
                Official source
              </a>
            </>
          )}
        </p>
      )}
    </div>
  );
}
