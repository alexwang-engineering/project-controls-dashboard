import { Fragment, useState } from "react";
import { Link } from "react-router";
import { useProjectStore } from "../../app/store";
import { usePositionStore } from "../../app/positionStore";
import { useProjectPerformance } from "../../app/useProjectPerformance";
import { isPublicDemoBuild } from "../../app/publicDemo";
import { ProjectSetupRequired } from "../../components/ProjectSetupRequired";
import { ProgressCurve } from "../../components/ProgressCurve";
import {
  deliveryConfidenceLabel,
  deliveryConfidenceMeaning,
  deliveryConfidenceRatings,
  type DeliveryConfidence,
} from "../../domain/positionAssessment";
import { describeEffects } from "../../domain/earlyWarnings";
import {
  cumulativePerformanceForScope,
  resolveWorkPackageScope,
} from "../../domain/viewModels/projectPerformance";
import { buildWeeklyPosition, type Decision } from "../../domain/viewModels/weeklyPosition";
import { positionSummary } from "../../domain/viewModels/positionSummary";
import { formatCompactCurrency, formatCount, formatDate, formatShortDate } from "../../utils/format";
import { PublicDemoPanel } from "../demo/PublicDemoPanel";
import { AssessmentForm } from "./AssessmentForm";
import { TableScroll } from "../../components/TableScroll";

const idx = (v: number | null | undefined) => (v === null || v === undefined ? "–" : v.toFixed(2));

const decisionPage: Record<Decision["source"], string> = {
  tolerance: "/schedule-cost",
  change: "/changes",
  "key-date": "/milestones",
  "early-warning": "/risks",
};

