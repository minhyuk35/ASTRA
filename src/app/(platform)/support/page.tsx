"use client";
import { useState } from "react";
import {
  Button,
  Empty,
  Feedback,
  Panel,
  SectionHeading,
  Shell,
  useAction,
  useResource,
  formatDate,
} from "@/components/platform/PlatformUI";
export default function SupportPage() {
  const state = useResource<{
    tickets: {
      id: string;
      subject: string;
      content: string;
      reply: string;
      status: string;
      createdAt: string;
    }[];
  }>("/api/support", { tickets: [] });
  const action = useAction(state.refresh);
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  return (
    <Shell
      eyebrow="PRIVATE SUPPORT"
      title="운영팀에게 전하는 신호."
      description="문의는 나와 운영진만 확인할 수 있어요. Discord 없이도 이곳에서 도움을 요청할 수 있습니다."
    >
      <Feedback error={state.error} />
      <Panel>
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await action.run("/api/support", { subject, content })) {
              setSubject("");
              setContent("");
            }
          }}
        >
          <label className="platform-field">
            제목
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              minLength={3}
              maxLength={100}
              required
            />
          </label>
          <label className="platform-field">
            문의 내용
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              minLength={5}
              maxLength={3000}
              required
            />
          </label>
          <Button disabled={action.busy}>비공개 문의 보내기</Button>
          <Feedback {...action} />
        </form>
      </Panel>
      <SectionHeading title="내 문의와 답변" />
      <div className="stack">
        {state.data.tickets.map((t) => (
          <Panel key={t.id}>
            <div className="row">
              <h3>{t.subject}</h3>
              <span className="chip">
                {t.status === "OPEN" ? "답변 대기" : "답변 완료"}
              </span>
            </div>
            <p className="muted">{formatDate(t.createdAt)}</p>
            <div className="rich-text spaced">{t.content}</div>
            {t.reply && (
              <div className="ai-message spaced">
                운영팀 답변
                <br />
                {t.reply}
              </div>
            )}
          </Panel>
        ))}
      </div>
      {!state.data.tickets.length && <Empty>아직 보낸 문의가 없어요.</Empty>}
    </Shell>
  );
}
