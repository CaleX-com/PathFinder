import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/layout/navbar";

export const metadata: Metadata = {
  title: "PathFinder — Opportunity Discovery for Nigerian Students",
  description:
    "Find scholarships, internships, fellowships and funded programmes. Check your eligibility and get a personalised readiness plan.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[hsl(var(--background))] text-[hsl(var(--foreground))] antialiased">
        <Navbar />
        <main>{children}</main>
      </body>
    </html>
  );
}
