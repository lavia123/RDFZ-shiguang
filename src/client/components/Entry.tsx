import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  Bell,
  ClipboardList,
  GraduationCap,
  KeyRound,
  MapPin,
} from "lucide-react";
import loginArtwork from "../assets/login-campus.png";
import "../styles/login.css";
import type { SessionView } from "../../shared/identity";
import { api, message } from "../api";
import { LOCAL_ADMIN_HINT, LOCAL_TRIAL_HINTS } from "../test-actors";

interface Props {
  open: boolean;
  session: SessionView;
  onClose: () => void;
  onChanged: () => Promise<void>;
}

type LoginMode = "student" | "admin";

export function LoginRequired({ open, session, onClose, onChanged }: Props) {
  const [mode, setMode] = useState<LoginMode>("student");
  const [name, setName] = useState("");
  const [className, setClassName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const local = session.provenance === "test";
  const adminForm = mode === "admin";

  function switchMode(next: LoginMode) {
    setMode(next);
    setName("");
    setClassName("");
    setPassword("");
    setError("");
  }

  async function loginLocal(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await api(local ? "/api/development/login" : "/api/admin/login", {
        method: "POST",
        json:
          mode === "admin"
            ? { password, kind: "admin" }
            : {
                name: name.trim(),
                className: className.trim(),
                password,
                kind: "student",
              },
      });
      await onChanged();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  async function logoutLocal() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await api(local ? "/api/development/session" : "/api/admin/session", {
        method: "DELETE",
      });
      await onChanged();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  async function loginPlatform() {
    try {
      if (session.adminSession) {
        await api("/api/admin/session", { method: "DELETE" });
        await onChanged();
      }
      if (!window.frameElement) throw new Error("请从学校平台课件页面打开");
      window.frameElement.dispatchEvent(
        new CustomEvent("rdfz:lesson-identity"),
      );
      onClose();
    } catch (err) {
      setError(message(err));
    }
  }

  if (!open) return null;

  return (
    <div
      className="login-modal login-modal-gate"
      id="loginModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loginTitle"
    >
      <div className="login-gate-shell">
        <div className="login-gate-header">
          <div className="login-gate-brand">
            <svg
              className="login-gate-mark"
              viewBox="0 0 40 40"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M26.5 7A14.5 14.5 0 1 1 10 9"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <path
                d="m7 4 4 5 6-1M20 12v9l7 4"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="26.6" cy="7" r="2.85" fill="#d96b55" />
            </svg>
            <span>拾光驿站</span>
          </div>
          <p className="login-gate-subtitle">校园 AI 失物招领</p>
        </div>
        <div className="login-gate-main">
          <section className="login-gate-copy" aria-labelledby="loginHeroTitle">
            <h1 className="login-gate-title" id="loginHeroTitle">
              让失去的，
              <br />
              <span>
                重新相遇<span className="login-gate-period">。</span>
              </span>
            </h1>
            <p className="login-gate-summary">
              拍照识物<span>·</span>AI 双向匹配
            </p>
          </section>
          <div className="login-gate-art">
            <img
              src={loginArtwork}
              alt="同学在操场捡到水杯并拍照，另一位同学在图书馆通过手机找到匹配的失物。"
              width="1860"
              height="846"
            />
          </div>
          <ul className="login-gate-features" aria-label="项目亮点">
            <li>
              <ClipboardList aria-hidden="true" />
              登记一次
            </li>
            <li>
              <Bell aria-hidden="true" />
              匹配通知
            </li>
            <li>
              <MapPin aria-hidden="true" />
              站点可查
            </li>
          </ul>
          <div className="login-card">
            <h2 className="login-gate-panel-title" id="loginTitle">
              {adminForm ? "管理员登录" : "登录拾光驿站"}
            </h2>
            {local || adminForm ? (
              <form className="login-form" onSubmit={(e) => void loginLocal(e)}>
                {mode === "student" ? (
                  <>
                    <label>
                      姓名
                      <input
                        id="loginName"
                        value={name}
                        autoComplete="username"
                        onChange={(e) => setName(e.currentTarget.value)}
                        placeholder={`例如：${LOCAL_TRIAL_HINTS[0].name}`}
                        required
                        autoFocus
                      />
                    </label>
                    <label>
                      班级
                      <input
                        id="loginClass"
                        value={className}
                        onChange={(e) => setClassName(e.currentTarget.value)}
                        placeholder={`例如：${LOCAL_TRIAL_HINTS[0].className}`}
                        required
                      />
                    </label>
                  </>
                ) : null}
                <label>
                  密码
                  <input
                    id="loginPassword"
                    type="password"
                    value={password}
                    autoComplete="current-password"
                    onChange={(e) => setPassword(e.currentTarget.value)}
                    placeholder="请输入密码"
                    required
                    autoFocus={mode === "admin"}
                  />
                </label>
                {error ? (
                  <p className="login-error" role="alert">
                    {error}
                  </p>
                ) : null}
                <button
                  type="submit"
                  className="btn btn-primary"
                  id="btnDoLogin"
                  disabled={busy}
                >
                  {busy ? "正在登录…" : "登录"}
                </button>
                <p className="login-switch">
                  {mode === "student" ? (
                    <button
                      type="button"
                      className="btn-text-link"
                      onClick={() => switchMode("admin")}
                    >
                      管理员登录
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-text-link"
                      onClick={() => switchMode("student")}
                    >
                      返回用户登录
                    </button>
                  )}
                </p>
                {(local && session.kind !== "guest") || session.adminSession ? (
                  <p>
                    <button
                      type="button"
                      className="btn"
                      disabled={busy}
                      onClick={() => void logoutLocal()}
                    >
                      {local ? "退出测试身份" : "退出管理员登录"}
                    </button>
                  </p>
                ) : null}
                {local && (
                  <p className="hint login-hints">
                    {mode === "admin"
                      ? `试用默认密码 ${LOCAL_ADMIN_HINT.defaultPassword}`
                      : `试用：${LOCAL_TRIAL_HINTS.map(
                          (row) =>
                            `${row.name}/${row.className}（${row.defaultPassword}）`,
                        ).join("；")}`}
                  </p>
                )}
              </form>
            ) : (
              <>
                {session.platformLogin !== "ready" && (
                  <p className="login-gate-unavailable" role="status">
                    请从学校平台的课件入口打开。
                  </p>
                )}
                {error && (
                  <p className="login-error" role="alert">
                    {error}
                  </p>
                )}
                {session.platformLogin === "ready" && (
                  <button
                    type="button"
                    className="login-student-button"
                    onClick={() => void loginPlatform()}
                  >
                    <span>
                      <GraduationCap aria-hidden="true" />
                      使用学生身份登录
                    </span>
                    <ArrowRight aria-hidden="true" />
                  </button>
                )}
                <div className="login-gate-admin-area">
                  <button
                    type="button"
                    className="login-admin-button"
                    onClick={() => switchMode("admin")}
                  >
                    <span>
                      <KeyRound aria-hidden="true" />
                      管理员登录
                    </span>
                    <ArrowRight aria-hidden="true" />
                  </button>
                </div>
                {session.adminSession && (
                  <button
                    type="button"
                    className="btn login-gate-back"
                    disabled={busy}
                    onClick={() => void logoutLocal()}
                  >
                    退出管理员登录
                  </button>
                )}
              </>
            )}
            {session.kind !== "guest" && (
              <button
                type="button"
                className="btn login-gate-back"
                id="btnCloseLogin"
                disabled={busy}
                onClick={onClose}
              >
                返回
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
