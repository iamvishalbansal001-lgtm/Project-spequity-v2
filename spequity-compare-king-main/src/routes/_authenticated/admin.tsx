import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { getGitHubSyncStatus } from "@/lib/github-sync.functions";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trash2, Plus, Shield, Github, ExternalLink, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw redirect({ to: "/auth" });
    const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle();
    if (!data) throw redirect({ to: "/dashboard" });
  },
  head: () => ({ meta: [{ title: "Admin — Spequity" }] }),
  component: AdminPage,
});

function AdminPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-center gap-2">
        <Shield className="h-5 w-5 text-primary" />
        <h1 className="text-2xl font-semibold tracking-tight">Admin panel</h1>
      </div>
      <Tabs defaultValue="companies">
        <TabsList>
          <TabsTrigger value="companies">Companies</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
          <TabsTrigger value="financials">Financials</TabsTrigger>
          <TabsTrigger value="concalls">Concalls</TabsTrigger>
          <TabsTrigger value="settings">Site settings</TabsTrigger>
          <TabsTrigger value="github">GitHub sync</TabsTrigger>
        </TabsList>
        <TabsContent value="companies" className="mt-4"><CompaniesAdmin /></TabsContent>
        <TabsContent value="reports" className="mt-4"><ReportsAdmin /></TabsContent>
        <TabsContent value="financials" className="mt-4"><FinancialsAdmin /></TabsContent>
        <TabsContent value="concalls" className="mt-4"><ConcallsAdmin /></TabsContent>
        <TabsContent value="settings" className="mt-4"><SettingsAdmin /></TabsContent>
        <TabsContent value="github" className="mt-4"><GitHubSyncAdmin /></TabsContent>
      </Tabs>
    </div>
  );
}

function useCompanies() {
  return useQuery({ queryKey: ["admin-companies"], queryFn: async () => (await supabase.from("companies").select("*").order("name")).data ?? [] });
}

