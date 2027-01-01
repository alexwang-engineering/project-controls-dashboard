import { useState, type FormEvent } from "react";
import { usePositionStore } from "../../app/positionStore";
import { useUnsavedWarning } from "../../app/useUnsavedWarning";
import {
  deliveryConfidenceLabel,
  deliveryConfidenceMeaning,
  deliveryConfidenceRatings,
  positionAssessmentInputSchema,
  type DeliveryConfidence,
  type PositionAssessmentRecord,
} from "../../domain/positionAssessment";

/**
 * Records delivery confidence (IPA five-point scale) with a reason, and the
 * sponsor's SPI and CPI tolerances (GovS 002 7.1). Nothing is pre-filled except
 * values carried over from the previous assessment.
 */
export function AssessmentForm({ onDone, previous }: { onDone: () => void; previous?: PositionAssessmentRecord }) {
  const saveAssessment = usePositionStore((state) => state.saveAssessment);
  const [rating, setRating] = useState<DeliveryConfidence | "">(previous?.rating ?? "");
  const [reason, setReason] = useState("");
  const [assessedBy, setAssessedBy] = useState(previous?.assessedBy ?? "");
  const [assessedOn, setAssessedOn] = useState("");
  const [tol, setTol] = useState({
    spiLower: previous ? String(previous.tolerances.spiLower) : "",
    spiUpper: previous ? String(previous.tolerances.spiUpper) : "",
    cpiLower: previous ? String(previous.tolerances.cpiLower) : "",
    cpiUpper: previous ? String(previous.tolerances.cpiUpper) : "",
  });
  const [setBy, setSetBy] = useState(previous?.tolerancesSetBy ?? "");
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  useUnsavedWarning(reason.trim() !== "" && !saving);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const parsed = positionAssessmentInputSchema.safeParse({
      rating: rating || undefined,
      reason,
      assessedBy,
      assessedOn,
      tolerances: {
        spiLower: Number(tol.spiLower),
        spiUpper: Number(tol.spiUpper),
        cpiLower: Number(tol.cpiLower),
        cpiUpper: Number(tol.cpiUpper),
      },
      tolerancesSetBy: setBy,
    });
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((issue) => {
        const field = issue.path.join(" ");
        if (field === "rating") return "Choose a delivery confidence rating.";
        if (field.startsWith("tolerances")) return "Enter all four tolerances: lower limits between 0.5 and 1, upper limits between 1 and 1.5.";
        if (field === "assessedOn") return "Enter the date of the assessment.";
        return issue.message;
      }).filter((message, i, all) => all.indexOf(message) === i));
      return;
    }
    setSaving(true);
    try {
      await saveAssessment(parsed.data);
      onDone();
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "The assessment could not be saved."]);
    } finally {
      setSaving(false);
    }
  };

  const tolField = (key: keyof typeof tol, label: string) => (
    <label className="field field--narrow">
      {label}
      <input inputMode="decimal" value={tol[key]} onChange={(e) => setTol({ ...tol, [key]: e.target.value })} placeholder="e.g. 0.95" />
    </label>
  );

  return (
    <form className="assessment" onSubmit={submit} noValidate aria-label="Record delivery confidence">
      <fieldset>
        <legend>Rating</legend>
        <div className="assessment__ratings">
          {deliveryConfidenceRatings.map((r) => (
            <label key={r} className={`rating-choice rating-choice--${r}` + (rating === r ? " is-on" : "")}>
              <input type="radio" name="rating" value={r} checked={rating === r} onChange={() => setRating(r)} />
              <b>{deliveryConfidenceLabel[r]}</b>
              <small>{deliveryConfidenceMeaning[r]}</small>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        Why this rating
        <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="What the evidence shows and what is being done about it." />
      </label>
      <div className="assessment__row">
        <label className="field">Assessed by<input value={assessedBy} onChange={(e) => setAssessedBy(e.target.value)} /></label>
        <label className="field">Date<input type="date" value={assessedOn} onChange={(e) => setAssessedOn(e.target.value)} /></label>
      </div>
      <fieldset>
        <legend>Tolerances agreed with the sponsor</legend>
        <div className="assessment__row">
          {tolField("spiLower", "SPI lower")}
          {tolField("spiUpper", "SPI upper")}
          {tolField("cpiLower", "CPI lower")}
          {tolField("cpiUpper", "CPI upper")}
          <label className="field">Set by<input value={setBy} onChange={(e) => setSetBy(e.target.value)} placeholder="e.g. Sponsor" /></label>
        </div>
      </fieldset>
      {errors.length ? (
        <ul className="notice notice--error" role="alert">
          {errors.map((message) => <li key={message}>{message}</li>)}
        </ul>
      ) : null}
      <div className="assessment__actions">
        <button className="button button--primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Save assessment"}</button>
        <button className="button" type="button" onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}
