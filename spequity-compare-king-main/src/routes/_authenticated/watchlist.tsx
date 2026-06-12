import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { inr, pct } from "@/lib/format";
import { Trash2, TrendingDown, TrendingUp, Star } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/watchlist")({
  head: () => ({ meta: [{ title: "Your watchlist — Spequity" }] }),
  component: WatchlistPage,
});

function WatchlistPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["watchlist", user?.id], enabled: !!user,
    queryFn: async () => (await supabase.from("watchlist").select("id, companies(*)").eq("user_id", user!.id)).data ?? [],
  });
  const remove = useMutation({
    mutationFn: async (id: string) => { await supabase.from("watchlist").delete().eq("id", id); },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["watchlist"] }); toast.success("Removed"); },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Your watchlist</h1>
      <p className="text-sm text-muted-foreground">Stocks you're tracking.</p>
      <Card className="mt-6 overflow-hidden p-0">
        {(data?.length ?? 0) === 0 ? (
          <div className="px-6 py-16 text-center">
            <Star className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-3 text-sm text-muted-foreground">No stocks yet. Add some from any company page.</p>
            <Link to="/search"><Button variant="outline" className="mt-4">Browse companies</Button></Link>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-secondary/60 text-xs uppercase tracking-wider text-muted-foreground">
              <tr><th className="px-4 py-2 text-left font-medium">Company</th><th className="px-4 py-2 text-right font-medium">Price</th><th className="px-4 py-2 text-right font-medium">Change</th><th className="px-4 py-2"></th></tr>
            </thead>
            <tbody>
              {data?.map((w: any) => (
                <tr key={w.id} className="border-t border-border hover:bg-accent/40">
                  <td className="px-4 py-3"><Link to="/company/$ticker" params={{ ticker: w.companies.ticker }} className="font-medium hover:text-primary">{w.companies.name}</Link><div className="text-xs text-muted-foreground">{w.companies.ticker}</div></td>
                  <td className="px-4 py-3 text-right tabular-nums">₹{inr(w.companies.current_price ?? 0)}</td>
                  <td className={"px-4 py-3 text-right tabular-nums " + ((w.companies.change_percent ?? 0) >= 0 ? "text-success" : "text-danger")}>
                    {(w.companies.change_percent ?? 0) >= 0 ? <TrendingUp className="mr-0.5 inline h-3 w-3" /> : <TrendingDown className="mr-0.5 inline h-3 w-3" />}
                    {pct(w.companies.change_percent)}
                  </td>
                  <td className="px-4 py-3 text-right"><Button variant="ghost" size="sm" onClick={() => remove.mutate(w.id)}><Trash2 className="h-4 w-4" /></Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