function CompaniesAdmin() {
  const qc = useQueryClient();
  const { data } = useCompanies();
  const [f, setF] = useState({ name: "", ticker: "", sector: "", current_price: "", change_percent: "", market_cap: "", pe: "", roe: "", about: "" });
  const create = useMutation({
    mutationFn: async () => {
      const payload: any = { ...f };
      ["current_price","change_percent","market_cap","pe","roe"].forEach((k) => { payload[k] = payload[k] === "" ? null : Number(payload[k]); });
      const { error } = await supabase.from("companies").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries(); setF({ name: "", ticker: "", sector: "", current_price: "", change_percent: "", market_cap: "", pe: "", roe: "", about: "" }); toast.success("Company added"); },
    onError: (e: any) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("companies").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries(); toast.success("Deleted"); },
  });
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="p-5 lg:col-span-1">
        <h2 className="text-sm font-semibold">Add company</h2>
        <div className="mt-3 space-y-2">
          {[
            ["name", "Name"], ["ticker", "Ticker"], ["sector", "Sector"],
            ["current_price", "Current price (₹)"], ["change_percent", "Change %"], ["market_cap", "Market cap (₹ Cr)"],
            ["pe", "P/E"], ["roe", "ROE %"],
          ].map(([k, l]) => (
            <div key={k}><Label className="text-xs">{l}</Label><Input value={(f as any)[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="h-9" /></div>
          ))}
          <div><Label className="text-xs">About</Label><Textarea value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} rows={3} /></div>
          <Button className="w-full" onClick={() => create.mutate()} disabled={!f.name || !f.ticker}><Plus className="mr-1 h-4 w-4" />Add</Button>
        </div>
      </Card>
      <Card className="overflow-hidden p-0 lg:col-span-2">
        <table className="w-full text-sm">
          <thead className="bg-secondary/60 text-xs uppercase tracking-wider text-muted-foreground">
            <tr><th className="px-3 py-2 text-left font-medium">Company</th><th className="px-3 py-2 text-left font-medium">Sector</th><th className="px-3 py-2 text-right font-medium">Price</th><th className="px-3 py-2"></th></tr>
          </thead>
          <tbody>
            {data?.map((c) => (
              <tr key={c.id} className="border-t border-border">
                <td className="px-3 py-2"><div className="font-medium">{c.name}</div><div className="text-xs text-muted-foreground">{c.ticker}</div></td>
                <td className="px-3 py-2 text-muted-foreground">{c.sector}</td>
                <td className="px-3 py-2 text-right tabular-nums">₹{c.current_price ?? "—"}</td>
                <td className="px-3 py-2 text-right"><Button variant="ghost" size="sm" onClick={() => del.mutate(c.id)}><Trash2 className="h-4 w-4" /></Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function ReportsAdmin() {
  const qc = useQueryClient();
  const { data: companies } = useCompanies();
  const { data: reports } = useQuery({ queryKey: ["admin-reports"], queryFn: async () => (await supabase.from("reports").select("*, companies(name,ticker)").order("created_at", { ascending: false }).limit(50)).data ?? [] });
  const [f, setF] = useState({ company_id: "", brokerage: "", title: "", rating: "BUY", target_price: "", report_date: new Date().toISOString().slice(0,10), source_url: "" });
  const create = useMutation({
    mutationFn: async () => {
      const payload: any = { ...f, target_price: f.target_price === "" ? null : Number(f.target_price) };
      const { error } = await supabase.from("reports").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries(); setF({ ...f, brokerage: "", title: "", target_price: "", source_url: "" }); toast.success("Report added"); },
    onError: (e: any) => toast.error(e.message),
  });
  const del = useMutation({ mutationFn: async (id: string) => { await supabase.from("reports").delete().eq("id", id); }, onSuccess: () => { qc.invalidateQueries(); toast.success("Deleted"); } });
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="p-5">
        <h2 className="text-sm font-semibold">Add report</h2>
        <div className="mt-3 space-y-2">
          <Select value={f.company_id} onValueChange={(v) => setF({ ...f, company_id: v })}>
            <SelectTrigger className="h-9"><SelectValue placeholder="Company" /></SelectTrigger>
            <SelectContent>{companies?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
          </Select>
          <Input placeholder="Brokerage" value={f.brokerage} onChange={(e) => setF({ ...f, brokerage: e.target.value })} className="h-9" />
          <Input placeholder="Report title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className="h-9" />
          <Select value={f.rating} onValueChange={(v) => setF({ ...f, rating: v })}>
            <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
            <SelectContent>{["BUY","ADD","ACCUMULATE","HOLD","NEUTRAL","REDUCE","SELL"].map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
          </Select>
          <Input placeholder="Target price (₹)" type="number" value={f.target_price} onChange={(e) => setF({ ...f, target_price: e.target.value })} className="h-9" />
          <Input type="date" value={f.report_date} onChange={(e) => setF({ ...f, report_date: e.target.value })} className="h-9" />
          <Input placeholder="Source URL" value={f.source_url} onChange={(e) => setF({ ...f, source_url: e.target.value })} className="h-9" />
          <Button className="w-full" onClick={() => create.mutate()} disabled={!f.company_id || !f.brokerage}><Plus className="mr-1 h-4 w-4" />Add report</Button>
        </div>
      </Card>
      <Card className="overflow-hidden p-0 lg:col-span-2">
        <table className="w-full text-sm">
          <thead className="bg-secondary/60 text-xs uppercase tracking-wider text-muted-foreground">
            <tr><th className="px-3 py-2 text-left font-medium">Stock</th><th className="px-3 py-2 text-left font-medium">Brokerage</th><th className="px-3 py-2 text-left font-medium">Rating</th><th className="px-3 py-2 text-right font-medium">Target</th><th className="px-3 py-2"></th></tr>
          </thead>
          <tbody>
            {reports?.map((r: any) => (
              <tr key={r.id} className="border-t border-border">
                <td className="px-3 py-2">{r.companies?.ticker}</td>
                <td className="px-3 py-2">{r.brokerage}</td>
                <td className="px-3 py-2">{r.rating}</td>
                <td className="px-3 py-2 text-right tabular-nums">₹{r.target_price ?? "—"}</td>
                <td className="px-3 py-2 text-right"><Button variant="ghost" size="sm" onClick={() => del.mutate(r.id)}><Trash2 className="h-4 w-4" /></Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function FinancialsAdmin() {
  const qc = useQueryClient();
  const { data: companies } = useCompanies();
  const [f, setF] = useState({ company_id: "", year: String(new Date().getFullYear()), revenue: "", net_profit: "", eps: "" });
  const create = useMutation({
    mutationFn: async () => {
      const payload: any = { company_id: f.company_id, year: Number(f.year), revenue: f.revenue === "" ? null : Number(f.revenue), net_profit: f.net_profit === "" ? null : Number(f.net_profit), eps: f.eps === "" ? null : Number(f.eps) };
      const { error } = await supabase.from("financials").upsert(payload, { onConflict: "company_id,year" });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries(); toast.success("Saved"); setF({ ...f, revenue: "", net_profit: "", eps: "" }); },
    onError: (e: any) => toast.error(e.message),
  });
  return (
    <Card className="max-w-xl p-5">
      <h2 className="text-sm font-semibold">Add / update financials</h2>
      <div className="mt-3 space-y-2">
        <Select value={f.company_id} onValueChange={(v) => setF({ ...f, company_id: v })}>
          <SelectTrigger className="h-9"><SelectValue placeholder="Company" /></SelectTrigger>
          <SelectContent>{companies?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
        </Select>
        <Input placeholder="Year (FY)" type="number" value={f.year} onChange={(e) => setF({ ...f, year: e.target.value })} className="h-9" />
        <Input placeholder="Revenue (₹ Cr)" type="number" value={f.revenue} onChange={(e) => setF({ ...f, revenue: e.target.value })} className="h-9" />
        <Input placeholder="Net profit (₹ Cr)" type="number" value={f.net_profit} onChange={(e) => setF({ ...f, net_profit: e.target.value })} className="h-9" />
        <Input placeholder="EPS (₹)" type="number" value={f.eps} onChange={(e) => setF({ ...f, eps: e.target.value })} className="h-9" />
        <Button className="w-full" onClick={() => create.mutate()} disabled={!f.company_id}><Plus className="mr-1 h-4 w-4" />Save</Button>
      </div>
    </Card>
  );
}

function ConcallsAdmin() {
  const qc = useQueryClient();
  const { data: companies } = useCompanies();
  const [f, setF] = useState({ company_id: "", quarter: "", concall_date: "", kind: "transcript", url: "" });
  const create = useMutation({
    mutationFn: async () => {
      const payload: any = { ...f, concall_date: f.concall_date || null };
      const { error } = await supabase.from("concalls").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries(); setF({ ...f, quarter: "", concall_date: "", url: "" }); toast.success("Saved"); },
    onError: (e: any) => toast.error(e.message),
  });
  return (
    <Card className="max-w-xl p-5">
      <h2 className="text-sm font-semibold">Add concall link</h2>
      <div className="mt-3 space-y-2">
        <Select value={f.company_id} onValueChange={(v) => setF({ ...f, company_id: v })}>
          <SelectTrigger className="h-9"><SelectValue placeholder="Company" /></SelectTrigger>
          <SelectContent>{companies?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
        </Select>
        <Input placeholder="Quarter (e.g. Q4 FY25)" value={f.quarter} onChange={(e) => setF({ ...f, quarter: e.target.value })} className="h-9" />
        <Input type="date" value={f.concall_date} onChange={(e) => setF({ ...f, concall_date: e.target.value })} className="h-9" />
        <Select value={f.kind} onValueChange={(v) => setF({ ...f, kind: v })}>
          <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="transcript">Transcript</SelectItem><SelectItem value="audio">Audio</SelectItem></SelectContent>
        </Select>
        <Input placeholder="URL" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} className="h-9" />
        <Button className="w-full" onClick={() => create.mutate()} disabled={!f.company_id || !f.url}><Plus className="mr-1 h-4 w-4" />Add</Button>
      </div>
    </Card>
  );
}

function SettingsAdmin() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["admin-settings"], queryFn: async () => Object.fromEntries(((await supabase.from("site_settings").select("*")).data ?? []).map((r) => [r.key, r.value ?? ""])) as Record<string, string> });
  const [f, setF] = useState<Record<string, string>>({});
  const merged = { ...(data ?? {}), ...f };
  const save = useMutation({
    mutationFn: async () => {
      const rows = Object.entries(merged).map(([key, value]) => ({ key, value }));
      const { error } = await supabase.from("site_settings").upsert(rows);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries(); toast.success("Saved"); },
    onError: (e: any) => toast.error(e.message),
  });
  const fields: Array<[string, string]> = [["disclaimer","Footer disclaimer"],["twitter_url","Twitter / X URL"],["linkedin_url","LinkedIn URL"],["instagram_url","Instagram URL"],["youtube_url","YouTube URL"]];
  return (
    <Card className="max-w-2xl p-5">
      <h2 className="text-sm font-semibold">Footer & social links</h2>
      <div className="mt-3 space-y-3">
        {fields.map(([k, l]) => (
          <div key={k}>
            <Label className="text-xs">{l}</Label>
            {k === "disclaimer"
              ? <Textarea rows={4} value={merged[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
              : <Input value={merged[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="h-9" />}
          </div>
        ))}
        <Button onClick={() => save.mutate()}>Save settings</Button>
      </div>
    </Card>
  );
}

function GitHubSyncAdmin() {
  const fetchStatus = useServerFn(getGitHubSyncStatus);
  const { data, isLoading } = useQuery({ queryKey: ["github-sync-status"], queryFn: () => fetchStatus() });

  return (
    <Card className="max-w-2xl p-6">
      <div className="mb-4 flex items-center gap-2">
        <Github className="h-5 w-5" />
        <h2 className="text-sm font-semibold">GitHub sync status</h2>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Checking sync status…</p>
      ) : !data?.connected ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 px-4 py-3">
            <AlertCircle className="h-4 w-4 text-warning-foreground" />
            <span className="text-sm font-medium">GitHub connection not detected in deployment metadata.</span>
          </div>
          <p className="text-sm text-muted-foreground">
            This usually means the app is running in the Lovable preview environment rather than the published build.
            Once you publish or connect a custom domain, deployment metadata (commit SHA, repo URL, branch) will appear here automatically.
          </p>
          <div className="rounded-lg border border-border bg-secondary/40 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">How to connect</p>
            <ol className="mt-2 list-decimal space-y-1 pl-4 text-sm text-muted-foreground">
              <li>Open the Lovable editor.</li>
              <li>Click the <strong>+</strong> menu in the chat input → <strong>GitHub</strong> → <strong>Connect project</strong>.</li>
              <li>Authorise the Lovable GitHub App and select your account.</li>
              <li>Click <strong>Create Repository</strong> to sync code bidirectionally.</li>
            </ol>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 px-4 py-3">
            <CheckCircle2 className="h-4 w-4 text-success" />
            <span className="text-sm font-medium">Code is synced with GitHub</span>
          </div>

          <div className="grid gap-3">
            {data.repoUrl && (
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Repository</p>
                <a href={data.repoUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm text-primary hover:underline">
                  {data.repoUrl}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
            {data.branch && (
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Branch</p>
                <p className="mt-1 text-sm font-medium">{data.branch}</p>
              </div>
            )}
            {data.commitSha && (
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Latest commit</p>
                <p className="mt-1 font-mono text-sm">{data.commitSha.slice(0, 7)}</p>
              </div>
            )}
            {data.commitUrl && (
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Commit URL</p>
                <a href={data.commitUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm text-primary hover:underline">
                  View on GitHub <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Source</p>
              <p className="mt-1 text-sm capitalize">{data.source?.replace("-", " ") ?? "Unknown"}</p>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
