import { ratingColor } from "@/lib/format";
import { cn } from "@/lib/utils";

export function RatingBadge({ rating, className }: { rating: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold tracking-wide", ratingColor(rating), className)}>
      {rating.toUpperCase()}
    </span>
  );
}
