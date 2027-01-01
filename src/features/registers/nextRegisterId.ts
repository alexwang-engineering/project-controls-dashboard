/** The next free number after the ones in use: R-001 and R-007 give R-008. */
export function nextRegisterId(ids: readonly string[], first: string): string {
  const numbered = ids.flatMap((id) => {
    const match = /^(.*-)(\d+)$/.exec(id);
    return match ? [{ prefix: match[1]!, digits: match[2]! }] : [];
  });
  const prefix = numbered.at(-1)?.prefix;
  if (prefix === undefined) return first;
  const same = numbered.filter((item) => item.prefix === prefix);
  const next = Math.max(...same.map(({ digits }) => Number(digits))) + 1;
  return prefix + String(next).padStart(Math.max(...same.map(({ digits }) => digits.length)), "0");
}
