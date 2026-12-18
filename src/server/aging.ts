import type { Config } from "./config.js";
import type { FileStore } from "./storage.js";
import { normalizeRecord } from "./records.js";
import {
  shouldArchiveOpenItem,
  shouldReduceExposure,
} from "../shared/aging.js";
import { notifyAdminsItemCleanup } from "./inbox.js";

export type AgingNotify = {
  dataDir: string;
  config: Config;
};

/** 将超过一个月仍无人认领的开放帖归档为「已处理」。 */
export async function archiveStaleOpenItems(
  store: FileStore,
  now = Date.now(),
  notify?: AgingNotify,
): Promise<number> {
  const records = await store.list();
  let count = 0;
  for (const record of records) {
    const row = normalizeRecord(record).item;
    if (row.status !== "open") continue;
    if (!shouldArchiveOpenItem(row.created_at, now)) continue;
    const id = row.id;
    const description = row.description;
    const createdAt = row.created_at;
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
    if (notify) {
      await notifyAdminsItemCleanup(
        notify.dataDir,
        notify.config,
        {
          id,
          description,
          createdAt,
          phase: "archive",
        },
        now,
      );
    }
  }
  return count;
}

/** 两周降曝光提醒 + 一月归档；定时与列表读取时都会跑。 */
export async function runAgingPass(
  store: FileStore,
  now = Date.now(),
  notify?: AgingNotify,
): Promise<{ archived: number; exposureNotices: number }> {
  let exposureNotices = 0;
  if (notify) {
    const records = await store.list();
    for (const record of records) {
      const row = normalizeRecord(record).item;
      if (row.status !== "open") continue;
      if (!shouldReduceExposure(row.created_at, now)) continue;
      if (shouldArchiveOpenItem(row.created_at, now)) continue;
      exposureNotices += await notifyAdminsItemCleanup(
        notify.dataDir,
        notify.config,
        {
          id: row.id,
          description: row.description,
          createdAt: row.created_at,
          phase: "exposure",
        },
        now,
      );
    }
  }
  const archived = await archiveStaleOpenItems(store, now, notify);
  return { archived, exposureNotices };
}

export function startAgingScheduler(
  store: FileStore,
  notify?: AgingNotify,
  options?: { intervalMs?: number; now?: () => Date },
) {
  const intervalMs = options?.intervalMs ?? 60 * 60 * 1000;
  let timer: ReturnType<typeof setInterval> | undefined;
  let current = Promise.resolve({ archived: 0, exposureNotices: 0 });
  const run = () => {
    current = current
      .catch(() => ({ archived: 0, exposureNotices: 0 }))
      .then(() =>
        runAgingPass(
          store,
          (options?.now?.() ?? new Date()).getTime(),
          notify,
        ),
      );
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
