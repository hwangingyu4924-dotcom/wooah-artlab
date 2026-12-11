export function normalizeSessionNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }

  const text = String(value ?? "").trim();
  if (!/^\d+$/.test(text)) return null;

  const number = Number(text);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

export function queryValue(value: string | string[] | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}
