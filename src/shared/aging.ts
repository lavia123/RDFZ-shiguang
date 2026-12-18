/** 开放招领超过此时长：公开列表降低曝光。 */
export const EXPOSURE_REDUCE_MS = 14 * 24 * 60 * 60 * 1000;
/** 开放招领超过此时长：公开撤下并归档为「已处理」。 */
export const ARCHIVE_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function itemAgeMs(createdAt: string, now = Date.now()): number {
  const created = Date.parse(createdAt);
  if (!Number.isFinite(created)) return 0;
  return Math.max(0, now - created);
}

/** 已无人认领的整周数（至少 0）。 */
export function unclaimedWeeks(createdAt: string, now = Date.now()): number {
  return Math.floor(itemAgeMs(createdAt, now) / WEEK_MS);
}

export function unclaimedWeeksLabel(
  createdAt: string,
  now = Date.now(),
): string {
  const weeks = Math.max(1, unclaimedWeeks(createdAt, now));
  return `已超过${weeks}周无人认领`;
}

export function shouldReduceExposure(
  createdAt: string,
  now = Date.now(),
): boolean {
  return itemAgeMs(createdAt, now) >= EXPOSURE_REDUCE_MS;
}

export function shouldArchiveOpenItem(
  createdAt: string,
  now = Date.now(),
): boolean {
  return itemAgeMs(createdAt, now) >= ARCHIVE_AFTER_MS;
}
