import { useState } from "react";
import { useProjectPerformance } from "../../app/useProjectPerformance";

/** Offers the project's own work packages, and says so when an ID is not one of them. */
export function WorkPackageField({ defaultValue, readOnly = false }: { defaultValue: string; readOnly?: boolean }) {
  const { snapshot } = useProjectPerformance();
  const [value, setValue] = useState(defaultValue);
  const workPackages = snapshot?.workPackages ?? [];
  const id = value.trim().toUpperCase();
  const found = workPackages.find((item) => item.id === id);
  const unknown = id.length > 1 && workPackages.length > 0 && found === undefined;

  return (
    <div className="register-form-field">
      <label>
        Work package ID
        <input
          name="wbsId"
          required
          readOnly={readOnly}
          list="register-work-packages"
          aria-describedby="register-work-package-note"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={workPackages[0]?.id ?? "WP100"}
        />
      </label>
      <datalist id="register-work-packages">
        {workPackages.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </datalist>
      <small id="register-work-package-note" className={unknown ? "is-out" : "muted"}>
        {unknown ? "Not a work package in this project. The record will only show under the whole project." : found?.name}
      </small>
    </div>
  );
}
