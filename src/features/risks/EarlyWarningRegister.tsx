import { format } from "date-fns";
import { useEffect, useState, type FormEvent } from "react";
import { usePositionStore } from "../../app/positionStore";
import { useUnsavedWarning } from "../../app/useUnsavedWarning";
import { useProjectPerformance } from "../../app/useProjectPerformance";
import {
  describeEffects,
  earlyWarningEffectLabel,
  earlyWarningEffects,
  earlyWarningSchema,
  nextEarlyWarningId,
  type EarlyWarning,
  type EarlyWarningEffect,
} from "../../domain/earlyWarnings";
import { formatDate } from "../../utils/format";
import { RegisterDownload } from "../registers/RegisterDownload";
import { TableScroll } from "../../components/TableScroll";

const columns = [
  ["Early warning ID", "id"],
  ["Matter", "matter"],
  ["Could", "could"],
  ["Key Date", "keyDate"],
  ["Given by", "notifiedBy"],
  ["Given on", "notifiedOn"],
  ["Action", "action"],
  ["Owner", "owner"],
  ["Due", "actionDue"],
  ["Status", "status"],
  ["Removed on", "removedOn"],
] as const;

const empty = {
  matter: "",
  effects: [] as EarlyWarningEffect[],
  keyDate: "",
  notifiedBy: "" as "" | "contractor" | "project-manager",
  notifiedOn: "",
  owner: "",
  action: "",
  actionDue: "",
};

/**
 * The Early Warning Register of NEC4 ECC clause 15. Edits are made to a draft;
 * "Issue the revised register" saves it as a new numbered issue, as the Project
 * Manager does after each early warning meeting.
 */
