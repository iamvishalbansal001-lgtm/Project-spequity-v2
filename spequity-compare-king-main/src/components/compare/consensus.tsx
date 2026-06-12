import { useMemo } from "react";
import { bucketRating, inr, pct } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Users } from "lucide-react";

export type ReportLite = { rating: string; target_price: number | null; report_date: string };

export function ConsensusCard({ reports, currentPrice }: { reports: ReportLite[]; currentPrice: number | null }) {
  const stats = useMemo(() => {
    const targets = reports.map((r) => r.target_price).filter((n): n is number => n != null);
    const avg = targets.length ? targets.reduce((a, b) => a + b, 0) / targets.length : null;
    const hi = targets.length ? Math.max(...targets) : null;
    const lo = targets.length ? Math.min(...targets) : null;
    const buckets = { BUY: 0, HOLD: 0, SELL: 0 };
    reports.forEach((r) => buckets[bucketRating(r.rating)]++);
    const total = reports.length;
    const upside = avg && currentPrice ? ((avg - currentPrice) / currentPrice) * 100 : null;
    const latest = reports.map((r) => r.report_date).sort().at(-1) ?? null;
    return { avg, hi, lo, buckets, total, upside, latest };
  }, [reports, currentPrice]);

  const pct100 = (n: number) => (stats.total ? (n / stats.total) * 100 : 0);

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Street consensus</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-semibold tabular-nums">₹{stats.avg ? inr(stats.avg, 0) : "—"}</span>
            <span className="text-xs text-muted-foreground">avg target</span>
          </div>
          {stats.upside != null && (
            <div className={"mt-1 inline-flex items-center gap-1 text-sm font-medium " + (stats.upside >= 0 ? "text-success" : "text-danger")}>
              {stats.upside >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
              {pct(stats.upside)} implied
            </div>
          )}
        </div>
        <div className="text-right text-xs text-muted-foreground">
          <div className="inline-flex items-center gap-1"><Users className="h-3 w-3" /> {stats.total} brokers</div>
          {stats.latest && <div className="mt-1">Updated {new Date(stats.latest).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</div>}
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex justify-between text-xs text-muted-foreground">
          <span>Rating distribution</span>
          <span>{stats.buckets.BUY} BUY · {stats.buckets.HOLD} HOLD · {stats.buckets.SELL} SELL</span>
        </div>
        <div className="flex h-2 overflow-hidden rounded-full bg-muted">
          <div className="bg-success" style={{ width: pct100(stats.buckets.BUY) + "%" }} />
          <div className="bg-warning" style={{ width: pct100(stats.buckets.HOLD) + "%" }} />
          <div className="bg-danger" style={{ width: pct100(stats.buckets.SELL) + "%" }} />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-4 text-sm">
        <div><div className="text-xs text-muted-foreground">Low</div><div className="mt-0.5 font-medium tabular-nums">₹{stats.lo ? inr(stats.lo, 0) : "—"}</div></div>
        <div><div className="text-xs text-muted-foreground">Average</div><div className="mt-0.5 font-medium tabular-nums">₹{stats.avg ? inr(stats.avg, 0) : "—"}</div></div>
        <div><div className="text-xs text-muted-foreground">High</div><div className="mt-0.5 font-medium tabular-nums">₹{stats.hi ? inr(stats.hi, 0) : "—"}</div></div>
      </div>
    </Card>
  );
}

export function TargetRange({ reports, currentPrice }: { reports: ReportLite[]; currentPrice: number | null }) {
  const targets = reports.map((r) => r.target_price).filter((n): n is number => n != null);
  if (!targets.length || !currentPrice) return null;
  const avg = targets.reduce((a, b) => a + b, 0) / targets.length;
  const hi = Math.max(...targets);
  const lo = Math.min(...targets);
  const min = Math.min(lo, currentPrice) * 0.97;
  const max = Math.max(hi, currentPrice) * 1.03;
  const pos = (v: number) => ((v - min) / (max - min)) * 100;

  return (
    <Card className="p-5">
      <div className="mb-3 flex items-baseline justify-between">
        <div className="text-xs uppercase tracking-wider text-muted-foreground">Target price range</div>
        <div className="text-xs text-muted-foreground">Current ₹{inr(currentPrice, 0)}</div>
      </div>
      <div className="relative h-12">
        <div className="absolute left-0 right-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-gradient-to-r from-danger/40 via-warning/40 to-success/50" />
        <div className="absolute top-1/2 h-4 w-1 -translate-y-1/2 rounded bg-foreground" style={{ left: `calc(${pos(currentPrice)}% - 2px)` }} title={`Current ₹${inr(currentPrice, 0)}`} />
        <div className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-primary shadow" style={{ left: pos(avg) + "%" }} title={`Avg ₹${inr(avg, 0)}`} />
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-muted-foreground tabular-nums">
        <span>Low ₹{inr(lo, 0)}</span>
        <span>Avg ₹{inr(avg, 0)}</span>
        <span>High ₹{inr(hi, 0)}</span>
      </div>
    </Card>
  );
}
