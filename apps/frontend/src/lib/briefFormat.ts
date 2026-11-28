export type InsightSection = {
  id: string;
  title: string;
  tone: "findings" | "risks" | "actions" | "other";
  bullets: string[];
};

export type ExtractedMetric = {
  label: string;
  value: string;
};

const SECTION_ALIASES: Record<string, InsightSection["tone"]> = {
  "grounded findings": "findings",
  findings: "findings",
  "key findings": "findings",
  "key performance findings": "findings",
  risks: "risks",
  risk: "risks",
  opportunities: "actions",
  "opportunities & actions": "actions",
  "priorities & opportunities": "actions",
  priorities: "actions",
  actions: "actions",
  recommendations: "actions",
};

function cleanLine(line: string): string {
  return line
    .replace(/^\*\*|\*\*$/g, "")
    .replace(/^#+\s*/, "")
    .replace(/^[-*•]\s+/, "")
    .replace(/\*\*/g, "")
    .trim();
}

function isHeading(line: string): boolean {
  const stripped = line.trim();
  if (/^#{1,3}\s+\S/.test(stripped)) return true;
  if (/^\*\*[^*].+[^*]\*\*:?\s*$/.test(stripped)) return true;
  const plain = cleanLine(stripped).toLowerCase().replace(/:$/, "");
  return plain in SECTION_ALIASES;
}

function headingTone(line: string): { title: string; tone: InsightSection["tone"] } {
  const title = cleanLine(line).replace(/:$/, "");
  const tone = SECTION_ALIASES[title.toLowerCase()] || "other";
  return { title, tone };
}

/** Split markdown-ish brief text into titled bullet sections. */
export function parseInsightSections(text: string): InsightSection[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const sections: InsightSection[] = [];
  let current: InsightSection | null = null;

  const push = (section: InsightSection | null) => {
    if (!section) return;
    if (section.bullets.length === 0 && sections.length === 0) return;
    if (section.bullets.length === 0) return;
    sections.push(section);
  };

  for (const raw of lines) {
    if (isHeading(raw)) {
      push(current);
      const { title, tone } = headingTone(raw);
      current = { id: `${tone}-${sections.length}`, title, tone, bullets: [] };
      continue;
    }

    const bullet = cleanLine(raw);
    if (!bullet || /^(executive business intelligence brief|northstar)/i.test(bullet)) {
      continue;
    }

    if (!current) {
      current = {
        id: "overview-0",
        title: "Overview",
        tone: "findings",
        bullets: [],
      };
    }
    current.bullets.push(bullet);
  }
  push(current);

  if (sections.length === 0 && text.trim()) {
    const sentences = text
      .split(/(?<=[.!?])\s+/)
      .map((s) => cleanLine(s))
      .filter((s) => s.length > 20)
      .slice(0, 6);
    return [
      {
        id: "overview-0",
        title: "Key points",
        tone: "findings",
        bullets: sentences,
      },
    ];
  }

  return sections;
}

/** Pull currency / percent figures for metric tiles. */
export function extractMetrics(text: string, limit = 4): ExtractedMetric[] {
  const metrics: ExtractedMetric[] = [];
  const seen = new Set<string>();

  const patterns: Array<{ re: RegExp; label: (m: RegExpMatchArray) => string }> = [
    {
      re: /revenue[^\d$]{0,24}(\$?\d+(?:\.\d+)?\s*M)/gi,
      label: () => "Revenue",
    },
    {
      re: /(southeast)[^\d%\-]{0,40}((-?\d+(?:\.\d+)?%)|(\$?\d+(?:\.\d+)?\s*M))/gi,
      label: () => "Southeast",
    },
    {
      re: /(home essentials)[^\d%\-]{0,24}((-?\d+(?:\.\d+)?%))/gi,
      label: () => "Home Essentials",
    },
    {
      re: /(net income)[^\d$]{0,24}(\$?\d+(?:\.\d+)?\s*M)/gi,
      label: () => "Net income",
    },
    {
      re: /((-?\d+(?:\.\d+)?%)\s*(?:YoY|yoy|year[- ]over[- ]year)?)/gi,
      label: (m) => (m[1].startsWith("-") ? "YoY change" : "YoY growth"),
    },
    {
      re: /(\$?\d+(?:\.\d+)?\s*M)/g,
      label: () => "Amount",
    },
  ];

  for (const { re, label } of patterns) {
    let match: RegExpExecArray | null;
    while ((match = re.exec(text)) !== null && metrics.length < limit) {
      const value = (match[2] || match[1] || match[0]).trim();
      const key = `${label(match)}:${value}`;
      if (seen.has(key) || value.length < 2) continue;
      seen.add(key);
      metrics.push({ label: label(match), value });
    }
  }

  return metrics.slice(0, limit);
}
