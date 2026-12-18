import { useCallback, useEffect, useMemo, useState } from "react";
import { api, message } from "../api";
import type { MatchMessageView } from "../../shared/messages";
import { appUrl } from "../paths";
import { ZoomablePhoto } from "./PhotoLightbox";

interface Props {
  active: boolean;
  notify: (msg: string) => void;
  isAdmin?: boolean;
  onOpenItem?: (itemId: string) => void;
  onUnreadChange?: () => void;
}

function titleOf(msg: MatchMessageView, isAdmin: boolean) {
  if (msg.kind === "claim_dispute")
    return msg.title || msg.option || "同学联系管理员";
  if (msg.kind === "high_value_alert")
    return msg.title || "可能的高价值物品";
  if (msg.kind === "cleanup_alert")
    return msg.title || "逾期清理提醒";
  return isAdmin ? "配对提醒" : "可能是你要找的物品";
}

function isActiveUnread(msg: MatchMessageView) {
  return !msg.read && !msg.dismissed && !msg.stale;
}

export function MessagesPanel({
  active,
  notify,
  isAdmin,
  onOpenItem,
  onUnreadChange,
}: Props) {
  const [messages, setMessages] = useState<MatchMessageView[]>([]);
  const [unread, setUnread] = useState(0);
  const [selected, setSelected] = useState<MatchMessageView | null>(null);
  const [batchMode, setBatchMode] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const data = await api<{ messages: MatchMessageView[]; unread: number }>(
      "/api/messages",
    );
    setMessages(data.messages);
    setUnread(data.unread);
    onUnreadChange?.();
  }, [onUnreadChange]);

  useEffect(() => {
    if (!active) return;
    void refresh().catch((err) => notify("加载消息失败：" + message(err)));
  }, [active, refresh, notify]);

  useEffect(() => {
    if (!active) {
      setBatchMode(false);
      setPicked(new Set());
      setSelected(null);
    }
  }, [active]);

  const allIds = useMemo(() => messages.map((m) => m.id), [messages]);
  const allPicked =
    allIds.length > 0 && allIds.every((id) => picked.has(id));

  async function open(msg: MatchMessageView) {
    if (batchMode) {
      setPicked((current) => {
        const next = new Set(current);
        if (next.has(msg.id)) next.delete(msg.id);
        else next.add(msg.id);
        return next;
      });
      return;
    }
    setSelected(msg);
    if (!msg.read) {
      try {
        const data = await api<{ message: MatchMessageView }>(
          `/api/messages/${msg.id}/read`,
          { method: "POST", json: {} },
        );
        setSelected(data.message);
        await refresh();
      } catch (err) {
        notify(message(err));
      }
    }
  }

  async function dismiss(msg: MatchMessageView) {
    try {
      await api(`/api/messages/${msg.id}/dismiss`, {
        method: "POST",
        json: {},
      });
      setSelected(null);
      await refresh();
      notify(
        msg.kind === "match"
          ? "已标记为不是我的，相同版本不再提醒"
          : "已忽略这条消息",
      );
    } catch (err) {
      notify(message(err));
    }
  }

  function goItem(msg: MatchMessageView) {
    if (!msg.itemId || !onOpenItem) return;
    setSelected(null);
    onOpenItem(msg.itemId);
  }

  function exitBatch() {
    setBatchMode(false);
    setPicked(new Set());
  }

  function toggleAll() {
    setPicked(allPicked ? new Set() : new Set(allIds));
  }

  async function deletePicked() {
    if (!picked.size || busy) return;
    if (!confirm(`确定删除选中的 ${picked.size} 条消息？删除后不可恢复。`))
      return;
    setBusy(true);
    try {
      const data = await api<{ deleted: number }>("/api/messages/batch-delete", {
        method: "POST",
        json: { ids: [...picked] },
      });
      exitBatch();
      await refresh();
      notify(data.deleted ? `已删除 ${data.deleted} 条消息` : "没有可删除的消息");
    } catch (err) {
      notify(message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className={"panel" + (active ? " active" : "")}
      id="panel-messages"
    >
      <div className="panel-head messages-head">
        <div className="messages-head-row">
          <h1>消息{unread ? `（${unread} 未读）` : ""}</h1>
          {!batchMode ? (
            <button
              type="button"
              className="btn btn-ghost messages-batch-btn"
              disabled={!messages.length}
              onClick={() => {
                setSelected(null);
                setBatchMode(true);
                setPicked(new Set());
              }}
            >
              批量选择
            </button>
          ) : (
            <div className="messages-batch-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={toggleAll}
                disabled={!messages.length || busy}
              >
                {allPicked ? "取消全选" : "全选"}
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={!picked.size || busy}
                onClick={() => void deletePicked()}
              >
                {busy ? "删除中…" : `删除${picked.size ? `（${picked.size}）` : ""}`}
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
        <p>
          {batchMode
            ? "点选消息后可批量删除。未读消息排在前面，读过的会沉到底部。"
            : isAdmin
              ? "这里有同学的联系申请，以及系统提示的可能高价值招领。点开后可跳到招领详情。"
              : "这里只给你自己看。出现的是可能相关的招领，不代表一定是你的，也不会自动领走。"}
        </p>
      </div>
      <div className="messages-grid">
        {messages.length === 0 && (
          <p className="muted messages-empty">
            {isAdmin
              ? "还没有消息。"
              : "还没有消息。发出寻物并等到配对后，会出现在这里。"}
          </p>
        )}
        {messages.map((msg) => {
          const checked = picked.has(msg.id);
          const unreadCard = isActiveUnread(msg);
          return (
            <article
              key={msg.id}
              className={
                "item-card message-card" +
                (unreadCard ? " unread" : " read") +
                (batchMode && checked ? " selected" : "")
              }
              style={{ cursor: "pointer" }}
              onClick={() => void open(msg)}
            >
              {batchMode ? (
                <label
                  className="message-check"
                  onClick={(event) => event.stopPropagation()}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      setPicked((current) => {
                        const next = new Set(current);
                        if (next.has(msg.id)) next.delete(msg.id);
                        else next.add(msg.id);
                        return next;
                      });
                    }}
                    aria-label="选择这条消息"
                  />
                </label>
              ) : null}
              {msg.itemImage ? (
                <ZoomablePhoto
                  src={appUrl(msg.itemImage)}
                  alt=""
                  className="thumb"
                />
              ) : (
                <div className="message-card-placeholder" aria-hidden="true" />
              )}
              <div className="item-main">
                <h3>{titleOf(msg, !!isAdmin)}</h3>
                <p>{msg.itemDescription || msg.reason}</p>
                <p className="muted">
                  {msg.stale
                    ? `已失效：${msg.staleReason}`
                    : msg.dismissed
                      ? "已忽略"
                      : msg.option || msg.reason}
                </p>
              </div>
            </article>
          );
        })}
      </div>
      {selected && !batchMode && (
        <div
          className="login-modal"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelected(null)}
        >
          <div
            className="login-card"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 480 }}
          >
            <h3>{titleOf(selected, !!isAdmin)}</h3>
            {selected.option ? (
              <p style={{ margin: "12px 0", fontWeight: 600 }}>
                {selected.option}
              </p>
            ) : null}
            <p style={{ margin: "12px 0" }}>
              {selected.itemDescription || selected.reason}
            </p>
            <p className="muted">{selected.reason}</p>
            {selected.fromName ? (
              <p className="muted" style={{ marginTop: 8 }}>
                来自：{selected.fromName}
                {selected.fromClassName ? ` · ${selected.fromClassName}` : ""}
              </p>
            ) : null}
            {selected.itemPlace || selected.itemOffice ? (
              <p className="muted" style={{ marginTop: 8 }}>
                {[selected.itemPlace, selected.itemOffice]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ) : null}
            {selected.itemImage ? (
              <ZoomablePhoto
                src={appUrl(selected.itemImage)}
                alt=""
                className="message-photo"
              />
            ) : null}
            {selected.stale ? (
              <p className="muted" style={{ marginTop: 12 }}>
                {selected.staleReason}。不能继续当作有效领取入口。
              </p>
            ) : selected.kind === "high_value_alert" ||
              selected.kind === "claim_dispute" ? (
              <p className="muted" style={{ marginTop: 12 }}>
                可打开招领详情核对处理。
              </p>
            ) : (
              <p className="muted" style={{ marginTop: 12 }}>
                请到招领列表核对详情。匹配不会自动完成领取。
              </p>
            )}
            <div
              style={{
                display: "flex",
                gap: 8,
                marginTop: 16,
                justifyContent: "flex-end",
                flexWrap: "wrap",
              }}
            >
              {!selected.stale && !selected.dismissed && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => void dismiss(selected)}
                >
                  {selected.kind === "match" ? "不是我的" : "忽略"}
                </button>
              )}
              {selected.itemId && onOpenItem ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => goItem(selected)}
                >
                  打开招领
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setSelected(null)}
                >
                  关闭
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
