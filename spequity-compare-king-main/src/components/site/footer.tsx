import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Twitter, Linkedin, Instagram, Youtube } from "lucide-react";

export function Footer() {
  const { data: settings } = useQuery({
    queryKey: ["site_settings"],
    queryFn: async () => {
      const { data } = await supabase.from("site_settings").select("*");
      return Object.fromEntries((data ?? []).map((r) => [r.key, r.value])) as Record<string, string>;
    },
  });
  return (
    <footer className="mt-16 border-t border-border bg-secondary/40">
      <div className="mx-auto max-w-7xl px-4 py-8 text-sm">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 font-semibold">Disclaimer</div>
            <p className="text-xs leading-relaxed text-muted-foreground">{settings?.disclaimer}</p>
          </div>
          <div className="flex items-start gap-3">
            {settings?.twitter_url && <a href={settings.twitter_url} target="_blank" rel="noreferrer" className="rounded-md border border-border bg-card p-2 text-muted-foreground hover:text-foreground"><Twitter className="h-4 w-4" /></a>}
            {settings?.linkedin_url && <a href={settings.linkedin_url} target="_blank" rel="noreferrer" className="rounded-md border border-border bg-card p-2 text-muted-foreground hover:text-foreground"><Linkedin className="h-4 w-4" /></a>}
            {settings?.instagram_url && <a href={settings.instagram_url} target="_blank" rel="noreferrer" className="rounded-md border border-border bg-card p-2 text-muted-foreground hover:text-foreground"><Instagram className="h-4 w-4" /></a>}
            {settings?.youtube_url && <a href={settings.youtube_url} target="_blank" rel="noreferrer" className="rounded-md border border-border bg-card p-2 text-muted-foreground hover:text-foreground"><Youtube className="h-4 w-4" /></a>}
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-1 border-t border-border pt-4 text-xs text-muted-foreground sm:flex-row sm:justify-between">
          <div>© {new Date().getFullYear()} Spequity. Every broker's view on a stock, compared in one place.</div>
          <div>spequity.in</div>
        </div>
      </div>
    </footer>
  );
}
