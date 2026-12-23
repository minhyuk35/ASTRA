"use client";
import Link from "next/link";
import { useState } from "react";
import { AI_MODES } from "@/lib/ai-catalog";
import {
  Button,
  Feedback,
  Panel,
  SectionHeading,
  Shell,
  useAction,
} from "@/components/platform/PlatformUI";
type Result = {
  text: string;
  sources: { title: string; href: string }[];
  engine: string;
  reason: string;
  cached: boolean;
};
export default function AssistantPage() {
  const [mode, setMode] = useState<string>("guide");
  const [prompt, setPrompt] = useState<string>(AI_MODES[0].prompt);
  const [result, setResult] = useState<Result | null>(null);
  const action = useAction();
  const selected = AI_MODES.find((m) => m.key === mode)!;
  return (
    <Shell
      eyebrow="ASTRA AI · YOUR MISSION CONTROL"
      title="생각의 다음 칸을 함께 채워요."
      description="기능 안내부터 모집글, 루미의 일지와 길드의 연대기까지. 당신이 볼 수 있는 실제 기록을 바탕으로 답해요."
    >
      <div className="platform-columns">
        <div className="stack">
          <Panel>
            <p className="eyebrow">10 WAYS TO EXPLORE</p>
            <div className="platform-grid two spaced">
              {AI_MODES.map((item) => (
                <button
                  key={item.key}
                  className={`ai-mode ${mode === item.key ? "selected" : ""}`}
                  onClick={() => {
                    setMode(item.key);
                    setPrompt(item.prompt);
                    setResult(null);
                  }}
                >
                  <span>
                    {item.icon} {item.title}
                  </span>
                  <p className="muted" style={{ marginTop: 7 }}>
                    {item.description}
                  </p>
                </button>
              ))}
            </div>
          </Panel>
          <Panel>
            <p className="eyebrow">ASK · {selected.title}</p>
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                const r = await action.run<Result>("/api/ai", { mode, prompt });
                if (r) setResult(r);
              }}
            >
              <label className="platform-field">
                무엇을 함께할까요?
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  required
                  maxLength={1500}
                />
              </label>
              <Button disabled={action.busy}>
                {action.busy
                  ? "별의 기록을 읽고 있어요…"
                  : "✳ 관제사에게 보내기"}
              </Button>
              <Feedback error={action.error} />
            </form>
          </Panel>
        </div>
        <div className="stack">
          <Panel>
            <SectionHeading
              title={result ? selected.title : "이야기가 시작될 자리"}
              subtitle={
                result
                  ? `${result.engine === "openai" ? "생성 AI" : "기록 기반 안내"}${result.cached ? " · 이전 답변 재사용" : ""}`
                  : "관심 있는 도구를 고르고 질문해보세요."
              }
            />
            {result ? (
              <>
                <div className="ai-message">{result.text}</div>
                {result.reason && (
                  <p className="platform-footer-note">{result.reason}</p>
                )}
                <SectionHeading title="관련 기록과 다음 행동" />
                {result.sources.map((source, i) => (
                  <Link
                    key={`${source.href}-${i}`}
                    className="platform-link"
                    style={{ display: "block", padding: "8px 0" }}
                    href={source.href}
                  >
                    ↗ {source.title}
                  </Link>
                ))}
              </>
            ) : (
              <div className="empty-state">
                무엇을 만들고 싶은지,
                <br />
                어떤 사람과 만나고 싶은지,
                <br />
                오늘의 루미가 궁금한지 들려주세요.
              </div>
            )}
          </Panel>
          <Panel>
            <h3>작은 약속</h3>
            <p className="muted spaced">
              AI는 포인트나 게임 결과를 바꾸지 않아요. 비회원은 공개 기록으로
              안내받고, 로그인하면 내 펫·길드·게임의 이야기를 볼 수 있어요.
            </p>
            <p className="muted spaced">
              생성 한도가 다 되거나 연결이 쉬는 동안에도 기록 기반 기능은 계속
              이용할 수 있어요.
            </p>
          </Panel>
        </div>
      </div>
    </Shell>
  );
}
