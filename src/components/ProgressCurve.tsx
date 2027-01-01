import type { TrendPoint } from "../domain/types";
import { formatCompactCurrency } from "../utils/format";

interface Props {
  trend: readonly TrendPoint[];
  dataDate: string;
  bac: number;
  eac?: number | null;
  width?: number;
  height?: number;
  dark?: boolean;
}

/**
 * The earned value S-curve: planned value, earned value and actual cost to date,
 * labelled at the line ends instead of in a legend.
 */
export function ProgressCurve({ trend, dataDate, bac, eac, width = 860, height = 360, dark = false }: Props) {
  const L = 64, R = 170, T = 16, B = 34;
  const n = trend.length;
  if (n === 0) return null;
  const top = Math.max(bac, eac ?? 0, ...trend.map((p) => Math.max(p.pv, p.ac))) * 1.08;
  const x = (i: number) => L + ((width - L - R) * i) / Math.max(n - 1, 1);
  const y = (v: number) => T + (height - T - B) * (1 - v / top);
  const nowIndex = trend.reduce((last, p, i) => (p.period <= dataDate ? i : last), 0);
  const toDate = trend.slice(0, nowIndex + 1);
  const line = (key: "pv" | "ev" | "ac", rows: readonly TrendPoint[]) =>
    rows.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join("");
  const now = toDate.at(-1)!;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => (top / 1.08) * f);
  const label = dark ? "#9aa6bd" : "#69738a";
  const grid = dark ? "#2a3754" : "#eceef2";
  const ev = dark ? "#f0b43c" : "#8a5a0c";
  const ac = dark ? "#8fb3ff" : "#22365f";
  const pv = dark ? "#7d8aa3" : "#a7aebb";
  const step = Math.max(1, Math.ceil(n / 9));

  return (
    <svg
      className="progress-curve"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Planned ${formatCompactCurrency(now.pv)}, earned ${formatCompactCurrency(now.ev)}, spent ${formatCompactCurrency(now.ac)} to ${now.label}.`}
    >
      {ticks.map((v) => (
        <g key={v}>
          <line x1={L} x2={width - R} y1={y(v)} y2={y(v)} stroke={grid} />
          <text x={L - 8} y={y(v) + 4} textAnchor="end" fill={label}>
            {formatCompactCurrency(v)}
          </text>
        </g>
      ))}
      {trend.map((p, i) =>
        i % step === 0 || i === n - 1 ? (
          <text key={p.period} x={x(i)} y={height - 12} textAnchor="middle" fill={label}>
            {p.label}
          </text>
        ) : null,
      )}
      <line x1={x(nowIndex)} x2={x(nowIndex)} y1={T} y2={height - B} stroke={label} strokeDasharray="2 4" />
      <text x={x(nowIndex) + (nowIndex === 0 ? 6 : -6)} y={T + 12} fill={label} textAnchor={nowIndex === 0 ? "start" : "end"}>
        Data date
      </text>
      <line x1={L} x2={width - R} y1={y(bac)} y2={y(bac)} stroke={pv} strokeDasharray="1 4" />
      <path d={line("pv", trend)} fill="none" stroke={pv} strokeWidth={2} strokeDasharray="6 4" />
      <path d={line("ac", toDate)} fill="none" stroke={ac} strokeWidth={2.25} />
      <path d={line("ev", toDate)} fill="none" stroke={ev} strokeWidth={2.75} />
      <circle cx={x(nowIndex)} cy={y(now.ac)} r={4} fill={ac} />
      <circle cx={x(nowIndex)} cy={y(now.ev)} r={4} fill={ev} />
      {endLabels(
        [
          { key: "ac", text: `Spent ${formatCompactCurrency(now.ac)}`, x: x(nowIndex) + 10, y: y(now.ac), fill: ac },
          { key: "ev", text: `Earned ${formatCompactCurrency(now.ev)}`, x: x(nowIndex) + 10, y: y(now.ev), fill: ev },
          { key: "pv", text: `Planned, budget ${formatCompactCurrency(bac)}`, x: width - R + 10, y: y(trend.at(-1)!.pv), fill: label },
          ...(eac ? [{ key: "eac", text: `Forecast ${formatCompactCurrency(eac)}`, x: width - R + 10, y: y(eac), fill: ac }] : []),
        ],
        T + 8,
        height - B,
      )}
      {eac ? <circle cx={width - R} cy={y(eac)} r={4} fill="none" stroke={ac} strokeWidth={2} /> : null}
    </svg>
  );
}

interface EndLabel { key: string; text: string; x: number; y: number; fill: string }

/** Places line-end labels so they never overlap: labels sharing a column are spaced at least 17px apart. */
function endLabels(labels: EndLabel[], minY: number, maxY: number) {
  const columns = new Map<number, EndLabel[]>();
  for (const l of labels) {
    const col = Math.round(l.x / 40);
    columns.set(col, [...(columns.get(col) ?? []), { ...l }]);
  }
  const placed: EndLabel[] = [];
  for (const group of columns.values()) {
    group.sort((a, b) => a.y - b.y);
    for (let i = 0; i < group.length; i++) {
      const prev = group[i - 1];
      group[i]!.y = Math.max(group[i]!.y, prev ? prev.y + 17 : minY);
    }
    const overflow = (group.at(-1)?.y ?? 0) - maxY;
    if (overflow > 0) group.forEach((l) => (l.y -= overflow));
    placed.push(...group);
  }
  return placed.map((l) => (
    <text key={l.key} x={l.x} y={l.y + 4} fill={l.fill} className="progress-curve__end">
      {l.text}
    </text>
  ));
}
