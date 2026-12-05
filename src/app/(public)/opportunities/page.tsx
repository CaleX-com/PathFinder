import Link from "next/link";
import { listPublishedOpportunities, getAllCategories } from "@/modules/opportunities/queries";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatDeadline, isClosingSoon } from "@/lib/utils";
import { Calendar, MapPin, Search } from "lucide-react";

interface PageProps {
  searchParams: Promise<{ keyword?: string; category?: string; mode?: string }>;
}

export default async function OpportunitiesPage({ searchParams }: PageProps) {
  const params = await searchParams;

  const [opportunities, categories] = await Promise.all([
    listPublishedOpportunities({
      keyword: params.keyword,
      categoryId: params.category,
      deliveryMode: params.mode,
    }),
    getAllCategories(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Opportunities</h1>
        <p className="text-[hsl(var(--muted-foreground))]">
          {opportunities.length} published {opportunities.length === 1 ? "opportunity" : "opportunities"}
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Filters sidebar */}
        <aside className="w-full lg:w-64 space-y-6 shrink-0">
          <form method="GET" className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[hsl(var(--muted-foreground))]" />
              <Input
                name="keyword"
                placeholder="Search opportunities..."
                defaultValue={params.keyword ?? ""}
                className="pl-9"
              />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Category</p>
              <div className="space-y-1">
                <Link
                  href="/opportunities"
                  className={`block text-sm px-3 py-2 rounded-md transition-colors ${
                    !params.category
                      ? "bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))]"
                      : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--secondary))]"
                  }`}
                >
                  All categories
                </Link>
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/opportunities?category=${cat.id}${params.keyword ? `&keyword=${params.keyword}` : ""}`}
                    className={`block text-sm px-3 py-2 rounded-md transition-colors ${
                      params.category === cat.id
                        ? "bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))]"
                        : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--secondary))]"
                    }`}
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Delivery mode</p>
              <div className="space-y-1">
                {[
                  { value: "", label: "All modes" },
                  { value: "remote", label: "Remote" },
                  { value: "in_person", label: "In person" },
                  { value: "hybrid", label: "Hybrid" },
                ].map((m) => (
                  <Link
                    key={m.value}
                    href={`/opportunities?${m.value ? `mode=${m.value}` : ""}${params.category ? `&category=${params.category}` : ""}${params.keyword ? `&keyword=${params.keyword}` : ""}`}
                    className={`block text-sm px-3 py-2 rounded-md transition-colors ${
                      (params.mode ?? "") === m.value
                        ? "bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))]"
                        : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--secondary))]"
                    }`}
                  >
                    {m.label}
                  </Link>
                ))}
              </div>
            </div>
          </form>
        </aside>

        {/* Opportunity cards */}
        <div className="flex-1">
          {opportunities.length === 0 ? (
            <div className="text-center py-16 text-[hsl(var(--muted-foreground))]">
              <Search className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p className="text-lg">No opportunities found</p>
              <p className="text-sm mt-1">Try adjusting your filters</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {opportunities.map((opp) => (
                <Link key={opp.id} href={`/opportunities/${opp.id}`}>
                  <Card className="h-full hover:border-[hsl(var(--primary))]/50 transition-colors cursor-pointer">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base leading-tight">{opp.title}</CardTitle>
                        <Badge
                          variant={
                            opp.lifecycleStatus === "closing_soon"
                              ? "closing_soon"
                              : opp.lifecycleStatus === "upcoming"
                              ? "upcoming"
                              : "open"
                          }
                          className="shrink-0"
                        >
                          {opp.lifecycleStatus === "closing_soon"
                            ? "Closing soon"
                            : opp.lifecycleStatus === "upcoming"
                            ? "Upcoming"
                            : "Open"}
                        </Badge>
                      </div>
                      <CardDescription>{opp.categoryName}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {opp.description && (
                        <p className="text-sm text-[hsl(var(--muted-foreground))] line-clamp-2">
                          {opp.description}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-3 text-xs text-[hsl(var(--muted-foreground))]">
                        {opp.deliveryMode && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {opp.deliveryMode.replace("_", " ")}
                          </span>
                        )}
                        {opp.deadline && (
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {isClosingSoon(opp.deadline)
                              ? "Closing soon"
                              : formatDeadline(opp.deadline, opp.deadlineTimezone)}
                          </span>
                        )}
                      </div>
                      {opp.lastVerifiedAt && (
                        <p className="text-xs text-[hsl(var(--muted-foreground))]">
                          Verified {new Date(opp.lastVerifiedAt).toLocaleDateString()}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
