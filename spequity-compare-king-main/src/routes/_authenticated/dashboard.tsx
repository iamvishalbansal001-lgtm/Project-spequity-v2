import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { RatingBadge } from "@/components/site/rating-badge";
import { inr, inrCr, pct, bucketRating } from "@/lib/format";
import { ArrowRight, TrendingUp, TrendingDown } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Spequity" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { data: companies } = useQuery({
    queryKey: ["companies"],
    queryFn: async () => (await supabase.from("companies").select("*").order("market_cap", { ascending: false })).data ?? [],
  });
  const { data: latest } = useQuery({
    queryKey: ["latest-reports"],
    queryFn: async () => (await supabase.from("reports").select("*, companies(name,ticker)").order("report_date", { ascending: false }).limit(8)).data ?? [],
  });
  const { data: coverage } = useQuery({
    queryKey: ["coverage"],
    queryFn: async () => {
      const { data } = await supabase.from("reports").select("company_id, companies(name,ticker,current_price)");
      const counts = new Map<string, { count: number; ticker: string; name: string; price: number | null }>();
      (data ?? []).forEach((r: any) => {
        const k = r.company_id;
        const c = counts.get(k) ?? { count: 0, ticker: r.companies.ticker, name: r.companies.name, price: r.companies.current_price };
        c.count++; counts.set(k, c);
      });
      return Array.from(counts.values()).sort((a, b) => b.count - a.count).slice(0, 5);
    },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Market overview</h1>
          <p className="text-sm text-muted-foreground">Top-covered Indian stocks and the latest brokerage actions.</p>
        </div>
        <Link to="/search" className="text-sm font-medium text-primary hover:underline">Browse all companies →</Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-0 lg:col-span-2">
          <div className="border-b border-border p-4"><h2 className="text-sm font-semibold">Most-covered stocks</h2></div>
          <table className="w-full text-sm">
            <thead className="bg-secondary/60 text-xs uppercase tracking-wider text-muted-foreground">
              <tr><th className="px-4 py-2 text-left font-medium">Company</th><th className="px-4 py-2 text-right font-medium">Price</th><th className="px-4 py-2 text-right font-medium">Coverage</th><th className="px-4 py-2"></th></tr>
            </thead>
            <tbody>
              {coverage?.map((c) => (
                <tr key={c.ticker} className="border-t border-border hover:bg-accent/40">
                  <td className="px-4 py-3"><div className="font-medium">{c.name}</div><div className="text-xs text-muted-foreground">{c.ticker}</div></td>
                  <td className="px-4 py-3 text-right tabular-nums">₹{c.price ? inr(c.price) : "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{c.count} brokers</td>
                  <td className="px-4 py-3 text-right"><Link to="/company/$ticker" params={{ ticker: c.ticker }} className="text-xs font-medium text-primary hover:underline">Compare <ArrowRight className="ml-0.5 inline h-3 w-3" /></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="p-0">
          <div className="border-b border-border p-4"><h2 className="text-sm font-semibold">Market snapshot</h2></div>
          <div className="divide-y divide-border">
            {companies?.slice(0, 6).map((c) => (
              <Link key={c.id} to="/company/$ticker" params={{ ticker: c.ticker }} className="flex items-center justify-between px-4 py-3 hover:bg-accent/40">
                <div><div className="text-sm font-medium">{c.ticker}</div><div className="text-xs text-muted-foreground">{inrCr(c.market_cap)}</div></div>
                <div className="text-right">
                  <div className="text-sm font-medium tabular-nums">₹{inr(c.current_price ?? 0)}</div>
                  <div className={"text-xs tabular-nums " + ((c.change_percent ?? 0) >= 0 ? "text-success" : "text-danger")}>
                    {(c.change_percent ?? 0) >= 0 ? <TrendingUp className="mr-0.5 inline h-3 w-3" /> : <TrendingDown className="mr-0.5 inline h-3 w-3" />}
                    {pct(c.change_percent)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-6 p-0">
        <div className="border-b border-border p-4"><h2 className="text-sm font-semibold">Latest research</h2></div>
        <table className="w-full text-sm">
          <thead className="bg-secondary/60 text-xs uppercase tracking-wider text-muted-foreground">
            <tr><th className="px-4 py-2 text-left font-medium">Stock</th><th className="px-4 py-2 text-left font-medium">Brokerage</th><th className="px-4 py-2 text-left font-medium">Rating</th><th className="px-4 py-2 text-right font-medium">Target</th><th className="px-4 py-2 text-left font-medium">Date</th></tr>
          </thead>
          <tbody>
            {latest?.map((r: any) => (
              <tr key={r.id} className="border-t border-border hover:bg-accent/40">
                <td className="px-4 py-3"><Link to="/company/$ticker" params={{ ticker: r.companies.ticker }} className="font-medium hover:text-primary">{r.companies.name}</Link><div className="text-xs text-muted-foreground">{r.companies.ticker}</div></td>
                <td className="px-4 py-3">{r.brokerage}</td>
                <td className="px-4 py-3"><RatingBadge rating={r.rating} /></td>
                <td className="px-4 py-3 text-right tabular-nums">₹{r.target_price ? inr(r.target_price, 0) : "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{new Date(r.report_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "2-digit" })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
