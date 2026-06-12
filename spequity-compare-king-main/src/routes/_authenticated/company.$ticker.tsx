import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ConsensusCard, TargetRange } from "@/components/compare/consensus";
import { ReportsTable } from "@/components/compare/reports-table";
import { inr, inrCr, pct } from "@/lib/format";
import { ArrowLeft, ExternalLink, Star, StarOff, TrendingDown, TrendingUp } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ScatterChart, Scatter, CartesianGrid } from "recharts";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/company/$ticker")({
  head: ({ params }) => ({ meta: [{ title: `${params.ticker} — Compare research · Spequity` }] }),
  component: CompanyPage,
});

function CompanyPage() {
  const { ticker } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: company, isLoading } = useQuery({
    queryKey: ["company", ticker],
    queryFn: async () => {
      const { data } = await supabase.from("companies").select("*").eq("ticker", ticker).maybeSingle();
      return data;
    },
  });
  const { data: reports } = useQuery({
    queryKey: ["reports", company?.id], enabled: !!company?.id,
    queryFn: async () => (await supabase.from("reports").select("*").eq("company_id", company!.id).order("report_date", { ascending: false })).data ?? [],
  });
  const { data: financials } = useQuery({
    queryKey: ["financials", company?.id], enabled: !!company?.id,
    queryFn: async () => (await supabase.from("financials").select("*").eq("company_id", company!.id).order("year")).data ?? [],
  });
  const { data: concalls } = useQuery({
    queryKey: ["concalls", company?.id], enabled: !!company?.id,
    queryFn: async () => (await supabase.from("concalls").select("*").eq("company_id", company!.id).order("concall_date", { ascending: false })).data ?? [],
  });
  const { data: watched } = useQuery({
    queryKey: ["watched", company?.id, user?.id], enabled: !!company?.id && !!user,
    queryFn: async () => {
      const { data } = await supabase.from("watchlist").select("id").eq("user_id", user!.id).eq("company_id", company!.id).maybeSingle();
      return !!data;
    },
  });
  const toggleWatch = useMutation({
    mutationFn: async () => {
      if (!user || !company) return;
      if (watched) await supabase.from("watchlist").delete().eq("user_id", user.id).eq("company_id", company.id);
      else await supabase.from("watchlist").insert({ user_id: user.id, company_id: company.id });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["watched"] }); qc.invalidateQueries({ queryKey: ["watchlist"] }); toast.success(watched ? "Removed from watchlist" : "Added to watchlist"); },
  });

  if (isLoading) return <div className="mx-auto max-w-7xl px-4 py-16 text-center text-muted-foreground">Loading…</div>;
  if (!company) throw notFound();

  const change = company.change_percent ?? 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <Link to="/search" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> All companies</Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight">{company.name}</h1>
            <span className="rounded-md border border-border bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">{company.ticker}</span>
          </div>
          <div className="mt-1 text-sm text-muted-foreground">{company.sector}</div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-3xl font-semibold tabular-nums">₹{inr(company.current_price ?? 0)}</div>
            <div className={"inline-flex items-center gap-1 text-sm font-medium " + (change >= 0 ? "text-success" : "text-danger")}>
              {change >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}{pct(change)} today
            </div>
          </div>
          <Button variant={watched ? "default" : "outline"} size="sm" onClick={() => toggleWatch.mutate()}>
            {watched ? <Star className="mr-1 h-4 w-4 fill-current" /> : <StarOff className="mr-1 h-4 w-4" />}
            {watched ? "Watching" : "Watch"}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="compare" className="mt-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="compare">Compare Reports ({reports?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="financials">Financials</TabsTrigger>
          <TabsTrigger value="concalls">Concalls</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="p-5 lg:col-span-2">
              <h2 className="text-sm font-semibold">About {company.name}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{company.about}</p>
            </Card>
            <Card className="p-5">
              <h2 className="text-sm font-semibold">Key stats</h2>
              <dl className="mt-3 space-y-2 text-sm">
                <Row k="Market cap" v={inrCr(company.market_cap)} />
                <Row k="P/E ratio" v={company.pe ? inr(company.pe) : "—"} />
                <Row k="ROE" v={company.roe ? `${company.roe}%` : "—"} />
                <Row k="Sector" v={company.sector ?? "—"} />
              </dl>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="compare" className="mt-4 space-y-6">
          <div className="grid gap-4 lg:grid-cols-2">
            <ConsensusCard reports={reports ?? []} currentPrice={company.current_price} />
            <TargetRange reports={reports ?? []} currentPrice={company.current_price} />
          </div>
          <ReportsTable reports={reports ?? []} currentPrice={company.current_price} />
          {(reports?.length ?? 0) > 0 && (
            <Card className="p-5">
              <h2 className="text-sm font-semibold">Target price timeline</h2>
              <div className="mt-3 h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                    <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                    <XAxis type="category" dataKey="date" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                    <YAxis type="number" dataKey="target" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} domain={["auto","auto"]} />
                    <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
                    <Scatter
                      data={(reports ?? []).map((r) => ({ date: new Date(r.report_date).toLocaleDateString("en-IN", { month: "short", year: "2-digit" }), target: r.target_price, brokerage: r.brokerage }))}
                      fill="var(--primary)"
                    />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="financials" className="mt-4">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="overflow-hidden p-0 lg:col-span-2">
              <table className="w-full text-sm">
                <thead className="bg-secondary/60 text-xs uppercase tracking-wider text-muted-foreground">
                  <tr><th className="px-4 py-2 text-left font-medium">Year</th><th className="px-4 py-2 text-right font-medium">Revenue (₹ Cr)</th><th className="px-4 py-2 text-right font-medium">Net Profit (₹ Cr)</th><th className="px-4 py-2 text-right font-medium">EPS (₹)</th></tr>
                </thead>
                <tbody>
                  {financials?.map((f) => (
                    <tr key={f.id} className="border-t border-border">
                      <td className="px-4 py-3 font-medium">FY{f.year}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{f.revenue ? inr(f.revenue, 0) : "—"}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{f.net_profit ? inr(f.net_profit, 0) : "—"}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{f.eps ? inr(f.eps) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <Card className="p-5">
              <h2 className="text-sm font-semibold">Revenue trend</h2>
              <div className="mt-2 h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={financials ?? []} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
                    <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                    <XAxis dataKey="year" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickFormatter={(y) => `FY${y}`} />
                    <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                    <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
                    <Line type="monotone" dataKey="revenue" stroke="var(--primary)" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="concalls" className="mt-4">
          <Card className="overflow-hidden p-0">
            <table className="w-full text-sm">
              <thead className="bg-secondary/60 text-xs uppercase tracking-wider text-muted-foreground">
                <tr><th className="px-4 py-2 text-left font-medium">Quarter</th><th className="px-4 py-2 text-left font-medium">Date</th><th className="px-4 py-2 text-left font-medium">Type</th><th className="px-4 py-2 text-right font-medium">Link</th></tr>
              </thead>
              <tbody>
                {concalls?.map((c) => (
                  <tr key={c.id} className="border-t border-border hover:bg-accent/40">
                    <td className="px-4 py-3 font-medium">{c.quarter}</td>
                    <td className="px-4 py-3 text-muted-foreground">{c.concall_date ? new Date(c.concall_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}</td>
                    <td className="px-4 py-3"><span className="rounded-md border border-border bg-secondary px-2 py-0.5 text-xs uppercase tracking-wide">{c.kind}</span></td>
                    <td className="px-4 py-3 text-right"><a href={c.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">Open <ExternalLink className="h-3 w-3" /></a></td>
                  </tr>
                ))}
                {(concalls?.length ?? 0) === 0 && <tr><td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">No concall links yet.</td></tr>}
              </tbody>
            </table>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between border-b border-border pb-2 last:border-0"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium tabular-nums">{v}</dd></div>;
}
