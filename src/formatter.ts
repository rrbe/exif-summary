import { FieldStatistics } from "./statistics";

export function formatStatistics(stats: FieldStatistics[]): string {
  const lines: string[] = [];

  for (const { label, counts } of stats) {
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    if (entries.length === 0) continue;

    const maxKeyLen = Math.max(...entries.map(([k]) => k.length));
    const maxValLen = Math.max(...entries.map(([, v]) => String(v).length));

    lines.push(`\n${label}：`);
    for (const [key, count] of entries) {
      lines.push(
        `  ${key.padEnd(maxKeyLen)}  ${String(count).padStart(maxValLen)}`
      );
    }
  }

  return lines.join("\n");
}
