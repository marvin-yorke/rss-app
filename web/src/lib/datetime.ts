/**
 * Locale-aware date/time formatting helpers.
 *
 * We intentionally do NOT hardcode a locale. Passing `undefined` makes the
 * browser use the user's preferred locale (usually derived from system/browser
 * language settings).
 */

export function formatLocalDate(value: string | number | Date): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ""

  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date)
}

export function formatLocalDateTime(value: string | number | Date): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ""

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date)
}