export function EarlyWarningRegister() {
  const { warnings, registerRevision, registerIssuedAt, issueRegister, projectId } = usePositionStore();
  const [draft, setDraft] = useState<EarlyWarning[]>([...warnings]);
  const [form, setForm] = useState(empty);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string>();
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState("");

  useEffect(() => setDraft([...warnings]), [warnings]);
  const changed = JSON.stringify(draft) !== JSON.stringify(warnings);
  const dataDate = useProjectPerformance().snapshot?.project.reportingDate ?? "";
  const open = draft
    .filter((w) => w.status === "open")
    .sort((a, b) => a.actionDue.localeCompare(b.actionDue));
  useUnsavedWarning(changed || (adding && JSON.stringify(form) !== JSON.stringify(empty) && editingId === undefined));
  const removed = draft.filter((w) => w.status === "removed");

  const closeForm = () => {
    setForm(empty);
    setErrors([]);
    setEditingId(undefined);
    setAdding(false);
  };

  const add = (event: FormEvent) => {
    event.preventDefault();
    const candidate = {
      ...draft.find((w) => w.id === editingId),
      id: editingId ?? nextEarlyWarningId(draft),
      matter: form.matter,
      effects: form.effects,
      keyDate: form.keyDate.trim() || undefined,
      notifiedBy: form.notifiedBy || undefined,
      notifiedOn: form.notifiedOn,
      owner: form.owner,
      action: form.action,
      actionDue: form.actionDue,
      status: "open" as const,
    };
    const parsed = earlyWarningSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(
        parsed.error.issues.map((issue) => {
          const field = String(issue.path[0] ?? "");
          if (field === "notifiedBy") return "Choose who gave the early warning.";
          if (field === "notifiedOn" || field === "actionDue") return "Enter both dates.";
          if (field === "owner") return "Enter who owns the action.";
          return issue.message;
        }).filter((m, i, all) => all.indexOf(m) === i),
      );
      return;
    }
    setDraft(editingId ? draft.map((w) => (w.id === editingId ? parsed.data : w)) : [...draft, parsed.data]);
    closeForm();
  };

  const edit = (w: EarlyWarning) => {
    setForm({ ...w, effects: [...w.effects], keyDate: w.keyDate ?? "" });
    setErrors([]);
    setEditingId(w.id);
    setAdding(true);
  };

  const remove = (id: string) => {
    const today = format(new Date(), "yyyy-MM-dd"); // the local day, not the UTC one
    setDraft(draft.map((w) => (w.id === id ? { ...w, status: "removed", removedOn: today } : w)));
  };

  /** Only a removal that has not been issued yet can be taken back. */
  const putBack = (id: string) =>
    setDraft(draft.map((w) => (w.id === id ? (warnings.find((saved) => saved.id === id) ?? { ...w, status: "open", removedOn: undefined }) : w)));
  const isIssued = (id: string) => warnings.some((w) => w.id === id && w.status === "removed");

  const issue = async () => {
    setMessage("");
    setFailure("");
    try {
      await issueRegister(draft);
      setMessage(`Issue ${registerRevision + 1} of the register saved.`);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "The register could not be issued.");
    }
  };

  const toggleEffect = (effect: EarlyWarningEffect) =>
    setForm({
      ...form,
      effects: form.effects.includes(effect) ? form.effects.filter((e) => e !== effect) : [...form.effects, effect],
    });

  return (
    <section className="ewr" aria-labelledby="ewr-title">
      <div className="ewr__head">
        <div>
          <h2 id="ewr-title">Early warning register</h2>
          <p className="muted">
            NEC4 clause 15: either party warns as soon as it knows of a matter that could increase the Prices, delay
            Completion or a Key Date, or impair the works in use.{" "}
            {registerRevision ? `Issue ${registerRevision}, ${formatDate(registerIssuedAt!.slice(0, 10))}.` : "Not issued yet."}
          </p>
        </div>
        <div className="ewr__actions">
          <RegisterDownload fileName="early-warnings.csv" columns={columns} records={draft.map((w) => ({ ...w, could: describeEffects(w.effects) }))} />
          <button type="button" className="button button--secondary" onClick={() => (adding ? closeForm() : setAdding(true))} disabled={!projectId}>
            {adding ? "Close the form" : "Add an early warning"}
          </button>
          <button type="button" className="button button--primary" onClick={issue} disabled={!changed || !projectId}>
            Issue the revised register
          </button>
        </div>
      </div>
      <p className="small muted" role="status">{message}</p>
      {failure ? <p className="notice notice--error" role="alert"><strong>The register was not saved.</strong> {failure}</p> : null}

      {adding ? (
        <form className="ewr__form" onSubmit={add} noValidate aria-label={editingId ? `Edit ${editingId}` : "New early warning"}>
          <label className="field field--wide">The matter<textarea rows={2} value={form.matter} onChange={(e) => setForm({ ...form, matter: e.target.value })} /></label>
          <fieldset className="ewr__effects">
            <legend>It could</legend>
            {earlyWarningEffects.map((effect) => (
              <label key={effect} className="check">
                <input type="checkbox" checked={form.effects.includes(effect)} onChange={() => toggleEffect(effect)} />
                {earlyWarningEffectLabel[effect]}
              </label>
            ))}
          </fieldset>
          <label className="field">Key Date affected<input value={form.keyDate} onChange={(e) => setForm({ ...form, keyDate: e.target.value })} placeholder="Optional" /></label>
          <label className="field">Given by
            <select value={form.notifiedBy} onChange={(e) => setForm({ ...form, notifiedBy: e.target.value as typeof form.notifiedBy })}>
              <option value="">Choose</option>
              <option value="contractor">Contractor</option>
              <option value="project-manager">Project Manager</option>
            </select>
          </label>
          <label className="field">Date given<input type="date" value={form.notifiedOn} onChange={(e) => setForm({ ...form, notifiedOn: e.target.value })} /></label>
          <label className="field field--wide">Agreed action<input value={form.action} onChange={(e) => setForm({ ...form, action: e.target.value })} /></label>
          <label className="field">Action owner<input value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} /></label>
          <label className="field">Action due<input type="date" value={form.actionDue} onChange={(e) => setForm({ ...form, actionDue: e.target.value })} /></label>
          {errors.length ? <ul className="notice notice--error field--wide" role="alert">{errors.map((m) => <li key={m}>{m}</li>)}</ul> : null}
          <div className="field--wide"><button className="button button--primary" type="submit">{editingId ? `Update ${editingId} in the draft` : "Add to the draft register"}</button></div>
        </form>
      ) : null}

      {open.length === 0 ? (
        <p className="muted">No open early warnings.</p>
      ) : (
        <TableScroll label="Open early warnings">
        <table className="table ewr__table">
          <thead><tr><th>Warning</th><th>Could</th><th>Action</th><th>Due</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {open.map((w) => (
              <tr key={w.id}>
                <td><b>{w.id}</b> {w.matter}<small className="muted block">Given by the {w.notifiedBy === "contractor" ? "Contractor" : "Project Manager"} on {formatDate(w.notifiedOn)}{w.keyDate ? `, Key Date: ${w.keyDate}` : ""}</small></td>
                <td>{describeEffects(w.effects)}</td>
                <td>{w.action}<small className="muted block">{w.owner}</small></td>
                <td>{formatDate(w.actionDue)}{w.actionDue < dataDate ? <small className="is-out block">Overdue</small> : null}</td>
                <td><button type="button" className="link-button" aria-label={`Edit ${w.id}`} onClick={() => edit(w)}>Edit</button>{" "}<button type="button" className="link-button" aria-label={`Remove ${w.id}`} onClick={() => remove(w.id)}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        </TableScroll>
      )}
      {removed.length ? (
        <p className="small muted">Removed from the register: {removed.map((w, index) => (
          <span key={w.id}>
            {index > 0 ? ", " : ""}{w.id} ({formatDate(w.removedOn!)})
            {isIssued(w.id) ? null : <> <button type="button" className="link-button" aria-label={`Put back ${w.id}`} onClick={() => putBack(w.id)}>Put back</button></>}
          </span>
        ))}.</p>
      ) : null}
      {changed ? <p className="small"><b>Draft changes not issued yet.</b> Issue the revised register to save them.</p> : null}
    </section>
  );
}
