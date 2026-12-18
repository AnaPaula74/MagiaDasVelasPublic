export function parseDecimalInput(value: unknown) {
  if (typeof value !== "string") {
    return value;
  }

  const trimmed = value.trim();

  if (!trimmed) {
    return value;
  }

  const normalized = trimmed
    .replace(/[R$\s]/g, "")
    .replace(/\.(?=\d{3}(?:\D|$))/g, "")
    .replace(",", ".");

  return Number(normalized);
}

export function parseOptionalDecimalInput(value: unknown) {
  if (typeof value === "string" && !value.trim()) {
    return undefined;
  }

  return parseDecimalInput(value);
}
