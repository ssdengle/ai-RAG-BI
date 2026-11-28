import { Badge, Card } from "@/components/ui";
import { extractMetrics, parseInsightSections } from "@/lib/briefFormat";
import type { Citation } from "@/lib/types";

type InsightBoardProps = {
  title: string;
  body: string;
  keyPoints?: string[];
  citations?: Citation[];
  confidence?: number;
  humanReview?: boolean;
  provider?: string | null;
  model?: string | null;
};

export function InsightBoard({
  title,
  body,
  keyPoints = [],
  citations = [],
  confidence,
  humanReview,
  provider,
  model,
}: InsightBoardProps) {
  const sections = parseInsightSections(body);
  const metrics = extractMetrics(body);
  const points =
    keyPoints.length > 0
      ? keyPoints.map(stripMd).filter(Boolean).slice(0, 6)
      : sections.flatMap((s) => s.bullets).slice(0, 6);

  return (
    <div className="insight-board stack">
      <Card>
        <div className="row" style={{ justifyContent: "space-between", marginBottom: "0.75rem" }}>
          <h3 className="insight-title">{title}</h3>
          <div className="row">
            {typeof confidence === "number" ? (
              <Badge tone={confidence >= 0.75 ? "success" : "warning"}>
                {Math.round(confidence * 100)}% confidence
              </Badge>
            ) : null}
            {humanReview ? <Badge tone="warning">human review</Badge> : null}
            {provider ? <Badge tone="info">{provider}{model ? ` · ${model}` : ""}</Badge> : null}
          </div>
        </div>

        {metrics.length > 0 ? (
          <div className="metric-grid insight-metrics">
            {metrics.map((m) => (
              <div key={`${m.label}-${m.value}`} className="insight-metric">
                <span className="insight-metric-label">{m.label}</span>
                <strong className="insight-metric-value">{m.value}</strong>
              </div>
            ))}
          </div>
        ) : null}
      </Card>

      {points.length > 0 ? (
        <Card>
          <h4 className="insight-section-heading">Snapshot</h4>
          <ul className="insight-list">
            {points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </Card>
      ) : null}

      <div className="insight-sections">
        {sections.map((section) => (
          <Card key={section.id} className={`insight-section tone-${section.tone}`}>
            <h4 className="insight-section-heading">{section.title}</h4>
            <ul className="insight-list">
              {section.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      {citations.length > 0 ? (
        <Card>
          <h4 className="insight-section-heading">Sources</h4>
          <div className="insight-citations">
            {citations.slice(0, 6).map((c) => (
              <div key={c.chunk_id} className="insight-citation">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <strong>{c.title || c.document_id.slice(0, 8)}</strong>
                  <Badge tone="info">{c.score.toFixed(2)}</Badge>
                </div>
                <p>{c.snippet}</p>
              </div>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}

function stripMd(value: string): string {
  return value.replace(/\*\*/g, "").replace(/^[-*•]\s+/, "").trim();
}
