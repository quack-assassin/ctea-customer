export function formatCents(cents: number): string {
  const dollars = Math.floor(cents / 100);
  const remainder = Math.abs(cents % 100);
  return `$${dollars}.${remainder.toString().padStart(2, "0")}`;
}
