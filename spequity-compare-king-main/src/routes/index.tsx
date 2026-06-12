import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight, BarChart3, GitCompare, ListChecks, Lock } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Spequity — Every broker's view on a stock, compared in one place" },
      { name: "description", content: "Members-only research aggregator for Indian equities. Compare brokerage reports, targets and ratings side by side." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div>
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-primary/5 via-background to-background">
        <div className="mx-auto max-w-7xl px-4 py-20 lg:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-success" /> Built for serious Indian-market investors
            </div>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
              Every broker's view on a stock,<br className="hidden sm:inline" />
              <span className="text-primary"> compared in one place.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">
              Spequity aggregates equity research reports from leading brokerages — Morgan Stanley, Jefferies, Kotak, Motilal Oswal and more — alongside financials and earnings-call records for every listed Indian company.
            </p>
            <div className="mt-8 flex items-center justify-center gap-3">
              <Link to="/auth" search={{ mode: "signup" } as never}>
                <Button size="lg" className="h-11 px-6">Create free account <ArrowRight className="ml-2 h-4 w-4" /></Button>
              </Link>
              <Link to="/auth"><Button size="lg" variant="outline" className="h-11 px-6">Sign in</Button></Link>
            </div>
            <p className="mt-3 text-xs text-muted-foreground"><Lock className="mr-1 inline h-3 w-3" /> Members-only — sign up to access reports and data.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="grid gap-6 sm:grid-cols-3">
          {[
            { i: GitCompare, t: "Compare side by side", d: "See every brokerage's rating and target price for any stock in a sortable, filterable table." },
            { i: BarChart3, t: "Consensus at a glance", d: "Average / high / low targets, rating distribution and implied upside — all on one card." },
            { i: ListChecks, t: "Financials + concalls", d: "Yearly revenue, profit and EPS plus direct links to quarterly transcripts and audio." },
          ].map(({ i: I, t, d }) => (
            <div key={t} className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <div className="mb-3 grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary"><I className="h-5 w-5" /></div>
              <div className="font-semibold">{t}</div>
              <div className="mt-1 text-sm text-muted-foreground">{d}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
