export type ChartSlice = { label: string; value: number };

const CATEGORY_PATTERNS: Array<{ label: string; re: RegExp }> = [
  { label: "iPhone", re: /iPhone\s+\$?\s*([\d,]+)/i },
  { label: "Mac", re: /\bMac\s+\$?\s*([\d,]+)/i },
  { label: "iPad", re: /iPad\s+\$?\s*([\d,]+)/i },
  {
    label: "Wearables",
    re: /Wearables(?:, Home and Accessories)?\s+\$?\s*([\d,]+)/i,
  },
  { label: "Services", re: /\bServices\s+\$?\s*([\d,]+)/i },
  { label: "Products", re: /\bProducts\s+\$?\s*([\d,]+)/i },
  { label: "Electronics", re: /Electronics\s+\$?\s*([\d,.]+)\s*M?/i },
  { label: "Apparel", re: /Apparel\s+\$?\s*([\d,.]+)\s*M?/i },
  { label: "Home Essentials", re: /Home Essentials\s+\$?\s*([\d,.]+)\s*M?/i },
  {
    label: "Health & Personal Care",
    re: /Health\s*&\s*Personal Care\s+\$?\s*([\d,.]+)\s*M?/i,
  },
  { label: "Northeast", re: /Northeast\s+\$?\s*([\d,.]+)\s*M?/i },
  { label: "Midwest", re: /Midwest\s+\$?\s*([\d,.]+)\s*M?/i },
  { label: "West", re: /West\s+\$?\s*([\d,.]+)\s*M?/i },
  { label: "Southeast", re: /Southeast\s+\$?\s*([\d,.]+)\s*M?/i },
  { label: "Americas", re: /Americas\s+\$?\s*([\d,]+)/i },
  { label: "Europe", re: /Europe\s+\$?\s*([\d,]+)/i },
  { label: "Greater China", re: /Greater China\s+\$?\s*([\d,]+)/i },
  { label: "Japan", re: /Japan\s+\$?\s*([\d,]+)/i },
  { label: "Rest of Asia Pacific", re: /Rest of Asia Pacific\s+\$?\s*([\d,]+)/i },
];

function parseNumber(raw: string): number {
  const normalized = raw.replace(/,/g, "");
  const n = Number(normalized);
  return Number.isFinite(n) ? n : NaN;
}

/** Extract labeled numeric slices from retrieved text for charting. */
export function extractChartSlices(texts: string[]): ChartSlice[] {
  const blob = texts.join("\n");
  const found: ChartSlice[] = [];
  const seen = new Set<string>();

  for (const { label, re } of CATEGORY_PATTERNS) {
    const match = blob.match(re);
    if (!match) continue;
    const value = parseNumber(match[1]);
    if (!Number.isFinite(value) || value <= 0 || seen.has(label)) continue;
    seen.add(label);
    found.push({ label, value });
  }

  return found;
}

export function wantsChart(question: string): boolean {
  return /\b(pie|bar|chart|graph|breakdown|visuali[sz]e)\b/i.test(question);
}

export function pickChartFamily(slices: ChartSlice[], question: string): ChartSlice[] {
  const q = question.toLowerCase();
  if (/region|geographic|northeast|southeast|americas|europe|china/i.test(q)) {
    const regional = slices.filter((s) =>
      ["Northeast", "Midwest", "West", "Southeast", "Americas", "Europe", "Greater China", "Japan", "Rest of Asia Pacific"].includes(
        s.label,
      ),
    );
    if (regional.length >= 2) return regional;
  }
  if (/product|category|iphone|item category/i.test(q)) {
    const products = slices.filter((s) =>
      ["iPhone", "Mac", "iPad", "Wearables", "Services", "Electronics", "Apparel", "Home Essentials", "Health & Personal Care"].includes(
        s.label,
      ),
    );
    if (products.length >= 2) return products;
  }
  // Prefer product mix when both Products+Services and categories exist
  const appleCats = slices.filter((s) =>
    ["iPhone", "Mac", "iPad", "Wearables", "Services"].includes(s.label),
  );
  if (appleCats.length >= 3) return appleCats;
  return slices.slice(0, 6);
}
