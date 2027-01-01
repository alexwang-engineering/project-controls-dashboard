import { useId } from "react";

/** A text box that offers the values already used in the register, so one person is not spelt two ways. */
export function KnownValuesField({
  label,
  name,
  values,
  defaultValue,
  required = false,
}: {
  label: string;
  name: string;
  values: readonly (string | undefined)[];
  defaultValue: string;
  required?: boolean;
}) {
  const listId = useId();
  const known = [...new Set(values)].filter((value): value is string => Boolean(value)).sort();
  return (
    <label>
      {label}
      <input name={name} required={required} defaultValue={defaultValue} list={listId} autoComplete="off" />
      <datalist id={listId}>
        {known.map((value) => <option key={value} value={value} />)}
      </datalist>
    </label>
  );
}
