import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { inr, inrCr, pct } from "@/lib/format";
import { Search as SearchIcon } from "lucide-react";

export const Route = createFileRoute("/_authenticated/search")({
  head: () => ({ meta: [{ title: "Search — Spequity" }] }),
  component: SearchPage,
});

function SearchPage() {
  const [q, setQ] = useState("");
  const { data } = useQuery({
    queryKey: ["companies"],
    queryFn: async () => (await supabase.from("companies").select("*").order("name")).data ?? [],
  });
  const filtered = (data ?? []).filter((c) => {
    if (!q) return true;
    const s = q.toLowerCase();
    return c.name.toLowerCase().includes(s) || c.ticker.toLowerCase().includes(s) || (c.sector ?? "").toLowerCase().includes(s);
  });
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Search companies</h1>
      <p className="text-sm text-muted-foreground">Find any listed company by name, ticker or sector.</p>
      <div className="relative mt-5">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try 'RELIANCE', 'IT Services', 'HDFC'…" className="h-12 pl-10 text-base" />
      </div>
      <Card className="mt-6 overflow-hidden p-0">
        <table className="w-full text-sm">
          <thead className="bg-secondary/60 text-xs uppercase tracking-wider text-muted-foreground">
            <tr><th className="px-4 py-2 text-left font-medium">Company</th><th className="px-4 py-2 text-left font-medium">Sector</th><th className="px-4 py-2 text-right font-medium">Price</th><th className="px-4 py-2 text-right font-medium">Change</th><th className="px-4 py-2 text-right font-medium">Mkt Cap</th></tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id} className="border-t border-border hover:bg-accent/40">
                <td className="px-4 py-3"><Link to="/company/$ticker" params={{ ticker: c.ticker }} className="font-medium hover:text-primary">{c.name}</Link><div className="text-xs text-muted-foreground">{c.ticker}</div></td>
                <td className="px-4 py-3 text-muted-foreground">{c.sector}</td>
                <td className="px-4 py-3 text-right tabular-nums">₹{inr(c.current_price ?? 0)}</td>
                <td className={"px-4 py-3 text-right tabular-nums " + ((c.change_percent ?? 0) >= 0 ? "text-success" : "text-danger")}>{pct(c.change_percent)}</td>
                <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">{inrCr(c.market_cap)}</td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">No companies match "{q}"</td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
