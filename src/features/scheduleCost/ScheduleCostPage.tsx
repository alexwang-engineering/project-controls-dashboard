import { ProgressCurve } from "../../components/ProgressCurve";
import { BarChart3, SearchCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useProjectStore } from "../../app/store";
import { useProjectPerformance } from "../../app/useProjectPerformance";
import { PageGuide } from "../../components/PageGuide";
import { PageHeader } from "../../components/PageHeader";
import { ProjectSetupRequired } from "../../components/ProjectSetupRequired";
import { StatusPill } from "../../components/StatusPill";
import {
  calculateEarnedValue,
  efficiencyStatus,
} from "../../domain/calculations/earnedValue";
import {
  buildEacScenarios,
  type EacScenarioId,
} from "../../domain/calculations/eacScenarios";
import { createVarianceAnalysisContext } from "../../domain/varianceAnalysis";
import {
  activityPerformanceAtPeriod,
  periodicPerformanceForScope,
  cumulativePerformanceForScope,
  resolveWorkPackageScope,
  type ProjectPerformanceSnapshot,
} from "../../domain/viewModels/projectPerformance";
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatIndex,
  isBelowOne,
} from "../../utils/format";
import { EacScenarioPanel } from "./EacScenarioPanel";
import { VarianceAnalysisPanel } from "./VarianceAnalysisPanel";
import { TableScroll } from "../../components/TableScroll";

export function ScheduleCostPage() {
  const { snapshot } = useProjectPerformance();

  if (snapshot === undefined) {
    return (
      <div className="page-stack">
        <PageHeader
          eyebrow="M2–M3 performance"
          title="Performance"
          description="Calculated schedule and cost performance will appear after your project data is imported."
        />
        <PageGuide
          pageName="Performance"
          state="Setup required"
          purpose="Import a matching schedule and periodic-performance pair before calculating variances or forecasts."
          steps={[
            { title: "Prepare the files", detail: "Use the schedule and performance CSV templates described on the data-input page." },
            { title: "Validate and commit", detail: "Resolve every blocking validation issue and confirm the project registry." },
            { title: "Analyse performance", detail: "Return here to trace PV, EV, AC, schedule variance, cost variance and EAC." },
          ]}
        />
        <ProjectSetupRequired
          title="Import schedule and cost data to calculate performance"
          detail="No figures are calculated or displayed until your validated schedule and periodic-performance files are active."
        />
      </div>
    );
  }

  return <ScheduleCostWorkspace key={snapshot.importId} snapshot={snapshot} />;
}

