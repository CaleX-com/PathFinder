import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, CheckCircle, Search, Sparkles, Shield } from "lucide-react";

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="relative mx-auto max-w-7xl px-4 sm:px-6 py-24 text-center">
        <Badge variant="outline" className="mb-6 text-[hsl(var(--primary))] border-[hsl(var(--primary))]/30">
          For Nigerian Undergraduates & Graduates
        </Badge>
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight mb-6">
          Find your next{" "}
          <span className="text-[hsl(var(--primary))]">opportunity</span>
        </h1>
        <p className="text-lg sm:text-xl text-[hsl(var(--muted-foreground))] max-w-2xl mx-auto mb-10">
          Scholarships, internships, fellowships and funded programmes — curated from official sources,
          with real eligibility checks based on your profile.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/opportunities">
            <Button size="lg" className="gap-2">
              Browse opportunities <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/sign-up">
            <Button size="lg" variant="outline">
              Create free account
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: Search,
              title: "Curated catalogue",
              description: "Every listing verified against official sources with evidence and last-checked dates.",
            },
            {
              icon: CheckCircle,
              title: "Real eligibility checks",
              description: "Plain logic compares your profile to stated requirements. No guessing.",
            },
            {
              icon: Sparkles,
              title: "AI readiness plans",
              description: "DeepSeek explains your result and builds a plan from verified facts.",
            },
            {
              icon: Shield,
              title: "Honest data",
              description: "Missing info stays unknown. No inflated eligibility. No invented deadlines.",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6"
            >
              <f.icon className="h-8 w-8 text-[hsl(var(--primary))] mb-4" />
              <h3 className="font-semibold mb-2">{f.title}</h3>
              <p className="text-sm text-[hsl(var(--muted-foreground))]">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16 text-center">
        <div className="rounded-2xl border border-[hsl(var(--primary))]/20 bg-[hsl(var(--primary))]/5 p-12">
          <h2 className="text-3xl font-bold mb-4">Ready to find your opportunity?</h2>
          <p className="text-[hsl(var(--muted-foreground))] mb-8">
            Create a profile and get personalised eligibility results in minutes.
          </p>
          <Link href="/sign-up">
            <Button size="lg">Get started for free</Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
