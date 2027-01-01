import { differenceInCalendarDays, parseISO } from "date-fns";
import type { ChangeRequest, Milestone } from "../domain/types";
import { TableScroll } from "./TableScroll";
import { formatCount, formatShortDate } from "../utils/format";

/** SVG text does not wrap: a long name would run over the lines. The full name stays in the tooltip. */
const shorten = (text: string, length: number) =>
  text.length > length ? `${text.slice(0, length - 1).trimEnd()}…` : text;

/** One lane per key date: a line from baseline to forecast (or actual), so slips are seen at a glance. */
export function KeyDateSlipChart({ milestones, dataDate }: { milestones: readonly Milestone[]; dataDate: string }) {
  if (milestones.length === 0) return null;
  const rows = [...milestones].sort((a, b) => a.baselineDate.localeCompare(b.baselineDate));
  const dates = rows.flatMap((m) => [m.baselineDate, m.actualDate ?? m.forecastDate]).concat(dataDate);
  const t0 = parseISO(dates.reduce((a, b) => (a < b ? a : b)));
  const t1 = parseISO(dates.reduce((a, b) => (a > b ? a : b)));
  const span = Math.max(differenceInCalendarDays(t1, t0), 1);
  const W = 1000, L = 300, R = 90, lane = 30, H = rows.length * lane + 34;
  const x = (d: string) => L + ((W - L - R) * differenceInCalendarDays(parseISO(d), t0)) / span;
  return (
    <figure className="slip-chart">
      <TableScroll label="Key dates from baseline to forecast">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Key dates from baseline to forecast">
        <line x1={x(dataDate)} x2={x(dataDate)} y1={0} y2={rows.length * lane} stroke="#9aa1ab" strokeDasharray="2 4" />
        <text x={x(dataDate)} y={rows.length * lane + 18} textAnchor="middle" className="slip-chart__axis">Data date {formatShortDate(dataDate)}</text>
        {rows.map((m, i) => {
          const end = m.actualDate ?? m.forecastDate;
          const days = differenceInCalendarDays(parseISO(end), parseISO(m.baselineDate));
          const late = !m.actualDate && days > 0;
          const colour = m.actualDate ? "#8b93a3" : late ? "#a8321f" : "#1f6b46";
          const y = i * lane + lane / 2;
          return (
            <g key={m.id}>
              <text x={0} y={y + 5} className="slip-chart__name">
                <title>{m.id} {m.name}</title>
                {shorten(`${m.id} ${m.name}`, 36)}
              </text>
              <line x1={x(m.baselineDate)} x2={x(end)} y1={y} y2={y} stroke={colour} strokeWidth={3} strokeLinecap="round" />
              <line x1={x(m.baselineDate)} x2={x(m.baselineDate)} y1={y - 7} y2={y + 7} stroke="#5b6478" strokeWidth={1.5} />
              <circle cx={x(end)} cy={y} r={5} fill={m.actualDate ? "#fff" : colour} stroke={colour} strokeWidth={2} />
              <text x={W - R + 14} y={y + 5} className={"slip-chart__delta" + (late ? " is-out" : "")}>
                {m.actualDate ? "done " : ""}{days > 0 ? "+" : ""}{days} d
              </text>
            </g>
          );
        })}
      </svg>
      </TableScroll>
      <figcaption className="small muted">Tick: baseline. Dot: forecast (filled) or actual (open). Red lines are key dates forecast late.</figcaption>
    </figure>
  );
}

const changeSteps = [
  { key: "recorded", label: "Recorded", statuses: ["draft"] },
  { key: "assessed", label: "Impact assessed, awaiting decision", statuses: ["submitted"] },
  { key: "decided", label: "Decided", statuses: ["approved", "rejected", "withdrawn"] },
  { key: "baseline", label: "Baseline updated", statuses: ["implemented"] },
] as const;

/** GovS 002 7.7: record, assess impact, decide, then update the baseline before closing. */
export function ChangePipeline({ changes }: { changes: readonly ChangeRequest[] }) {
  return (
    <ol className="pipeline" aria-label="Change requests by change control step">
      {changeSteps.map((step) => {
        const here = changes.filter((c) => (step.statuses as readonly string[]).includes(c.status));
        return (
          <li key={step.key} className="pipeline__step">
            <h3 className="pipeline__label">{step.label} <span>{here.length}</span></h3>
            <ul>
              {here.map((c) => (
                <li key={c.id}>
                  <b>{c.id}</b> {c.title}
                  <small className="muted block">
                    {c.costImpact >= 0 ? "+" : "−"}£{Math.abs(c.costImpact).toLocaleString("en-GB")}
                    {c.scheduleImpactDays ? `, ${formatCount(c.scheduleImpactDays, "day", true)}` : ""}
                    {c.status === "rejected" || c.status === "withdrawn" ? `, ${c.status}` : ""}
                  </small>
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}
