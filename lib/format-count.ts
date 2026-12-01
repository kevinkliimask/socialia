const standardCountFormatter = new Intl.NumberFormat("en");
const compactCountFormatter = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function formatCount(value: number): string {
  return (
    value >= 10_000 ? compactCountFormatter : standardCountFormatter
  ).format(value);
}
