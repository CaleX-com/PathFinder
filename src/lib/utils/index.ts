/** Formats a deadline timestamp for display with timezone */
export function formatDeadline(
  deadline: Date | null,
  timezone: string | null
): string {
  if (!deadline) return "No deadline specified";
  const tz = timezone ?? "UTC";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: tz,
  }).format(deadline) + ` (${tz})`;
}

/** Returns true if deadline is within 7 days */
export function isClosingSoon(deadline: Date | null): boolean {
  if (!deadline) return false;
  const diff = deadline.getTime() - Date.now();
  return diff > 0 && diff <= 7 * 24 * 60 * 60 * 1000;
}

/** Generates a URL-safe slug from a title */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/** Clamps a number between min and max */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
