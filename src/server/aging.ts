import type { FileStore } from "./storage.js";
import { normalizeRecord } from "./records.js";
import { shouldArchiveOpenItem } from "../shared/aging.js";

/** 将超过一个月仍无人认领的开放帖归档为「已处理」。 */
export async function archiveStaleOpenItems(
  store: FileStore,
  now = Date.now(),
): Promise<number> {
  const records = await store.list();
  let count = 0;
  for (const record of records) {
    const row = normalizeRecord(record).item;
    if (row.status !== "open") continue;
    if (!shouldArchiveOpenItem(row.created_at, now)) continue;
    const id = row.id;
    await store.mutate(id, (current) => {
      if (!current) return current;
      const next = normalizeRecord(current);
      if (next.item.status !== "open") return next;
      if (!shouldArchiveOpenItem(next.item.created_at, now)) return next;
      next.item.status = "archived";
      next.item.archived_at = new Date(now).toISOString();
      next.item.archive_reason = "逾期未认领自动归档";
      return next;
    });
    count += 1;
  }
  return count;
}

export function startAgingScheduler(
  store: FileStore,
  options?: { intervalMs?: number; now?: () => Date },
) {
  const intervalMs = options?.intervalMs ?? 60 * 60 * 1000;
  let timer: ReturnType<typeof setInterval> | undefined;
  let current = Promise.resolve(0);
  const run = () => {
    current = current
      .catch(() => 0)
      .then(() => archiveStaleOpenItems(store, (options?.now?.() ?? new Date()).getTime()));
    return current;
  };
  return {
    start() {
      void run();
      timer = setInterval(() => void run(), intervalMs);
    },
    async stop() {
      if (timer) clearInterval(timer);
      timer = undefined;
      await current.catch(() => {});
    },
    runNow: () => run(),
  };
}