function ScheduleCostWorkspace({
  snapshot,
}: {
  snapshot: ProjectPerformanceSnapshot;
}) {
  const selectedWorkPackage = useProjectStore(
    (state) => state.selectedWorkPackage,
  );
  const workPackageId = resolveWorkPackageScope(
    snapshot,
    selectedWorkPackage,
  );
  const [selectedPeriod, setSelectedPeriod] = useState(
    snapshot.project.reportingDate,
  );
  const [managementScenario, setManagementScenario] =
    useState<EacScenarioId>("cpi");

  const scopedPeriods = useMemo(
    () => periodicPerformanceForScope(snapshot, workPackageId),
    [snapshot, workPackageId],
  );

  useEffect(() => {
    if (!scopedPeriods.some((period) => period.period === selectedPeriod)) {
      setSelectedPeriod(
        scopedPeriods.at(-1)?.period ?? snapshot.project.reportingDate,
      );
    }
  }, [scopedPeriods, selectedPeriod, snapshot.project.reportingDate]);

  const selectedPackage = snapshot.workPackages.find(
    (workPackage) => workPackage.id === workPackageId,
  );
  const cumulativeRows = scopedPeriods.reduce(
    (rows, period) => {
      const previous = rows.at(-1) ?? { cumulativePv: 0, cumulativeEv: 0, cumulativeAc: 0 };
      rows.push({
        ...period,
        cumulativePv: previous.cumulativePv + period.pv,
        cumulativeEv: previous.cumulativeEv + period.ev,
        cumulativeAc: previous.cumulativeAc + period.ac,
      });
      return rows;
    },
    [] as Array<
      (typeof scopedPeriods)[number] & {
        cumulativePv: number;
        cumulativeEv: number;
        cumulativeAc: number;
      }
    >,
  );
  const selectedRow =
    cumulativeRows.find((period) => period.period === selectedPeriod) ??
    cumulativeRows.at(-1);
  const bac = selectedPackage?.bac ?? snapshot.project.originalBac;
  const baseMetrics = calculateEarnedValue({
    bac,
    pv: selectedRow?.cumulativePv ?? 0,
    ev: selectedRow?.cumulativeEv ?? 0,
    ac: selectedRow?.cumulativeAc ?? 0,
  });
  const scenarios = buildEacScenarios(baseMetrics);
  const selectedScenario = scenarios.find(
    (scenario) => scenario.id === managementScenario,
  );
  const selectedManagementEac =
    selectedScenario?.available === true ? selectedScenario.value : null;
  const metrics = calculateEarnedValue({
    bac,
    pv: selectedRow?.cumulativePv ?? 0,
    ev: selectedRow?.cumulativeEv ?? 0,
    ac: selectedRow?.cumulativeAc ?? 0,
    ...(selectedManagementEac === null || selectedManagementEac === undefined
      ? {}
      : { managementEac: selectedManagementEac }),
  });
  const effectiveScenario =
    selectedScenario?.available === true ? managementScenario : "budget-rate";
  const varianceContext = createVarianceAnalysisContext({
    projectId: snapshot.project.id,
    baselineVersion: snapshot.project.baselineVersion,
    scopeId: workPackageId,
    reportingPeriod: selectedPeriod,
    sourceImportId:
      snapshot.source === "active-import"
        ? snapshot.importId
        : `SYNTHETIC-${snapshot.importId}`,
    expectedActiveImportId:
      snapshot.source === "active-import" ? snapshot.importId : null,
    managementScenario: effectiveScenario,
    metrics,
  });
  const scopedActivities = snapshot.activities.filter(
    (activity) =>
      workPackageId === "all" || activity.wbsId === workPackageId,
  );

  return (
    <div className="page-stack">
      <header className="page__head perf__head">
        <div>
          <h1>Performance</h1>
          <p className="page__lede">
            Earned value for {selectedPackage ? `${selectedPackage.id} ${selectedPackage.name}` : "the whole project"}: what was planned, what was earned and what it cost.
          </p>
        </div>
        <label className="field field--inline" htmlFor="performance-period">
          Reporting period
          <select id="performance-period" value={selectedPeriod} onChange={(event) => setSelectedPeriod(event.target.value)}>
            {scopedPeriods.map((period) => (
              <option key={period.period} value={period.period}>
                {period.label}, {formatDate(period.period)}
              </option>
            ))}
          </select>
        </label>
      </header>

      <p className="perf__lead">
        To {formatDate(selectedPeriod)} the work earned <b>{formatCompactCurrency(metrics.ev)}</b> against{" "}
        <b>{formatCompactCurrency(metrics.pv)}</b> planned and cost <b>{formatCompactCurrency(metrics.ac)}</b>.{" "}
        {Math.round(metrics.sv) === 0 ? <span>The work is exactly on plan</span> : metrics.sv < 0 ? <span className="is-out">{formatCompactCurrency(-metrics.sv)} of work behind plan</span> : <span>{formatCompactCurrency(metrics.sv)} of work ahead of plan</span>}
        {" and "}
        {Math.round(metrics.cv) === 0 ? <span>exactly on cost</span> : metrics.cv < 0 ? <span className="is-out">{formatCompactCurrency(-metrics.cv)} over cost</span> : <span>{formatCompactCurrency(metrics.cv)} under cost</span>}.
        {" "}At the chosen forecast method it finishes at <b>{formatCompactCurrency(metrics.managementEac)}</b> against a {formatCompactCurrency(bac)} budget.
      </p>

      <section className="perf__grid" aria-label="Selected scope performance indicators">
        <div className="perf__curve">
          <ProgressCurve
            trend={cumulativeRows.map((row) => ({ period: row.period, label: row.label, pv: row.cumulativePv, ev: row.cumulativeEv, ac: row.cumulativeAc }))}
            dataDate={selectedPeriod}
            bac={bac}
            eac={metrics.managementEac}
            width={640}
            height={320}
          />
          <dl className="perf__kpis">
            <div><dt>Schedule performance (SPI)</dt><dd className={isBelowOne(metrics.spi) ? "is-out" : ""}>{formatIndex(metrics.spi)}</dd><dd className="perf__note">earned ÷ planned</dd></div>
            <div><dt>Cost performance (CPI)</dt><dd className={isBelowOne(metrics.cpi) ? "is-out" : ""}>{formatIndex(metrics.cpi)}</dd><dd className="perf__note">earned ÷ spent</dd></div>
            <div><dt>Needed from here (TCPI)</dt><dd>{formatIndex(metrics.tcpiBac)}</dd><dd className="perf__note">to finish on budget</dd></div>
            <div><dt>Variance at completion</dt><dd className={metrics.vac < 0 ? "is-out" : ""}>{formatCompactCurrency(metrics.vac)}</dd><dd className="perf__note">budget − forecast</dd></div>
          </dl>
        </div>
        <WorkPackageMultiples snapshot={snapshot} period={selectedPeriod} selected={workPackageId} />
      </section>

      <EacScenarioPanel
        scenarios={scenarios}
        selectedScenarioId={effectiveScenario}
        metrics={metrics}
        onSelect={setManagementScenario}
      />

      <section className="panel" aria-labelledby="period-trace-title">
        <div className="panel__header">
          <div>
            <p className="eyebrow">Period reconciliation</p>
            <h2 id="period-trace-title">Periodic and cumulative performance</h2>
            <p className="panel__description">Each cumulative row is the sum of accepted periodic records up to that date.</p>
          </div>
          <span className="reporting-period">{scopedPeriods.length} period{scopedPeriods.length === 1 ? "" : "s"}</span>
        </div>
        <div
          className="table-scroll"
          role="region"
          aria-label="Periodic and cumulative performance table; scroll horizontally to see every measure"
          tabIndex={0}
        >
          <table>
            <caption className="sr-only">Periodic and cumulative earned-value performance</caption>
            <thead>
              <tr><th scope="col">Period</th><th scope="col">PV period</th><th scope="col">EV period</th><th scope="col">AC period</th><th scope="col">PV cumulative</th><th scope="col">EV cumulative</th><th scope="col">AC cumulative</th></tr>
            </thead>
            <tbody>
              {cumulativeRows.map((period) => (
                <tr key={period.period} className={period.period === selectedPeriod ? "table-row--selected" : undefined}>
                  <th scope="row"><span className="table-primary">{period.label}</span><span className="table-secondary">{formatDate(period.period)}</span></th>
                  <td>{formatCurrency(period.pv)}</td><td>{formatCurrency(period.ev)}</td><td>{formatCurrency(period.ac)}</td>
                  <td>{formatCurrency(period.cumulativePv)}</td><td>{formatCurrency(period.cumulativeEv)}</td><td>{formatCurrency(period.cumulativeAc)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" aria-labelledby="activity-trace-title">
        <div className="panel__header">
          <div>
            <p className="eyebrow">Source trace</p>
            <h2 id="activity-trace-title">Activity performance evidence</h2>
            <p className="panel__description">Cumulative values and latest progress commentary for the selected scope and period.</p>
          </div>
          <span className="reporting-period"><SearchCheck size={15} aria-hidden="true" /> {scopedActivities.length} activities</span>
        </div>
        {snapshot.performance.length === 0 ? (
          <div className="trace-empty">
            <BarChart3 size={23} aria-hidden="true" />
            <div><strong>No activity-period records are active.</strong><span>Import a performance file containing accepted activity-period records to enable the source trace.</span></div>
          </div>
        ) : (
          <div
            className="table-scroll"
            role="region"
            aria-label="Activity performance evidence table; scroll horizontally to see every measure"
            tabIndex={0}
          >
            <table className="activity-trace-table">
              <caption className="sr-only">Activity-level schedule and cost evidence</caption>
              <thead><tr><th scope="col">Activity</th><th scope="col">Owner</th><th scope="col">BAC</th><th scope="col">PV</th><th scope="col">EV</th><th scope="col">AC</th><th scope="col">SV</th><th scope="col">CV</th><th scope="col">Physical complete</th><th scope="col">Evidence</th></tr></thead>
              <tbody>
                {scopedActivities.map((activity) => {
                  const performance = activityPerformanceAtPeriod(snapshot, activity.id, selectedPeriod);
                  const activityMetrics = calculateEarnedValue({ bac: activity.bac, ...performance });
                  const position = efficiencyStatus(
                    activityMetrics.spi === null || activityMetrics.cpi === null
                      ? null
                      : Math.min(activityMetrics.spi, activityMetrics.cpi),
                  );
                  return (
                    <tr key={activity.id}>
                      <th scope="row"><span className="table-primary">{activity.id} · {activity.name}</span><span className="table-secondary">{activity.wbsId} · forecast {formatDate(activity.forecastFinish)}</span></th>
                      <td>{activity.owner}</td><td>{formatCurrency(activity.bac)}</td><td>{formatCurrency(performance.pv)}</td><td>{formatCurrency(performance.ev)}</td><td>{formatCurrency(performance.ac)}</td>
                      <td className={activityMetrics.sv < 0 ? "number--adverse" : undefined}>{formatCurrency(activityMetrics.sv)}</td>
                      <td className={activityMetrics.cv < 0 ? "number--adverse" : undefined}>{formatCurrency(activityMetrics.cv)}</td>
                      <td>{performance.physicalPercentComplete === undefined ? "Not reported" : `${performance.physicalPercentComplete.toFixed(1)}%`}</td>
                      <td><StatusPill status={position}>{position === "positive" ? "Controlled" : position === "attention" ? "Watch" : "Recover"}</StatusPill><span className="table-secondary">{performance.commentary ?? activity.commentary}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <VarianceAnalysisPanel context={varianceContext} />
    </div>
  );
}

/** Small multiples: every work package on the same scale, earned against planned and spent. */
function WorkPackageMultiples({ snapshot, period, selected }: { snapshot: ProjectPerformanceSnapshot; period: string; selected: string }) {
  const rows = snapshot.workPackages.map((wp) => {
    const point = cumulativePerformanceForScope(snapshot, wp.id).filter((p) => p.period <= period).at(-1);
    const pv = point?.pv ?? 0, ev = point?.ev ?? 0, ac = point?.ac ?? 0;
    return { wp, pv, ev, ac, spi: pv ? ev / pv : null, cpi: ac ? ev / ac : null };
  });
  // Spending can pass the budget: the scale covers it, so the marks stay in the picture.
  const scale = Math.max(...rows.flatMap(({ wp, pv, ev, ac }) => [wp.bac, pv, ev, ac]), 1);
  const W = 150;
  return (
    <div className="wp-multiples">
      <h2 className="label">Work packages, to this period</h2>
      <TableScroll label="Work packages, to this period">
      <table className="table">
        <thead><tr><th>Package</th><th>Earned against planned</th><th>SPI</th><th>CPI</th></tr></thead>
        <tbody>
          {rows.map(({ wp, pv, ev, ac, spi, cpi }) => (
            <tr key={wp.id} className={selected === wp.id ? "is-selected" : ""}>
              <td>{wp.name}<small className="muted block">{wp.id}, budget {formatCompactCurrency(wp.bac)}</small></td>
              <td>
                <svg width={W} height={18} role="img" aria-label={`Earned ${formatCompactCurrency(ev)} of ${formatCompactCurrency(pv)} planned; spent ${formatCompactCurrency(ac)}`}>
                  <rect x={0} y={7} width={(wp.bac / scale) * W} height={4} fill="#eceef2" />
                  <rect x={0} y={6} width={(ev / scale) * W} height={6} fill="#8a5a0c" />
                  <line x1={(pv / scale) * W} x2={(pv / scale) * W} y1={2} y2={16} stroke="#7d8597" strokeWidth={2} />
                  <line x1={(ac / scale) * W} x2={(ac / scale) * W} y1={13} y2={18} stroke="#22365f" strokeWidth={2} />
                </svg>
              </td>
              <td className={isBelowOne(spi, 2) ? "is-out" : ""}>{spi === null ? "–" : spi.toFixed(2)}</td>
              <td className={isBelowOne(cpi, 2) ? "is-out" : ""}>{cpi === null ? "–" : cpi.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </TableScroll>
      <p className="small muted">Bar: earned (gold), planned (grey tick), spent (navy tick), on one scale for all packages.</p>
    </div>
  );
}
