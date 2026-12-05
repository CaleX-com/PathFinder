import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]",
        secondary: "border-transparent bg-[hsl(var(--secondary))] text-[hsl(var(--secondary-foreground))]",
        destructive: "border-transparent bg-[hsl(var(--destructive))] text-white",
        outline: "border-[hsl(var(--border))] text-[hsl(var(--foreground))]",
        eligible: "border-transparent bg-green-500/20 text-green-400 border-green-500/30",
        not_eligible: "border-transparent bg-red-500/20 text-red-400 border-red-500/30",
        likely_eligible: "border-transparent bg-blue-500/20 text-blue-400 border-blue-500/30",
        needs_review: "border-transparent bg-amber-500/20 text-amber-400 border-amber-500/30",
        unknown: "border-transparent bg-slate-500/20 text-slate-400 border-slate-500/30",
        open: "border-transparent bg-green-500/20 text-green-400 border-green-500/30",
        closing_soon: "border-transparent bg-amber-500/20 text-amber-400 border-amber-500/30",
        upcoming: "border-transparent bg-blue-500/20 text-blue-400 border-blue-500/30",
        closed: "border-transparent bg-slate-500/20 text-slate-400 border-slate-500/30",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  variant?: "default" | "secondary" | "destructive" | "outline" | "eligible" | "not_eligible" | "likely_eligible" | "needs_review" | "unknown" | "open" | "closing_soon" | "upcoming" | "closed";
}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
