import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RatingBadge } from "@/components/site/rating-badge";
import { bucketRating, inr } from "@/lib/format";
import { ArrowUpDown, ExternalLink, ArrowUp, ArrowDown, Eye, Calendar, Building2, Target, TrendingUp } from "lucide-react";

export type ReportRow = {
  id: string;
  brokerage: string;
  title: string | null;
  rating: string;
  target_price: number | null;
  report_date: string;
  source_url: string | null;
};

type SortKey = "brokerage" | "report_date" | "rating" | "target_price" | "upside";
type SortDir = "asc" | "desc";

export function ReportsTable({ reports, currentPrice }: { reports: ReportRow[]; currentPrice: number | null }) {
  const [q, setQ] = useState("");
  const [rating, setRating] = useState<string>("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "report_date", dir: "desc" });
  const [preview, setPreview] = useState<ReportRow | null>(null);

  const brokers = useMemo(() => Array.from(new Set(reports.map((r) => r.brokerage))).sort(), [reports]);
  const [broker, setBroker] = useState("all");

  const filtered = useMemo(() => {
    const rows = reports.filter((r) => {
      if (q && !`${r.brokerage} ${r.title ?? ""}`.toLowerCase().includes(q.toLowerCase())) return false;
      if (broker !== "all" && r.brokerage !== broker) return false;
      if (rating !== "all" && bucketRating(r.rating) !== rating) return false;
      return true;
    });
    const k = sort.key, d = sort.dir === "asc" ? 1 : -1;
    rows.sort((a, b) => {
      let av: any, bv: any;
      if (k === "upside") {
        av = a.target_price && currentPrice ? (a.target_price - currentPrice) / currentPrice : -Infinity;
        bv = b.target_price && currentPrice ? (b.target_price - currentPrice) / currentPrice : -Infinity;
      } else { av = (a as any)[k]; bv = (b as any)[k]; }
      if (av == null) return 1;
      if (bv == null) return -1;
      return av < bv ? -1 * d : av > bv ? 1 * d : 0;
    });
    return rows;
  }, [reports, q, broker, rating, sort, currentPrice]);

  const toggle = (key: SortKey) => setSort((s) => s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "desc" });
  const SortIcon = ({ k }: { k: SortKey }) => sort.key !== k
    ? <ArrowUpDown className="ml-1 inline h-3 w-3 opacity-40" />
    : sort.dir === "asc" ? <ArrowUp className="ml-1 inline h-3 w-3" /> : <ArrowDown className="ml-1 inline h-3 w-3" />;

  return (
    <Card className="overflow-hidden p-0">
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
        <Input placeholder="Search brokerage or title…" value={q} onChange={(e) => setQ(e.target.value)} className="h-9 max-w-xs" />
        <Select value={broker} onValueChange={setBroker}>
          <SelectTrigger className="h-9 w-44"><SelectValue placeholder="All brokerages" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All brokerages</SelectItem>
            {brokers.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={rating} onValueChange={setRating}>
          <SelectTrigger className="h-9 w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All ratings</SelectItem>
            <SelectItem value="BUY">Buy</SelectItem>
            <SelectItem value="HOLD">Hold</SelectItem>
            <SelectItem value="SELL">Sell</SelectItem>
          </SelectContent>
        </Select>
        <div className="ml-auto text-xs text-muted-foreground">{filtered.length} of {reports.length} reports</div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-secondary/60 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="cursor-pointer px-4 py-2 text-left font-medium hover:text-foreground" onClick={() => toggle("brokerage")}>Brokerage<SortIcon k="brokerage" /></th>
              <th className="cursor-pointer px-4 py-2 text-left font-medium hover:text-foreground" onClick={() => toggle("report_date")}>Date<SortIcon k="report_date" /></th>
              <th className="cursor-pointer px-4 py-2 text-left font-medium hover:text-foreground" onClick={() => toggle("rating")}>Rating<SortIcon k="rating" /></th>
              <th className="cursor-pointer px-4 py-2 text-right font-medium hover:text-foreground" onClick={() => toggle("target_price")}>Target<SortIcon k="target_price" /></th>
              <th className="cursor-pointer px-4 py-2 text-right font-medium hover:text-foreground" onClick={() => toggle("upside")}>Upside<SortIcon k="upside" /></th>
              <th className="px-4 py-2 text-right font-medium">Report</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => {
              const upside = r.target_price && currentPrice ? ((r.target_price - currentPrice) / currentPrice) * 100 : null;
              return (
                <tr key={r.id} className="border-t border-border hover:bg-accent/40">
                  <td className="px-4 py-3">
                    <div className="font-medium">{r.brokerage}</div>
                    {r.title && <div className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{r.title}</div>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{new Date(r.report_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "2-digit" })}</td>
                  <td className="px-4 py-3"><RatingBadge rating={r.rating} /></td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">{r.target_price ? `₹${inr(r.target_price, 0)}` : "—"}</td>
                  <td className={"px-4 py-3 text-right tabular-nums font-medium " + (upside == null ? "text-muted-foreground" : upside >= 0 ? "text-success" : "text-danger")}>
                    {upside == null ? "—" : `${upside >= 0 ? "+" : ""}${upside.toFixed(1)}%`}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => setPreview(r)} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                      Preview <Eye className="h-3 w-3" />
                    </button>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-muted-foreground">No reports match these filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-lg">
          {preview && (() => {
            const upside = preview.target_price && currentPrice ? ((preview.target_price - currentPrice) / currentPrice) * 100 : null;
            return (
              <>
                <DialogHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <DialogTitle className="text-lg">{preview.brokerage}</DialogTitle>
                      <DialogDescription className="mt-1">{preview.title ?? "Equity research note"}</DialogDescription>
                    </div>
                    <RatingBadge rating={preview.rating} />
                  </div>
                </DialogHeader>
                <div className="grid grid-cols-2 gap-3 py-2">
                  <div className="rounded-lg border border-border bg-secondary/40 p-3">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Building2 className="h-3 w-3" />Brokerage</div>
                    <div className="mt-1 text-sm font-medium">{preview.brokerage}</div>
                  </div>
                  <div className="rounded-lg border border-border bg-secondary/40 p-3">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Calendar className="h-3 w-3" />Report date</div>
                    <div className="mt-1 text-sm font-medium">{new Date(preview.report_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</div>
                  </div>
                  <div className="rounded-lg border border-border bg-secondary/40 p-3">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Target className="h-3 w-3" />Target price</div>
                    <div className="mt-1 text-sm font-medium tabular-nums">{preview.target_price ? `₹${inr(preview.target_price, 0)}` : "—"}</div>
                  </div>
                  <div className="rounded-lg border border-border bg-secondary/40 p-3">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><TrendingUp className="h-3 w-3" />Implied upside</div>
                    <div className={"mt-1 text-sm font-medium tabular-nums " + (upside == null ? "text-muted-foreground" : upside >= 0 ? "text-success" : "text-danger")}>
                      {upside == null ? "—" : `${upside >= 0 ? "+" : ""}${upside.toFixed(1)}%`}
                    </div>
                  </div>
                </div>
                {currentPrice && (
                  <div className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                    Current market price: <span className="font-medium text-foreground tabular-nums">₹{inr(currentPrice, 2)}</span>
                  </div>
                )}
                <DialogFooter className="gap-2 sm:gap-2">
                  <Button variant="outline" onClick={() => setPreview(null)}>Close</Button>
                  {preview.source_url ? (
                    <Button asChild>
                      <a href={preview.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5">
                        Open full report <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                  ) : (
                    <Button disabled>No source link</Button>
                  )}
                </DialogFooter>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
