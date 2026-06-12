export const inr = (n: number | null | undefined, decimals = 2) =>
  n == null ? "—" : new Intl.NumberFormat("en-IN", { maximumFractionDigits: decimals, minimumFractionDigits: decimals }).format(n);

export const inrCr = (n: number | null | undefined) => {
  if (n == null) return "—";
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)} L Cr`;
  return `₹${inr(n, 0)} Cr`;
};

export const pct = (n: number | null | undefined, d = 2) =>
  n == null ? "—" : `${n > 0 ? "+" : ""}${n.toFixed(d)}%`;

export type RatingBucket = "BUY" | "HOLD" | "SELL";
export function bucketRating(r: string): RatingBucket {
  const u = r.toUpperCase();
  if (["BUY", "ADD", "ACCUMULATE", "OUTPERFORM", "OVERWEIGHT"].includes(u)) return "BUY";
  if (["SELL", "REDUCE", "UNDERPERFORM", "UNDERWEIGHT"].includes(u)) return "SELL";
  return "HOLD";
}
export const ratingColor = (r: string) => {
  const u = r.toUpperCase();
  if (u === "BUY" || u === "OUTPERFORM" || u === "OVERWEIGHT") return "bg-success/15 text-success border-success/30";
  if (u === "ADD" || u === "ACCUMULATE") return "bg-success/10 text-success border-success/20";
  if (u === "HOLD" || u === "NEUTRAL" || u === "EQUAL-WEIGHT") return "bg-warning/15 text-warning border-warning/30";
  if (u === "REDUCE" || u === "UNDERWEIGHT") return "bg-danger/10 text-danger border-danger/20";
  return "bg-danger/15 text-danger border-danger/30";
};