export function OverviewPage() {
  const { selectedWorkPackage, milestones, changes } = useProjectStore();
  const { assessment, assessmentHistory, warnings } = usePositionStore();
  const { snapshot, status, error } = useProjectPerformance();
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState("");

  if (snapshot === undefined) {
    return (
      <div className="page">
        <header className="page__head">
          <h1>Weekly position</h1>
          <p className="page__lede">
            The position for the sponsor: how confident we are of delivery, the evidence behind it, and what needs deciding.
          </p>
        </header>
        {isPublicDemoBuild && status !== "loading" ? <PublicDemoPanel /> : null}
        {error ? (
          <div className="notice notice--error" role="alert">
            <strong>Local project data could not be read.</strong> {error}
          </div>
        ) : null}
        {status === "loading" ? (
          <div className="route-loading" role="status">Checking local project data…</div>
        ) : (
          <ProjectSetupRequired />
        )}
      </div>
    );
  }

  const scope = resolveWorkPackageScope(snapshot, selectedWorkPackage);
  const scoped = snapshot.workPackages.find((wp) => wp.id === scope);
  const tolerances = assessment?.tolerances;
  const position = buildWeeklyPosition(snapshot, scope, { milestones, changes }, warnings, tolerances);
  const { current: k, previous: p } = position;
  const trend = cumulativePerformanceForScope(snapshot, scope);
  const rating: DeliveryConfidence | undefined = assessment?.rating;
  // Six rows fit. Finished dates give way to the ones still to come, and the rest is counted.
  const shownDates = [...position.keyDates]
    .sort((a, b) => Number(Boolean(a.actual)) - Number(Boolean(b.actual)))
    .slice(0, 6)
    .sort((a, b) => a.baseline.localeCompare(b.baseline));
  const hiddenDates = position.keyDates.length - shownDates.length;
  const hiddenWarnings = position.openWarnings.length - 4;
  const copySummary = async () => {
    const title = scoped ? `${snapshot.project.name}, ${scoped.id} ${scoped.name}` : snapshot.project.name;
    try {
      await navigator.clipboard.writeText(
        positionSummary(title, rating && deliveryConfidenceLabel[rating], position),
      );
      setCopied("Copied");
    } catch {
      setCopied("This browser did not allow copying");
    }
  };
  const lateDates = position.keyDates.filter((d) => !d.actual && d.weeks > 0);
  const tolText = (lo: number, hi: number) => `${lo.toFixed(2)} to ${hi.toFixed(2)}`;

  return (
    <div className="position">
      <section className="position__report" aria-labelledby="position-title">
        <div className="position__top">
          <h1 id="position-title">Weekly position</h1>
          <span>
            {scoped ? `${scoped.id} ${scoped.name}` : snapshot.project.name}, to {formatDate(position.periodEnd)}
          </span>
          <button type="button" className="link-button no-print" onClick={copySummary}>Copy as text</button>
          <span aria-live="polite">{copied}</span>
        </div>

        <div className="dca" aria-label="Delivery confidence">
          <h2 className="label">Delivery confidence</h2>
          <ol className="dca__scale">
            {deliveryConfidenceRatings.map((r) => (
              <li key={r} className={`dca__step dca__step--${r}` + (r === rating ? " is-on" : "")} aria-current={r === rating ? "true" : undefined}>
                {/* "Amber/Green" may break after the slash, so labels do not run together on a phone. */}
                <span>{deliveryConfidenceLabel[r].split("/").map((part, i) => (
                  <Fragment key={part}>{i > 0 ? <>/<wbr /></> : null}{part}</Fragment>
                ))}</span>
              </li>
            ))}
          </ol>
          {assessment && rating && !editing ? (
            <>
              <p className={`dca__word dca__word--${rating}`}>{deliveryConfidenceLabel[rating]}</p>
              <p className="dca__reason">{assessment.reason}</p>
              <p className="dca__meta">
                Assessed by {assessment.assessedBy} on {formatDate(assessment.assessedOn)}. {deliveryConfidenceMeaning[rating]}{" "}
                <button type="button" className="link-button" onClick={() => setEditing(true)}>
                  Record a new assessment
                </button>
              </p>
              {assessmentHistory.length > 1 ? (
                <details className="dca__history">
                  <summary>Earlier assessments ({assessmentHistory.length - 1})</summary>
                  <ol>
                    {assessmentHistory.slice(1).map((past) => (
                      <li key={past.revision}>
                        <b>{deliveryConfidenceLabel[past.rating]}</b>, {formatDate(past.assessedOn)}, {past.assessedBy}. {past.reason}
                      </li>
                    ))}
                  </ol>
                </details>
              ) : null}
            </>
          ) : editing ? (
            <AssessmentForm onDone={() => setEditing(false)} previous={assessment} />
          ) : (
            <div className="empty-inline">
              <p>
                <strong>Not assessed yet.</strong> Delivery confidence is a judgement made on the evidence, so a person
                records it with a reason. The evidence is on this page.
              </p>
              <button type="button" className="button button--primary" onClick={() => setEditing(true)}>
                Record the assessment
              </button>
            </div>
          )}
        </div>

        <section className="decisions" aria-labelledby="decisions-title">
          <h2 id="decisions-title" className="section-title">
            Needs a decision{position.decisions.length ? ` (${position.decisions.length})` : ""}
          </h2>
          {position.decisions.length === 0 ? (
            <p className="muted">Nothing is waiting for a decision in this scope.</p>
          ) : (
            <ul>
              {position.decisions.map((d) => (
                <li key={d.key}>
                  <Link className="decisions__text" to={decisionPage[d.source]}>{d.text}</Link>
                  <span className="decisions__who">{d.who}</span>
                  {d.due && d.due < snapshot.project.reportingDate ? (
                    <span className="decisions__due is-out">overdue since {formatDate(d.due)}</span>
                  ) : (
                    <span className="decisions__due">{d.due ? `by ${formatDate(d.due)}` : ""}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
          <p className="muted small">
            Gathered from changes awaiting a decision, late key dates with a decision recorded, early warnings with
            actions due this week, and any index outside tolerance.
          </p>
        </section>
      </section>

      <aside className="position__evidence" aria-label="Evidence">
        <h2 className="evidence__title">Evidence</h2>
        <section aria-labelledby="perf-title">
          <h3 id="perf-title" className="label">Performance against tolerance</h3>
          <TableScroll label="Headline performance indicators">
          <table className="table table--dark" aria-label="Headline performance indicators">
            <thead>
              <tr><th>Measure</th><th>Now</th><th>Last period</th><th>Tolerance</th></tr>
            </thead>
            <tbody>
              <tr>
                <td>Schedule performance (SPI)</td>
                <td className={position.spiState === "below" || position.spiState === "above" ? "is-out" : ""}>{idx(k.spi)}</td>
                <td className="muted">{idx(p?.spi)}</td>
                <td>{tolerances ? tolText(tolerances.spiLower, tolerances.spiUpper) : "not set"}</td>
              </tr>
              <tr>
                <td>Cost performance (CPI)</td>
                <td className={position.cpiState === "below" || position.cpiState === "above" ? "is-out" : ""}>{idx(k.cpi)}</td>
                <td className="muted">{idx(p?.cpi)}</td>
                <td>{tolerances ? tolText(tolerances.cpiLower, tolerances.cpiUpper) : "not set"}</td>
              </tr>
              <tr>
                <td>Forecast cost at completion (EAC)</td>
                <td className={k.vac < 0 ? "is-out" : ""}>{formatCompactCurrency(k.managementEac)}</td>
                <td className="muted">{p ? formatCompactCurrency(p.managementEac) : "–"}</td>
                <td>budget {formatCompactCurrency(k.bac)}</td>
              </tr>
              <tr>
                <td>Efficiency needed to finish on budget (TCPI)</td>
                <td>{idx(k.tcpiBac)}</td>
                <td className="muted">{idx(p?.tcpiBac)}</td>
                <td>–</td>
              </tr>
            </tbody>
          </table>
          </TableScroll>
          <p className="small evidence__note">
            SPI = earned ÷ planned, CPI = earned ÷ spent, EAC = budget ÷ CPI, TCPI = work left ÷ money left.
          </p>
        </section>

        <section aria-labelledby="curve-title">
          <h3 id="curve-title" className="label">Cost and progress to date</h3>
          <ProgressCurve trend={trend} dataDate={snapshot.project.reportingDate} bac={k.bac} eac={k.managementEac} width={600} height={210} dark />
        </section>

        <section aria-labelledby="dates-title">
          <h3 id="dates-title" className="label">Key dates</h3>
          {position.keyDates.length === 0 ? (
            <p className="small evidence__note">
              No key dates recorded yet. <Link to="/milestones">Add them on Key dates</Link>.
            </p>
          ) : (
            <TableScroll label="Key dates">
            <table className="table table--dark">
              <thead><tr><th>Key date</th><th>Baseline</th><th>Forecast</th><th>Change</th></tr></thead>
              <tbody>
                {shownDates.map((d) => (
                  <tr key={d.id}>
                    <td>{d.id} {d.name}</td>
                    <td>{formatShortDate(d.baseline)}</td>
                    <td>{d.actual ? `done ${formatShortDate(d.actual)}` : formatShortDate(d.forecast)}</td>
                    <td className={!d.actual && d.weeks > 0 ? "is-out" : ""}>{d.weeks > 0 ? "+" : ""}{d.weeks} wk</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </TableScroll>
          )}
          {hiddenDates > 0 ? (
            <p className="small evidence__note"><Link to="/milestones">{hiddenDates} more on Key dates</Link></p>
          ) : null}
          <p className="small evidence__note">
            Completion: baseline {formatDate(position.completion.baseline)}, forecast {formatDate(position.completion.forecast)}
            {position.completion.weeks ? ` (${formatCount(position.completion.weeks, "week", true)})` : ""}.
            {lateDates.length ? ` ${lateDates.length} key date${lateDates.length > 1 ? "s are" : " is"} forecast late.` : ""}
          </p>
        </section>

        <section aria-labelledby="ew-title">
          <h3 id="ew-title" className="label">Early warnings, NEC4 clause 15</h3>
          {position.openWarnings.length === 0 ? (
            <p className="small evidence__note">
              No open early warnings. <Link to="/risks">Record one on Risks and early warnings</Link>.
            </p>
          ) : (
            <ul className="ew-list">
              {position.openWarnings.slice(0, 4).map((w) => (
                <li key={w.id}>
                  <span className="ew-list__id">{w.id}</span>
                  <span>
                    {w.matter}
                    <small>Could {describeEffects(w.effects)}. {w.owner}: {w.action}, {w.actionDue < snapshot.project.reportingDate ? "overdue since" : "by"} {formatDate(w.actionDue)}.</small>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {hiddenWarnings > 0 ? (
            <p className="small evidence__note"><Link to="/risks">{hiddenWarnings} more open on Risks and early warnings</Link></p>
          ) : null}
        </section>
      </aside>
    </div>
  );
}
