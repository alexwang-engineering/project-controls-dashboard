import { differenceInCalendarDays, parseISO } from "date-fns";
import { Network, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useProjectStore } from "../../app/store";
import { KeyDateSlipChart } from "../../components/ControlCharts";
import { useProjectPerformance } from "../../app/useProjectPerformance";
import { PageHeader } from "../../components/PageHeader";
import { PageGuide } from "../../components/PageGuide";
import { StatusPill } from "../../components/StatusPill";
import {
  buildMilestoneDependencyTrace,
  isAdverseMilestoneStatus,
  milestoneFromScheduleActivity,
  milestoneStatusAt,
  missingMilestoneRecoveryFields,
} from "../../domain/milestones";
import {
  createMilestoneInputSchema,
  registerErrorSummary,
} from "../../domain/registers";
import type { MetricStatus, Milestone, MilestoneStatus } from "../../domain/types";
import { formatCount, formatDate } from "../../utils/format";
import { RegisterDownload } from "../registers/RegisterDownload";
import { RegisterEditor } from "../registers/RegisterEditor";
import { KnownValuesField } from "../registers/KnownValuesField";
import { ShowWholeProject } from "../registers/ShowWholeProject";
import { WorkPackageField } from "../registers/WorkPackageField";
import { nextRegisterId } from "../registers/nextRegisterId";
import { TableScroll } from "../../components/TableScroll";

const statusPresentation: Record<
  MilestoneStatus,
  { label: string; tone: MetricStatus }
> = {
  "complete-on-time": { label: "Complete on time", tone: "positive" },
  "complete-late": { label: "Complete late", tone: "attention" },
  "on-track": { label: "On track", tone: "positive" },
  "forecast-late": { label: "Forecast late", tone: "adverse" },
  overdue: { label: "Overdue", tone: "adverse" },
  "data-issue": { label: "Data issue", tone: "neutral" },
};

const dependencyPresentation = {
  credible: { label: "Logic traced", tone: "positive" },
  warning: { label: "Logic warning", tone: "attention" },
  unresolved: { label: "Logic unresolved", tone: "adverse" },
  unlinked: { label: "Not linked", tone: "neutral" },
} as const;

const signedDays = (days: number) => {
  if (days === 0) return "On baseline";
  return formatCount(days, "day", true);
};

const milestoneColumns: readonly (readonly [string, keyof Milestone])[] = [
  ["Milestone ID", "id"],
  ["Name", "name"],
  ["Work package", "wbsId"],
  ["Owner", "owner"],
  ["Source activity", "sourceActivityId"],
  ["Baseline date", "baselineDate"],
  ["Previous forecast", "previousForecastDate"],
  ["Current forecast", "forecastDate"],
  ["Actual date", "actualDate"],
  ["Status", "status"],
  ["Cause", "cause"],
  ["Recovery action", "recoveryAction"],
  ["Recovery owner", "actionOwner"],
  ["Recovery due", "actionDueDate"],
  ["Decision required", "decisionRequired"],
  ["Commentary", "commentary"],
];

type MilestoneFilter = "all" | "exceptions" | "next-30";

