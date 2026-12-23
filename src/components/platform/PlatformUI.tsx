"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type ButtonHTMLAttributes,
} from "react";
import "./platform.css";

export const DESTINATIONS = [
  { href: "/station", label: "우주 정거장", icon: "◉" },
  { href: "/pets", label: "루미의 방", icon: "✦" },
  { href: "/hub", label: "커뮤니티 허브", icon: "⌘" },
  { href: "/quests", label: "일일 퀘스트", icon: "☑" },
  { href: "/explore", label: "공동 탐험", icon: "⌁" },
  { href: "/assistant", label: "AI 관제사", icon: "✳" },
  { href: "/community", label: "사람과 이야기", icon: "☄" },
  { href: "/games", label: "별빛 추리", icon: "◈" },
] as const;
export function PlatformNav() {
  const pathname = usePathname();
  return (
    <nav className="astra-platform platform-nav" aria-label="플랫폼 탐색">
      {DESTINATIONS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={
            pathname === item.href || pathname.startsWith(`${item.href}/`)
              ? "page"
              : undefined
          }
        >
          <span>{item.icon}</span>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
export function Shell({
  children,
  eyebrow,
  title,
  description,
  aside,
}: {
  children: ReactNode;
  eyebrow: string;
  title: string;
  description: string;
  aside?: ReactNode;
}) {
  return (
    <div className="astra-platform platform-shell">
      <header className="platform-heading">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="lead">{description}</p>
        </div>
        {aside}
      </header>
      {children}
    </div>
  );
}
export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={`panel ${className}`}>{children}</section>;
}
export function Button({
  children,
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "quiet" | "danger";
}) {
  return (
    <button
      {...props}
      className={`platform-button ${variant} ${props.className ?? ""}`}
    >
      {children}
    </button>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty-state">{children}</div>;
}
export function LoginPrompt() {
  return (
    <div className="login-prompt">
      <span>Discord 없이, ASTRA 계정 하나로 모든 항해를 시작해요.</span>
      <Link className="platform-link" href="/auth/signup">
        무료 회원가입 · 300P 받기 ↗
      </Link>
    </div>
  );
}
export function SectionHeading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
export function Feedback({
  message,
  error,
  busy,
}: {
  message?: string;
  error?: string;
  busy?: boolean;
}) {
  return (
    <div aria-live="polite" className="feedback">
      {busy && <p className="muted">신호를 보내고 있어요…</p>}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {message && <p className="success">{message}</p>}
    </div>
  );
}
export function useResource<T>(url: string, initial: T) {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const generation = useRef(0);
  const refresh = useCallback(async () => {
    const request = ++generation.current;
    try {
      const response = await fetch(url, { cache: "no-store" });
      const payload = await response.json();
      if (request !== generation.current) return;
      if (!response.ok) throw new Error(payload.error ?? "불러오지 못했어요.");
      setData(payload);
      setError("");
    } catch (error) {
      if (request !== generation.current) return;
      setError(error instanceof Error ? error.message : "연결을 확인해주세요.");
    } finally {
      if (request === generation.current) setLoading(false);
    }
  }, [url]);
  useEffect(() => {
    void refresh();
    return () => {
      generation.current++;
    };
  }, [refresh]);
  return { data, setData, loading, error, refresh };
}
export function useAction(refresh?: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const locked = useRef(false);
  const pending = useRef<{ url: string; input: string; key: string } | null>(
    null,
  );
  async function run<T = Record<string, unknown>>(
    url: string,
    input: Record<string, unknown>,
  ): Promise<T | null> {
    if (locked.current) return null;
    locked.current = true;
    const signature = JSON.stringify(input);
    if (
      !pending.current ||
      pending.current.url !== url ||
      pending.current.input !== signature
    ) {
      pending.current = { url, input: signature, key: crypto.randomUUID() };
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...input,
          requestKey: input.requestKey ?? pending.current.key,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        pending.current = null;
        throw new Error(result.error ?? "처리하지 못했어요.");
      }
      pending.current = null;
      setMessage(result.message ?? "완료했어요.");
      if (refresh) await refresh();
      return result as T;
    } catch (error) {
      setError(error instanceof Error ? error.message : "연결을 확인해주세요.");
      return null;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  return { busy, message, error, run, setMessage, setError };
}
export const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "short",
    day: "numeric",
  });
