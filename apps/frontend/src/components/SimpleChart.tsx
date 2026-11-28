import { Card } from "@/components/ui";
import type { ChartSlice } from "@/lib/chartData";

const COLORS = ["#3b82f6", "#06b6d4", "#a78bfa", "#10b981", "#f59e0b", "#f43f5e", "#94a3b8"];

type SimpleChartProps = {
  title: string;
  slices: ChartSlice[];
  unit?: string;
};

export function SimpleChart({ title, slices, unit = "$" }: SimpleChartProps) {
  if (slices.length === 0) return null;
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  if (total <= 0) return null;

  let angle = -90;
  const paths = slices.map((slice, i) => {
    const portion = slice.value / total;
    const start = angle;
    const sweep = portion * 360;
    angle += sweep;
    return {
      ...slice,
      portion,
      color: COLORS[i % COLORS.length],
      d: describeArc(80, 80, 64, start, start + sweep),
    };
  });

  return (
    <Card className="chart-card">
      <h4 className="insight-section-heading">{title}</h4>
      <div className="chart-layout">
        <svg viewBox="0 0 160 160" className="chart-pie" aria-label={title}>
          {paths.map((p) => (
            <path key={p.label} d={p.d} fill={p.color} stroke="#070b14" strokeWidth="1.5" />
          ))}
          <circle cx="80" cy="80" r="36" fill="#0d1424" />
          <text x="80" y="76" textAnchor="middle" className="chart-center-label">
            Total
          </text>
          <text x="80" y="94" textAnchor="middle" className="chart-center-value">
            {formatCompact(total, unit)}
          </text>
        </svg>
        <ul className="chart-legend">
          {paths.map((p) => (
            <li key={p.label}>
              <span className="chart-swatch" style={{ background: p.color }} />
              <span className="chart-legend-label">{p.label}</span>
              <strong>{formatCompact(p.value, unit)}</strong>
              <span className="chart-pct">{Math.round(p.portion * 100)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

function formatCompact(value: number, unit: string): string {
  if (value >= 1000) return `${unit}${value.toLocaleString()}`;
  return `${unit}${value}`;
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  if (endAngle - startAngle >= 359.9) {
    return [
      `M ${cx} ${cy - r}`,
      `A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r}`,
      `A ${r} ${r} 0 1 1 ${cx} ${cy - r}`,
      "Z",
    ].join(" ");
  }
  const start = polar(cx, cy, r, endAngle);
  const end = polar(cx, cy, r, startAngle);
  const large = endAngle - startAngle > 180 ? 1 : 0;
  return [`M ${cx} ${cy}`, `L ${start.x} ${start.y}`, `A ${r} ${r} 0 ${large} 0 ${end.x} ${end.y}`, "Z"].join(" ");
}

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}
