"use client";
import { useState, type FormEvent } from "react";
import { Button, Feedback } from "./PlatformUI";

export default function NativeAuthForm({
  signup = false,
}: {
  signup?: boolean;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        `/api/account/${signup ? "register" : "login"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, nickname }),
        },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      window.location.assign("/station");
    } catch (error) {
      setError(error instanceof Error ? error.message : "연결을 확인해주세요.");
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      className="astra-platform stack"
      style={{ marginBottom: 24 }}
    >
      {signup && (
        <label className="platform-field">
          닉네임
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            minLength={2}
            maxLength={24}
            required
            autoComplete="nickname"
            placeholder="우주에서 불릴 이름"
          />
        </label>
      )}
      <label className="platform-field">
        이메일
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
          maxLength={200}
          placeholder="you@example.com"
        />
      </label>
      <label className="platform-field">
        비밀번호
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={10}
          maxLength={128}
          required
          autoComplete={signup ? "new-password" : "current-password"}
          placeholder="10자 이상"
        />
      </label>
      <Feedback error={error} />
      <Button type="submit" disabled={busy}>
        {busy
          ? "연결하고 있어요…"
          : signup
            ? "ASTRA 계정 만들기 · 300P 받기"
            : "웹 계정으로 로그인"}
      </Button>
      <p className="muted">
        Discord 계정 없이도 펫, 퀘스트, 외주·홍보·친목 공간을 이용할 수 있어요.
      </p>
    </form>
  );
}
