import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { inr, pct, bucketRating } from "@/lib/format";
import { X } from "lucide-react";

export const Route = createFileRoute("/_authenticated/compare")({
  head: () => ({ meta: [{ title: "Compare companies — Spequity" }] }),
  component: ComparePage,
});

function ComparePage() {
  const [picks, setPicks] = useState<string[]>([]);
  const { data: companies } = useQuery({
    queryKey: ["companies"],
    queryFn: async () => (await supabase.from("companies").select("*").order("name")).data ?? [],
  });
  const { data: allReports } = useQuery({
    queryKey: ["all-reports"],
    queryFn: async () => (await supabase.from("reports").select("company_id,rating,target_price")).data ?? [],
  });

  const rows = useMemo(() => {
    return picks.map((id) => {
      const c = companies?.find((x) => x.id === id);
      const r = (allReports ?? []).filter((r) => r.company_id === id);
      const targets = r.map((x) => x.target_price).filter((n): n is number => n != null);
      const avg = targets.length ? targets.reduce((a, b) => a + b, 0) / targets.length : null;
      const buckets = { BUY: 0, HOLD: 0, SELL: 0 };
      r.forEach((x) => buckets[bucketRating(x.rating)]++);
      const upside = avg && c?.current_price ? ((avg - c.current_price) / c.current_price) * 100 : null;
      return { c, r, avg, buckets, upside, hi: targets.length ? Math.max(...targets) : null, lo: targets.length ? Math.min(...targets) : null };
    });
  }, [picks, companies, allReports]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Compare companies</h1>
      <p className="text-sm text-muted-foreground">Pick up to 3 stocks and compare street consensus side by side.</p>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {[0, 1, 2].map((slot) => (
          <Select key={slot} value={picks[slot] ?? ""} onValueChange={(v) => { const n = [...picks]; n[slot] = v; setPicks(n.filter(Boolean)); }}>
            <SelectTrigger className="h-10 w-56"><SelectValue placeholder={`Stock ${slot + 1}`} /></SelectTrigger>
            <SelectContent>{companies?.filter((c) => !picks.includes(c.id) || picks[slot] === c.id).map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.name} · {c.ticker}</SelectItem>
            ))}</SelectContent>
          </Select>
        ))}
        {picks.length > 0 && <Button variant="ghost" size="sm" onClick={() => setPicks([])}><X className="mr-1 h-4 w-4" />Clear</Button>}
      </div>

      {rows.length > 0 && (
        <div className="mt-6 grid gap-4" style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0,1fr))` }}>
          {rows.map(({ c, avg, buckets, upside, hi, lo, r }, i) => c && (
            <Card key={i} className="p-5">
              <div className="flex items-baseline justify-between">
                <div><div className="font-semibold">{c.name}</div><div className="text-xs text-muted-foreground">{c.ticker}</div></div>
                <div className="text-right"><div className="text-lg font-semibold tabular-nums">₹{inr(c.current_price ?? 0)}</div><div className={"text-xs " + ((c.change_percent ?? 0) >= 0 ? "text-success" : "text-danger")}>{pct(c.change_percent)}</div></div>
              </div>
              <dl className="mt-4 space-y-2 text-sm">
                <Row k="Coverage" v={`${r.length} brokers`} />
                <Row k="Avg target" v={avg ? `₹${inr(avg, 0)}` : "—"} />
                <Row k="Implied upside" v={upside != null ? `${upside >= 0 ? "+" : ""}${upside.toFixed(1)}%` : "—"} cls={upside != null ? (upside >= 0 ? "text-success" : "text-danger") : ""} />
                <Row k="Range" v={lo && hi ? `₹${inr(lo, 0)} – ₹${inr(hi, 0)}` : "—"} />
                <Row k="Rating split" v={`${buckets.BUY}B · ${buckets.HOLD}H · ${buckets.SELL}S`} />
                <Row k="P/E" v={c.pe ? inr(c.pe) : "—"} />
                <Row k="ROE" v={c.roe ? `${c.roe}%` : "—"} />
              </dl>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function Row({ k, v, cls }: { k: string; v: string; cls?: string }) {
  return <div className="flex justify-between border-b border-border pb-2 last:border-0"><dt className="text-muted-foreground">{k}</dt><dd className={"font-medium tabular-nums " + (cls ?? "")}>{v}</dd></div>;
}
