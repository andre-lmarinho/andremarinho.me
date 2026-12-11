type Benchmark = {
  label?: string;
  before?: string;
  after?: string;
  beforeLabel?: string;
  afterLabel?: string;
  note?: string;
};

function exactNumber(value: string) {
  if (!/^[~≈]?\d[\d.,]*(?:\s*[^\d~≈≥≤<>–—\-/]*)?$/.test(value)) return null;
  const number = value.match(/\d[\d.,]*/)?.[0];
  if (!number) return null;
  const normalized = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(number)
    ? number.replaceAll(",", "")
    : number.replace(",", ".");
  return Number.parseFloat(normalized);
}

export function benchmarkBars(before: string, after: string) {
  const first = exactNumber(before);
  const second = exactNumber(after);
  if (first === null || second === null) return [0, 0] as const;
  const maximum = Math.max(first, second);
  const width = (value: number) =>
    value > 0 ? Math.max(6, Math.round((value / maximum) * 100)) : 0;
  return [width(first), width(second)] as const;
}

export function benchmarkSummary({
  label = "Benchmark",
  before,
  after,
  beforeLabel,
  afterLabel,
  note,
}: Benchmark) {
  const details = [...new Set([beforeLabel, afterLabel])].filter(
    (value) => value && !/^(before|after)$/i.test(value),
  );
  const context = [...details, note].filter(Boolean).join(" · ");
  const measurement =
    before || after ? ` ${before || "no data"} → ${after || "no data"}` : "";
  return `**${label}:**${measurement}${context ? ` (${context})` : ""}`;
}
