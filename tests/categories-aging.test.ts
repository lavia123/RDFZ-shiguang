import { describe, expect, it } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { classifyCategoryByRules } from "../src/shared/categories.js";
import {
  ARCHIVE_AFTER_MS,
  EXPOSURE_REDUCE_MS,
  shouldArchiveOpenItem,
  shouldReduceExposure,
  unclaimedWeeksLabel,
} from "../src/shared/aging.js";
import { FileStore } from "../src/server/storage.js";
import { archiveStaleOpenItems } from "../src/server/aging.js";
import type { ItemRecord } from "../src/shared/types.js";

describe("item categories", () => {
  it("classifies common campus items by rules", () => {
    expect(classifyCategoryByRules("蓝色校园卡")).toBe("饭卡证件");
    expect(classifyCategoryByRules("黑色蓝牙耳机")).toBe("电子产品");
    expect(classifyCategoryByRules("灰色校服外套")).toBe("服饰");
    expect(classifyCategoryByRules("数学课本")).toBe("学习用品");
    expect(classifyCategoryByRules("银色保温杯")).toBe("日常用品");
    expect(classifyCategoryByRules("奇怪的东西")).toBe("其他");
  });
});

describe("item aging", () => {
  it("reduces exposure after two weeks and archives after one month", () => {
    const now = Date.parse("2026-12-04T00:00:00.000Z");
    const fresh = new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString();
    const twoWeeks = new Date(now - EXPOSURE_REDUCE_MS).toISOString();
    const month = new Date(now - ARCHIVE_AFTER_MS).toISOString();
    expect(shouldReduceExposure(fresh, now)).toBe(false);
    expect(shouldReduceExposure(twoWeeks, now)).toBe(true);
    expect(shouldArchiveOpenItem(twoWeeks, now)).toBe(false);
    expect(shouldArchiveOpenItem(month, now)).toBe(true);
    expect(unclaimedWeeksLabel(twoWeeks, now)).toBe("已超过2周无人认领");
    expect(unclaimedWeeksLabel(month, now)).toBe("已超过4周无人认领");
  });

  it("archives stale open items in the store", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "shiguang-aging-"));
    const store = await new FileStore(root).acquire();
    const now = Date.parse("2026-12-04T12:00:00.000Z");
    const stale = new Date(now - ARCHIVE_AFTER_MS - 1000).toISOString();
    const record: ItemRecord = {
      item: {
        id: "item_stale",
        owner_id: "stu_1",
        description: "旧雨伞",
        office: "逸夫楼316",
        place: "操场",
        contact: "",
        contact_type: "",
        contact_value: "",
        image: "/uploads/a.png",
        created_at: stale,
        status: "open",
        claim: null,
        verified: null,
      },
      viewLogs: [],
    };
    await store.mutate("item_stale", () => record);
    const count = await archiveStaleOpenItems(store, now);
    expect(count).toBe(1);
    const saved = await store.read("item_stale");
    expect(saved?.item.status).toBe("archived");
    expect(saved?.item.archive_reason).toContain("逾期");
    await store.close();
    await rm(root, { recursive: true, force: true });
  });
});
