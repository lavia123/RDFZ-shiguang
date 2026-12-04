import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Feedback } from "../../shared/types";
import { api, message } from "../api";

interface Props {
  active: boolean;
  isAdmin: boolean;
  displayName: string;
  notify: (msg: string) => void;
}

export function FeedbackPanel({
  active,
  isAdmin,
  displayName,
  notify,
}: Props) {
  const [text, setText] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [list, setList] = useState<Feedback[]>([]);

  const refresh = useCallback(async () => {
    if (!isAdmin) return;
    const data = await api<{ feedback: Feedback[] }>("/api/feedback");
    setList(data.feedback);
  }, [isAdmin]);

  useEffect(() => {
    if (!active || !isAdmin) return;
    void refresh().catch((err) => notify("反馈列表没打开：" + message(err)));
  }, [active, isAdmin, refresh, notify]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const body = text.trim();
    if (!body) {
      notify("请填写反馈内容");
      return;
    }
    setBusy(true);
    try {
      await api("/api/feedback", {
        method: "POST",
        json: {
          name: displayName,
          contact: contact.trim(),
          message: body,
        },
      });
      setText("");
      setContact("");
      notify("已收到，谢谢你的反馈！");
      if (isAdmin) await refresh();
    } catch (err) {
      notify(message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className={"panel" + (active ? " active" : "")}
      id="panel-feedback"
      aria-hidden={!active}
    >
      <div className="panel-head">
        <h1>意见反馈</h1>
        <p>
          登录后提交的反馈会保存在本站数据目录，老师可在此查看。可选填联系方式，方便我们回访。
        </p>
      </div>
      <form className="form-fields" onSubmit={(e) => void submit(e)}>
        <div>
          <label htmlFor="feedbackMessage">想告诉我们什么</label>
          <textarea
            id="feedbackMessage"
            rows={5}
            maxLength={1000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="功能建议、使用问题、想改进的地方…"
            required
          />
        </div>
        <div>
          <label htmlFor="feedbackContact">联系方式（选填）</label>
          <input
            id="feedbackContact"
            type="text"
            maxLength={80}
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="邮箱、班级微信群备注等"
          />
        </div>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "提交中…" : "提交反馈"}
        </button>
      </form>
      {isAdmin && (
        <div className="history-list" style={{ marginTop: 28 }}>
          <h2 style={{ fontFamily: "var(--font-display)", marginBottom: 12 }}>
            已收到的反馈
          </h2>
          {list.length === 0 ? (
            <p className="empty">还没有同学提交反馈</p>
          ) : (
            list.map((entry) => (
              <article key={entry.id} className="item-card">
                <div className="item-body">
                  <strong>
                    {entry.name || "同学"}
                    {entry.className ? ` · ${entry.className}` : ""}
                  </strong>
                  <p style={{ whiteSpace: "pre-wrap", margin: "8px 0" }}>
                    {entry.message}
                  </p>
                  <p className="hint">
                    {entry.contact ? `联系：${entry.contact} · ` : ""}
                    {new Date(entry.createdAt).toLocaleString()}
                    {entry.userId ? ` · ${entry.userId}` : ""}
                  </p>
                </div>
              </article>
            ))
          )}
        </div>
      )}
    </section>
  );
}