export function MilestonesPage() {
  const {
    milestones,
    reportingDate,
    selectedWorkPackage,
    upsertMilestone,
    mergeMilestones,
    removeMilestone,
  } = useProjectStore();
  const { snapshot } = useProjectPerformance();
  const activeReportingDate = snapshot?.project.reportingDate ?? reportingDate;
  const [editing, setEditing] = useState<Milestone>();
  const [isAdding, setIsAdding] = useState(false);
  const [formError, setFormError] = useState("");
  const [filter, setFilter] = useState<MilestoneFilter>("all");
  const [query, setQuery] = useState("");
  const [expandedMilestoneId, setExpandedMilestoneId] = useState<string>();
  const derivedMilestones = milestones.map((milestone) => ({
    ...milestone,
    status:
      activeReportingDate === ""
        ? milestone.status
        : milestoneStatusAt(milestone, activeReportingDate),
  }));
  const inScope = derivedMilestones.filter(
    (milestone) =>
      selectedWorkPackage === "all" || milestone.wbsId === selectedWorkPackage,
  );
  const scopedMilestones = inScope.filter((milestone) => {
      const words = [milestone.id, milestone.name, milestone.owner, milestone.wbsId, milestone.sourceActivityId].join(" ").toLowerCase();
      if (!words.includes(query.trim().toLowerCase())) return false;
      if (filter === "exceptions") {
        return isAdverseMilestoneStatus(milestone.status);
      }
      if (filter === "next-30") {
        if (milestone.actualDate !== undefined || activeReportingDate === "") {
          return false;
        }
        const days = differenceInCalendarDays(
          parseISO(milestone.forecastDate),
          parseISO(activeReportingDate),
        );
        return days >= 0 && days <= 30;
      }
      return true;
    })
    .sort(
      (left, right) =>
        left.baselineDate.localeCompare(right.baselineDate) || left.id.localeCompare(right.id),
    );
  const completed = inScope.filter((item) => item.actualDate).length;
  const adverse = inScope.filter((item) =>
    isAdverseMilestoneStatus(item.status),
  ).length;
  const recoveryIncomplete = inScope.filter(
    (item) => missingMilestoneRecoveryFields(item).length > 0,
  ).length;
  const nextCommitment = [...inScope]
    .filter(({ actualDate }) => actualDate === undefined)
    .sort((left, right) => left.forecastDate.localeCompare(right.forecastDate))[0];
  const scheduleMilestones = snapshot?.activities.filter(
    (activity) => activity.isMilestone,
  ) ?? [];
  const unmatchedScheduleMilestones = scheduleMilestones.filter(
    (activity) =>
      !milestones.some(
        (milestone) =>
          milestone.sourceActivityId === activity.id || milestone.id === activity.id,
      ),
  );
  const editorOpen = isAdding || editing !== undefined;

  const closeEditor = () => {
    setEditing(undefined);
    setIsAdding(false);
    setFormError("");
  };
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (activeReportingDate === "") {
      setFormError("Import project data first so status can be calculated at a controlled reporting date.");
      return;
    }
    const parsed = createMilestoneInputSchema(activeReportingDate).safeParse(
      Object.fromEntries(new FormData(event.currentTarget)),
    );
    if (!parsed.success) {
      setFormError(registerErrorSummary(parsed.error));
      return;
    }
    if (
      milestones.some(
        ({ id }) => id === parsed.data.id && id !== editing?.id,
      )
    ) {
      setFormError("That milestone ID already exists. Edit the existing record or use a new ID.");
      return;
    }
    if (editing !== undefined && editing.id !== parsed.data.id) {
      removeMilestone(editing.id);
    }
    upsertMilestone({ ...parsed.data, updatedAt: new Date().toISOString() });
    closeEditor();
  };

  const synchroniseImportedMilestones = () => {
    if (snapshot === undefined || scheduleMilestones.length === 0) return;
    const updatedAt = new Date().toISOString();
    mergeMilestones(
      scheduleMilestones.map((activity) => {
        const existing = milestones.find(
          (milestone) =>
            milestone.sourceActivityId === activity.id || milestone.id === activity.id,
        );
        const sourceRecord = milestoneFromScheduleActivity(
          activity,
          snapshot.project.reportingDate,
          updatedAt,
        );
        return existing === undefined
          ? sourceRecord
          : {
              ...sourceRecord,
              id: existing.id,
              previousForecastDate: existing.forecastDate,
              commentary: existing.commentary,
              cause: existing.cause,
              recoveryAction: existing.recoveryAction,
              actionOwner: existing.actionOwner,
              actionDueDate: existing.actionDueDate,
              decisionRequired: existing.decisionRequired,
            };
      }),
    );
  };

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Schedule commitments"
        title="Key dates"
        description="Each key date against its baseline. Plans are baselined once approved and progress is monitored against them (GovS 002 7.2.5); late dates carry a cause, a recovery action and an owner."
        actions={
          <div className="page-header-actions">
            {scheduleMilestones.length > 0 ? (
              <button
                className="button button--secondary"
                type="button"
                onClick={synchroniseImportedMilestones}
              >
                <Network size={17} aria-hidden="true" /> {unmatchedScheduleMilestones.length > 0 ? `Add ${formatCount(unmatchedScheduleMilestones.length, "imported milestone")}` : `Refresh ${formatCount(scheduleMilestones.length, "linked milestone")}`}
              </button>
            ) : null}
            <button
              className="button button--primary"
              type="button"
              onClick={() => {
                setIsAdding(true);
                setEditing(undefined);
                setFormError("");
              }}
            >
              <Plus size={17} aria-hidden="true" /> Add milestone
            </button>
          </div>
        }
      />

      <PageGuide
        pageName="Key dates"
        purpose="Use this page after each accepted schedule update to identify movement, test predecessor evidence and assign complete recovery controls."
        steps={[
          { title: "Bring in schedule milestones", detail: "Use Add imported milestones once. Each record keeps an explicit link to the accepted source activity." },
          { title: "Review calculated status", detail: "Status is derived from baseline, forecast, actual and the active data date; it is never selected manually." },
          { title: "Close adverse controls", detail: "For every late, overdue or data-issue record, enter cause, recovery action, owner, due date and the management decision required." },
        ]}
      />

      {snapshot ? <KeyDateSlipChart milestones={inScope} dataDate={snapshot.project.reportingDate} /> : null}

      {editorOpen ? (
        <RegisterEditor
          key={editing?.id ?? "new"}
          title={editing ? `Edit milestone ${editing.id}` : "Add milestone"}
          description={`Status will be calculated at ${activeReportingDate ? formatDate(activeReportingDate) : "the active reporting date"}. Adverse records require every recovery field below.`}
          submitLabel="Save milestone"
          error={formError}
          onCancel={closeEditor}
          onSubmit={save}
        >
          <label>Milestone ID<input name="id" required defaultValue={editing?.id ?? nextRegisterId(milestones.filter(({ id, sourceActivityId }) => id !== sourceActivityId).map(({ id }) => id), "M-001")} placeholder="M-001" /></label>
          <label>Milestone name<input name="name" required defaultValue={editing?.name ?? ""} /></label>
          <WorkPackageField defaultValue={editing?.wbsId ?? (selectedWorkPackage === "all" ? "" : selectedWorkPackage)} />
          <KnownValuesField label="Owner" name="owner" required values={milestones.map((milestone) => milestone.owner)} defaultValue={editing?.owner ?? ""} />
          <label>Source activity ID (optional)<input name="sourceActivityId" defaultValue={editing?.sourceActivityId ?? ""} placeholder="A-036" /></label>
          <label>Baseline date<input name="baselineDate" type="date" required defaultValue={editing?.baselineDate ?? ""} /></label>
          <label>Previous forecast date<input name="previousForecastDate" type="date" required defaultValue={editing?.previousForecastDate ?? ""} /></label>
          <label>Current forecast date<input name="forecastDate" type="date" required defaultValue={editing?.forecastDate ?? ""} /></label>
          <label>Actual date<input name="actualDate" type="date" defaultValue={editing?.actualDate ?? ""} /></label>
          <fieldset className="register-form-section">
            <legend>Adverse recovery control</legend>
            <p>Complete all five fields when the calculated status is late, overdue or a data issue.</p>
            <div className="register-form-grid register-form-grid--nested">
              <label className="register-form-field--wide">Cause of movement<textarea name="cause" rows={2} defaultValue={editing?.cause ?? ""} /></label>
              <label className="register-form-field--wide">Recovery action<textarea name="recoveryAction" rows={2} defaultValue={editing?.recoveryAction ?? ""} /></label>
              <KnownValuesField label="Recovery owner" name="actionOwner" values={milestones.flatMap((milestone) => [milestone.actionOwner, milestone.owner])} defaultValue={editing?.actionOwner ?? ""} />
              <label>Recovery due date<input name="actionDueDate" type="date" defaultValue={editing?.actionDueDate ?? ""} /></label>
              <label className="register-form-field--wide">Management decision required<textarea name="decisionRequired" rows={2} defaultValue={editing?.decisionRequired ?? ""} /></label>
            </div>
          </fieldset>
          <label className="register-form-field--wide">Control commentary<textarea name="commentary" rows={3} required defaultValue={editing?.commentary ?? ""} /></label>
        </RegisterEditor>
      ) : null}

      <section className="summary-strip milestone-summary" aria-label="Milestone summary">
        <div><span>Milestones recorded</span><strong>{inScope.length}</strong></div>
        <div><span>Completed</span><strong>{completed}</strong></div>
        <div><span>Exceptions</span><strong>{adverse}</strong></div>
        <div><span>Recovery incomplete</span><strong>{recoveryIncomplete}</strong></div>
        <div><span>Next commitment</span><strong>{nextCommitment ? formatDate(nextCommitment.forecastDate) : "Not entered"}</strong></div>
      </section>

      <section className="panel" aria-labelledby="milestone-register-title">
        <div className="panel__header milestone-register-header">
          <div><p className="eyebrow">Controlled register</p><h2 id="milestone-register-title">Milestone position</h2><p className="panel__description">The filter changes this table only; status remains anchored to the active reporting date.</p></div>
          <div className="segmented-control" aria-label="Milestone view">
            {(["all", "exceptions", "next-30"] as const).map((value) => (
              <button key={value} type="button" className={filter === value ? "is-active" : ""} aria-pressed={filter === value} onClick={() => setFilter(value)}>
                {value === "all" ? "All" : value === "exceptions" ? "Exceptions" : "Next 30 days"}
              </button>
            ))}
          </div>
        </div>
        {inScope.length > 0 ? (
          <div className="filter-bar register-filter">
            <label>Find a key date<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, owner or ID" /></label>
            <p aria-live="polite">{scopedMilestones.length} of {inScope.length} shown</p>
            <RegisterDownload fileName="key-dates.csv" columns={milestoneColumns} records={scopedMilestones} />
          </div>
        ) : null}
        {milestones.length === 0 ? (
          <div className="register-empty"><strong>No milestones have been entered.</strong><span>{scheduleMilestones.length > 0 ? "Add the accepted schedule milestones, or create a manual commitment." : "Import schedule data first, then create the controlled commitments."}</span></div>
        ) : scopedMilestones.length === 0 ? (
          <div className="register-empty"><strong>No milestones match this view.</strong><span>Change the search or the milestone view, or clear the global work-package scope.</span><ShowWholeProject /></div>
        ) : (
          <TableScroll label="Scoped project milestone register"><table className="milestone-table"><caption className="sr-only">Scoped project milestone register</caption><thead><tr><th scope="col">Milestone / owner</th><th scope="col">Dates and movement</th><th scope="col">Status</th><th scope="col">Recovery control</th><th scope="col">Logic evidence</th><th scope="col">Actions</th></tr></thead><tbody>
            {scopedMilestones.map((milestone) => {
              const presentation = statusPresentation[milestone.status];
              const outcomeDate = milestone.actualDate ?? milestone.forecastDate;
              const variance = differenceInCalendarDays(parseISO(outcomeDate), parseISO(milestone.baselineDate));
              const movement = differenceInCalendarDays(parseISO(milestone.forecastDate), parseISO(milestone.previousForecastDate));
              const missingRecovery = missingMilestoneRecoveryFields(milestone);
              const trace = milestone.sourceActivityId
                ? buildMilestoneDependencyTrace(scheduleMilestones.length > 0 ? snapshot!.activities : [], milestone.sourceActivityId)
                : { sourceActivityId: "", quality: "unlinked" as const, chain: [], issues: [] };
              const logicPresentation = dependencyPresentation[trace.quality];
              const expanded = expandedMilestoneId === milestone.id;
              return [
                <tr key={milestone.id}>
                  <th scope="row"><span className="table-primary">{milestone.name}</span><span className="table-secondary">{milestone.id} · {milestone.wbsId}</span><span className="table-secondary">{milestone.owner}</span>{milestone.sourceActivityId && milestone.sourceActivityId !== milestone.id ? <span className="source-reference">Source {milestone.sourceActivityId}</span> : null}</th>
                  <td><span className="table-primary">{formatDate(outcomeDate)} · {signedDays(variance)}</span><span className="table-secondary">Baseline {formatDate(milestone.baselineDate)} · movement {signedDays(movement)}</span></td>
                  <td><StatusPill status={presentation.tone}>{presentation.label}</StatusPill></td>
                  <td>{missingRecovery.length === 0 ? <><span className="control-complete">Complete</span>{milestone.actionDueDate && !milestone.actualDate && activeReportingDate !== "" && milestone.actionDueDate < activeReportingDate ? <span className="table-secondary is-out">Action overdue since {formatDate(milestone.actionDueDate)}</span> : null}</> : <><span className="control-incomplete">{formatCount(missingRecovery.length, "field")} missing</span><span className="table-secondary">Publication blocked</span></>}</td>
                  <td><StatusPill status={logicPresentation.tone}>{logicPresentation.label}</StatusPill><span className="table-secondary">{formatCount(trace.chain.length, "predecessor link")}</span></td>
                  <td><div className="register-row-actions"><button type="button" aria-label={`Review dependency and recovery for ${milestone.sourceActivityId ?? milestone.id}`} aria-expanded={expanded} onClick={() => setExpandedMilestoneId(expanded ? undefined : milestone.id)}><Network size={15} aria-hidden="true" /></button><button type="button" data-leaves-form aria-label={`Edit ${milestone.id}`} onClick={() => { setEditing(milestone); setIsAdding(false); setFormError(""); }}><Pencil size={15} aria-hidden="true" /></button><button type="button" aria-label={`Delete ${milestone.id}`} onClick={() => { if (window.confirm(`Delete milestone ${milestone.id}?`)) removeMilestone(milestone.id); }}><Trash2 size={15} aria-hidden="true" /></button></div></td>
                </tr>,
                expanded ? (
                  <tr key={`${milestone.id}-detail`} className="milestone-detail-row"><td colSpan={6}>
                    <div className="milestone-detail-grid">
                      <section><p className="eyebrow">Predecessor evidence</p><h3>{milestone.sourceActivityId ?? "No source activity linked"}</h3><p className="evidence-limitation">This is dependency evidence only, not a calculated critical path. The app enumerates accepted predecessor links and flags logic concerns without inferring driving logic or float.</p>{trace.chain.length === 0 ? <p>No predecessor chain is available.</p> : <ol className="dependency-chain">{trace.chain.slice(0, 12).map((step, index) => <li key={`${step.activityId}-${String(index)}`}><strong>{step.activityId} · {step.activityName}</strong><span>Depth {step.depth} · {step.type} · {step.lagDays === 0 ? "no lag" : `${formatCount(step.lagDays, "day")} lag`}</span></li>)}</ol>}{trace.chain.length > 12 ? <p>{formatCount(trace.chain.length - 12, "earlier link")} not shown in this compact view.</p> : null}{trace.issues.length > 0 ? <ul className="logic-issue-list">{trace.issues.map((issue) => <li key={`${issue.code}-${issue.activityId}`}><strong>{issue.code.replaceAll(/[-_]/g, " ").toLowerCase().replace(/^./, (first) => first.toUpperCase())}</strong>: {issue.message}</li>)}</ul> : null}</section>
                      <section><p className="eyebrow">Recovery and decision</p><h3>{missingRecovery.length === 0 ? "Control record complete" : "Control record incomplete"}</h3><dl className="control-definition-list"><div><dt>Cause</dt><dd>{milestone.cause ?? "Not recorded"}</dd></div><div><dt>Recovery action</dt><dd>{milestone.recoveryAction ?? "Not recorded"}</dd></div><div><dt>Owner / due</dt><dd>{milestone.actionOwner ? `${milestone.actionOwner} · ${milestone.actionDueDate ? formatDate(milestone.actionDueDate) : "No due date"}` : "Not recorded"}</dd></div><div><dt>Decision required</dt><dd>{milestone.decisionRequired ?? "Not recorded"}</dd></div><div><dt>Last updated</dt><dd>{milestone.updatedAt ? new Date(milestone.updatedAt).toLocaleString("en-GB") : "Not recorded"}</dd></div><div><dt>Commentary</dt><dd>{milestone.commentary}</dd></div></dl></section>
                    </div>
                  </td></tr>
                ) : null,
              ];
            })}
          </tbody></table></TableScroll>
        )}
      </section>
    </div>
  );
}
