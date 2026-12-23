"use client";
import { useState } from "react";
import {
  Button,
  Feedback,
  Panel,
  SectionHeading,
  Shell,
  useAction,
  useResource,
} from "@/components/platform/PlatformUI";
type Data = {
  tickets: {
    id: string;
    subject: string;
    content: string;
    reply: string;
    status: string;
    user: { nickname: string | null; handle: string | null };
  }[];
  reports: {
    id: string;
    targetType: string;
    targetId: string;
    reason: string;
    status: string;
    reporter: { nickname: string | null; handle: string | null };
  }[];
  quota: {
    requests: number;
    reservedCents: number;
    inputTokens: number;
    outputTokens: number;
  } | null;
};
export default function ControlPage() {
  const state = useResource<Data>("/api/control", {
    tickets: [],
    reports: [],
    quota: null,
  });
  const action = useAction(state.refresh);
  const ai = useAction();
  const [summary, setSummary] = useState("");
  const [replies, setReplies] = useState<Record<string, string>>({});
  return (
    <Shell
      eyebrow="STAFF · PRIVATE CONTROL"
      title="정거장의 운영 기록."
      description="접수 내용은 공개 커뮤니티와 분리되어 있어요. 원문을 확인하고 운영진이 직접 처리합니다."
    >
      <Feedback error={state.error} />
      {!state.error && (
        <>
          <div className="platform-grid four">
            {[
              ["오늘 생성 요청", state.data.quota?.requests ?? 0],
              ["예약 한도 사용(센트)", state.data.quota?.reservedCents ?? 0],
              ["입력 토큰", state.data.quota?.inputTokens ?? 0],
              ["출력 토큰", state.data.quota?.outputTokens ?? 0],
            ].map(([label, n]) => (
              <Panel key={String(label)}>
                <p className="muted">{label}</p>
                <p className="metric">{n}</p>
              </Panel>
            ))}
          </div>
          <Panel className="spaced">
            <div className="row">
              <h2>운영 관제 보고서</h2>
              <Button
                disabled={ai.busy}
                onClick={async () => {
                  const r = await ai.run<{ text: string }>("/api/ai", {
                    mode: "moderation",
                    prompt:
                      "접수된 문의와 신고를 사실·주장·추가 확인 필요로 구분해 정리해줘.",
                  });
                  if (r) setSummary(r.text);
                }}
              >
                ✳ AI로 접수 정리
              </Button>
            </div>
            <Feedback {...ai} />
            {summary && <div className="ai-message spaced">{summary}</div>}
          </Panel>
          <Feedback {...action} />
          <SectionHeading title="비공개 문의" />
          <div className="stack">
            {state.data.tickets.map((t) => (
              <Panel key={t.id}>
                <div className="row">
                  <h3>{t.subject}</h3>
                  <span className="chip">{t.status}</span>
                </div>
                <p className="muted">
                  {t.user.nickname ?? t.user.handle} · {t.id}
                </p>
                <div className="rich-text spaced">{t.content}</div>
                {t.status === "OPEN" ? (
                  <form
                    className="stack spaced"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await action.run("/api/control", {
                        action: "ticket-reply",
                        id: t.id,
                        reply: replies[t.id] ?? "",
                      });
                    }}
                  >
                    <label className="platform-field">
                      운영팀 답변
                      <textarea
                        value={replies[t.id] ?? ""}
                        onChange={(e) =>
                          setReplies((old) => ({
                            ...old,
                            [t.id]: e.target.value,
                          }))
                        }
                        minLength={2}
                        maxLength={2000}
                        required
                      />
                    </label>
                    <Button disabled={action.busy}>답변하고 처리 완료</Button>
                  </form>
                ) : (
                  <p className="rich-text spaced">답변: {t.reply}</p>
                )}
              </Panel>
            ))}
          </div>
          <SectionHeading title="신고 접수" />
          <div className="stack">
            {state.data.reports.map((r) => (
              <Panel key={r.id}>
                <div className="row">
                  <h3>
                    {r.targetType} · {r.targetId}
                  </h3>
                  <span className="chip">{r.status}</span>
                </div>
                <p className="muted">
                  신고자: {r.reporter.nickname ?? r.reporter.handle}
                </p>
                <div className="rich-text spaced">{r.reason}</div>
                <div className="wrap spaced">
                  <a className="platform-link" href={`/hub/${r.targetId}`}>
                    원문 보기 ↗
                  </a>
                  <Button
                    variant="quiet"
                    disabled={r.status !== "OPEN" || action.busy}
                    onClick={() =>
                      action.run("/api/control", {
                        action: "report-close",
                        id: r.id,
                      })
                    }
                  >
                    확인 완료
                  </Button>
                </div>
              </Panel>
            ))}
          </div>
        </>
      )}
    </Shell>
  );
}
