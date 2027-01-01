import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { unsavedQuestion, useUnsavedWarning } from "../../app/useUnsavedWarning";

export function RegisterEditor({
  title,
  description,
  submitLabel,
  error,
  onCancel,
  onSubmit,
  children,
}: {
  title: string;
  description: string;
  submitLabel: string;
  error: string;
  onCancel: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
}) {
  const headingId = `register-editor-${title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`;
  const [typed, setTyped] = useState(false);
  useUnsavedWarning(typed);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The form opens above the register, often off screen: bring it into view,
  // and give focus back to the button that opened it when it closes.
  useEffect(() => {
    const opener = document.activeElement;
    headingRef.current?.focus();
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);

  return (
    <section className="panel register-editor" aria-labelledby={headingId}>
      <div className="panel__header">
        <div>
          <p className="eyebrow">Controlled input</p>
          <h2 id={headingId} ref={headingRef} tabIndex={-1}>{title}</h2>
          <p className="panel__description">{description}</p>
        </div>
      </div>
      <form
        onSubmit={onSubmit}
        onChange={() => setTyped(true)}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
          if (!typed || window.confirm(unsavedQuestion)) onCancel();
        }}
      >
        <div className="register-form-grid">{children}</div>
        {error ? <p className="register-form-error" role="alert">{error}</p> : null}
        <div className="register-form-actions">
          <button className="button button--secondary" type="button" onClick={onCancel}>Cancel</button>
          <button className="button button--primary" type="submit">{submitLabel}</button>
        </div>
      </form>
    </section>
  );
}
