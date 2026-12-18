import { useMemo, useState } from "react";
import { appUrl } from "../paths";
import type { Item, ViewLog } from "../../shared/types";
import { formatTime } from "../utils";
import { ZoomablePhoto } from "./PhotoLightbox";
import { api, message } from "../api";
import { unclaimedWeeksLabel } from "../../shared/aging";
export function StatusBadge({ item }: { item: Item }) {
  const claimed = item.status === "claimed";
  const withdrawn = item.status === "withdrawn";
  const archived = item.status === "archived";
  return (
    <div
      className={
        "badge " +
        (claimed
          ? "badge-claimed"
          : withdrawn || archived
            ? "badge-locked"
            : "badge-open")
      }
    >
      {claimed
        ? "已领取"
        : archived
          ? "已处理"
          : withdrawn
            ? "已撤下"
            : "待领取"}
    </div>
  );
}
function AgingBadge({ item }: { item: Item }) {
  if (item.status === "open" && item.exposureReduced) {
    return (
      <div className="badge badge-muted">
        {unclaimedWeeksLabel(item.createdAt)}
      </div>
    );
  }
  if (item.status === "archived") {
    return (
      <div className="badge badge-muted">
        {unclaimedWeeksLabel(item.createdAt)} · 用户端已撤下
      </div>
    );
  }
  return null;
}
export function ViewLogs({ logs }: { logs: ViewLog[] }) {
  if (!logs.length) return <div className="view-log-empty">没有历史查看记录</div>;
  return (
    <>
      {logs.map((log, index) => (
        <div className="view-log-item" key={log.viewerId + index}>
          <div>
            <strong>
              {[log.identity || "", log.name || "", log.idNo ? `（${log.idNo}）` : ""]
                .join(" ")
                .trim() || "未知"}
            </strong>
            {log.className ? ` · ${log.className}` : ""}
          </div>
          <div className="when">{formatTime(log.unlockedAt)} 查看过联系信息</div>
        </div>
      ))}
    </>
  );
}
export function ItemCard({
  item,
  onOpen,
}: {
  item: Item;
  onOpen: (id: string) => void;
}) {
  return (
    <article
      className={"item-card" + (item.status === "claimed" ? " claimed" : "")}
    >
      <ZoomablePhoto src={appUrl(item.image)} alt={item.description} />
      <button
        type="button"
        className={
          "item-body" + (item.exposureReduced ? " exposure-reduced" : "")
        }
        onClick={() => onOpen(item.id)}
      >
        <StatusBadge item={item} />
        {item.highValue && (
          <>
            {" "}
            <div className="badge badge-locked">高价值</div>
          </>
        )}
        {item.category ? (
          <>
            {" "}
            <div className="badge badge-category">{item.category}</div>
          </>
        ) : null}
        {item.exposureReduced ? (
          <>
            {" "}
            <AgingBadge item={item} />
          </>
        ) : null}
        <h3>{item.description}</h3>
        <div className="meta">
          {item.place}
          <br />
          {item.custody.label}
          <br />
          {formatTime(item.createdAt)}
        </div>
      </button>
    </article>
  );
}
interface HistoryProps {
  active: boolean;
  items: Item[];
  onEdit: (item: Item) => void;
  onDelete: (item: Item) => void;
}
export function HistoryPanel({ active, items, onEdit, onDelete }: HistoryProps) {
  return (
    <section className={"panel" + (active ? " active" : "")} id="panel-history">
      <div className="panel-head">
        <h1>我发布的</h1>
        <p>这里是你发过的招领。换一台电脑，只要还是这个账号，也能看到。</p>
      </div>
      <div className="toolbar">
        <span className="count" id="historyCount">
          共 {items.length} 条
        </span>
      </div>
      <div className="history-list" id="historyList">
        {items.map((item) => (
          <article className="history-card" key={item.id}>
            <ZoomablePhoto src={appUrl(item.image)} alt={item.description} />
            <div>
              <StatusBadge item={item} />
              {item.highValue && <div className="badge badge-locked">高价值</div>}
              <h3>{item.description}</h3>
              <div className="meta">
                {`${item.office} · ${item.place}`}
                <br />
                {formatTime(item.createdAt)}
              </div>
            </div>
            <div className="history-actions">
              <button
                type="button"
                className="btn btn-primary btn-edit"
                disabled={item.status !== "open"}
                onClick={() => onEdit(item)}
              >
                修改
              </button>
              <button
                type="button"
                className="btn btn-danger btn-del"
                disabled={item.status === "claimed"}
                onClick={() => onDelete(item)}
              >
                删除
              </button>
            </div>
          </article>
        ))}
      </div>
      <div className="empty" id="historyEmpty" hidden={items.length > 0}>
        你还没有发过招领。
      </div>
    </section>
  );
}
interface AdminProps {
  active: boolean;
  items: Item[];
  matchingBusy?: boolean;
  notify: (msg: string) => void;
  onOpen: (id: string) => void;
  onDelete: (item: Item) => void;
  onMarkHighValue: (item: Item, highValue: boolean) => void;
  onRefresh: () => Promise<void>;
  onRunMatching?: () => void;
}
export function AdminPanel({
  active,
  items,
  matchingBusy,
  notify,
  onOpen,
  onDelete,
  onMarkHighValue,
  onRefresh,
  onRunMatching,
}: AdminProps) {
  const [adminSearch, setAdminSearch] = useState("");
  const [batchMode, setBatchMode] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState(false);
  const q = adminSearch.trim().toLowerCase();
  const visible = items.filter((item) => {
    if (!q) return true;
    return [
      item.description,
      item.place,
      item.office,
      item.category,
      item.claim?.name || "",
      item.custody.label,
    ]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });
  const visibleIds = useMemo(() => visible.map((item) => item.id), [visible]);
  const allPicked =
    visibleIds.length > 0 && visibleIds.every((id) => picked.has(id));
  const selectedItems = visible.filter((item) => picked.has(item.id));

  function exitBatch() {
    setBatchMode(false);
    setPicked(new Set());
  }

  function togglePick(id: string) {
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function batchMarkHighValue() {
    if (!selectedItems.length || busy) return;
    const targets = selectedItems.filter((item) => !item.highValue);
    if (!targets.length) {
      notify("所选帖子已经是高价值");
      return;
    }
    if (!confirm(`将选中的 ${targets.length} 条标为高价值？`)) return;
    setBusy(true);
    let ok = 0;
    try {
      for (const item of targets) {
        await api(`/api/items/${encodeURIComponent(item.id)}/high-value`, {
          method: "POST",
          json: { highValue: true },
        });
        ok += 1;
      }
      exitBatch();
      await onRefresh();
      notify(`已标为高价值 ${ok} 条`);
    } catch (err) {
      await onRefresh();
      notify(
        ok ? `已标高价值 ${ok} 条，后续失败：${message(err)}` : message(err),
      );
    } finally {
      setBusy(false);
    }
  }

  async function batchDeliver() {
    if (!selectedItems.length || busy) return;
    const targets = selectedItems.filter((item) => item.status === "open");
    if (!targets.length) {
      notify("请选择待领取的帖子再确认交付");
      return;
    }
    const claimantUserId = window
      .prompt(
        `领走的同学账号（将应用到所选 ${targets.length} 条待领取帖子）`,
        "",
      )
      ?.trim();
    if (!claimantUserId) {
      notify("已取消：未填写同学账号");
      return;
    }
    if (
      !confirm(
        `确认把 ${targets.length} 条物品都交给账号「${claimantUserId}」？`,
      )
    )
      return;
    setBusy(true);
    let ok = 0;
    try {
      for (const item of targets) {
        await api(`/api/items/${encodeURIComponent(item.id)}/deliver`, {
          method: "POST",
          json: { claimantUserId, note: "批量确认交付" },
        });
        ok += 1;
      }
      exitBatch();
      await onRefresh();
      notify(`已确认交付 ${ok} 条`);
    } catch (err) {
      await onRefresh();
      notify(
        ok
          ? `已交付 ${ok} 条，后续失败：${message(err)}`
          : message(err),
      );
    } finally {
      setBusy(false);
    }
  }

  async function batchDelete() {
    if (!selectedItems.length || busy) return;
    if (
      !confirm(
        `确定删除选中的 ${selectedItems.length} 条帖子？删除后不可恢复。`,
      ) ||
      !confirm("再次确认：真的要批量删除吗？")
    )
      return;
    setBusy(true);
    let ok = 0;
    try {
      for (const item of selectedItems) {
        await api(`/api/items/${encodeURIComponent(item.id)}`, {
          method: "DELETE",
        });
        ok += 1;
      }
      exitBatch();
      await onRefresh();
      notify(`已删除 ${ok} 条`);
    } catch (err) {
      await onRefresh();
      notify(ok ? `已删除 ${ok} 条，后续失败：${message(err)}` : message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={"panel" + (active ? " active" : "")} id="panel-admin">
      <div className="panel-head">
        <h1>交给谁了</h1>
        <p>
          在这里登记交给了哪位同学。要填同学的账号，不能写成老师自己领走。逾期未认领会归档为「已处理」，仍可在此搜索。寻物配对默认每天北京时间
          14:00，也可手动开启 AI 配对。
        </p>
      </div>
      <div className="toolbar admin-toolbar">
        <label className="field admin-search">
          <span>后台搜索（含已处理）</span>
          <input
            type="search"
            id="adminSearch"
            placeholder="描述、分类、地点或领取人"
            value={adminSearch}
            onChange={(e) => setAdminSearch(e.currentTarget.value)}
          />
        </label>
        <span className="count" id="adminCount">
          共 {visible.length} 条 · 高价值{" "}
          {visible.filter((item) => item.highValue).length} · 已领取{" "}
          {visible.filter((item) => item.status === "claimed").length} · 已处理{" "}
          {visible.filter((item) => item.status === "archived").length}
        </span>
        <div className="admin-toolbar-actions">
          {onRunMatching ? (
            <button
              type="button"
              className="btn btn-primary"
              id="btnRunMatching"
              disabled={!!matchingBusy || busy}
              onClick={onRunMatching}
            >
              {matchingBusy ? "配对进行中…" : "手动开启 AI 配对"}
            </button>
          ) : null}
          {!batchMode ? (
            <button
              type="button"
              className="btn btn-ghost"
              id="btnAdminBatch"
              disabled={!visible.length || busy}
              onClick={() => {
                setBatchMode(true);
                setPicked(new Set());
              }}
            >
              批量管理
            </button>
          ) : (
            <div className="admin-batch-actions">
              <button
                type="button"
                className="btn btn-ghost"
                disabled={!visible.length || busy}
                onClick={() =>
                  setPicked(allPicked ? new Set() : new Set(visibleIds))
                }
              >
                {allPicked ? "取消全选" : "全选"}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={!picked.size || busy}
                onClick={() => void batchMarkHighValue()}
              >
                标为高价值
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!picked.size || busy}
                onClick={() => void batchDeliver()}
              >
                确认已交付
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={!picked.size || busy}
                onClick={() => void batchDelete()}
              >
                删除{picked.size ? `（${picked.size}）` : ""}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy}
                onClick={exitBatch}
              >
                取消
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="history-list" id="adminList">
        {visible.map((item) => {
          const checked = picked.has(item.id);
          return (
            <article
              className={
                "admin-card" + (batchMode && checked ? " selected" : "")
              }
              key={item.id}
              onClick={batchMode ? () => togglePick(item.id) : undefined}
              style={batchMode ? { cursor: "pointer" } : undefined}
            >
              {batchMode ? (
                <label
                  className="message-check admin-check"
                  onClick={(event) => event.stopPropagation()}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePick(item.id)}
                    aria-label="选择这条帖子"
                  />
                </label>
              ) : null}
              <ZoomablePhoto src={appUrl(item.image)} alt={item.description} />
              <div>
                <StatusBadge item={item} />{" "}
                {item.highValue && (
                  <div className="badge badge-locked">高价值</div>
                )}
                {item.category ? (
                  <div className="badge badge-category">{item.category}</div>
                ) : null}{" "}
                <AgingBadge item={item} />
                <h3>{item.description}</h3>
                <div className="meta">
                  {`${item.office} · ${item.place}`}
                  <br />
                  {item.custody.label}
                  <br />
                  {item.claim
                    ? `领取人：${item.claim.name} · ${item.claim.className} · ${item.claim.claimLabel}`
                    : "尚未交付"}
                  <br />
                  {formatTime(item.createdAt)}
                </div>
              </div>
              <div className="view-log-col">
                <div className="col-title">
                  交付留痕（{item.claimLog.length}）
                </div>
                {item.claimLog.length === 0 ? (
                  <div className="view-log-empty">还没有交付记录</div>
                ) : (
                  item.claimLog.map((entry, index) => (
                    <div className="view-log-item" key={entry.at + index}>
                      {entry.name || "未记录姓名"} ·{" "}
                      {entry.active ? "有效" : "已更正"}
                    </div>
                  ))
                )}
              </div>
              {!batchMode ? (
                <div className="history-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-mark-high"
                    onClick={() => onMarkHighValue(item, !item.highValue)}
                  >
                    {item.highValue ? "撤销高价值" : "标为高价值"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-view"
                    onClick={() => onOpen(item.id)}
                  >
                    查看交付
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-adel"
                    onClick={() => onDelete(item)}
                  >
                    删除
                  </button>
                </div>
              ) : (
                <div className="history-actions muted">点选后可批量处理</div>
              )}
            </article>
          );
        })}
      </div>
      <div className="empty" id="adminEmpty" hidden={visible.length > 0}>
        {q ? "没有符合搜索条件的记录。" : "当前没有帖子。"}
      </div>
    </section>
  );
}
