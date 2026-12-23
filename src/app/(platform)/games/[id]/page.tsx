"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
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
  id: string;
  title: string;
  status: string;
  round: number;
  description: string;
  isHost: boolean;
  joined: boolean;
  authenticated: boolean;
  participants: {
    id: string;
    nickname: string | null;
    handle: string | null;
  }[];
  suspects: { name: string; role: string; color: string; code: number }[];
  clues: string[];
  chat: { name: string; content: string }[];
  myVote: number | null;
  votesCast: number;
  culprit: number | null;
  result: string;
};
export default function GameRoom({ params }: { params: { id: string } }) {
  const state = useResource<Data | null>(`/api/games/${params.id}`, null);
  const action = useAction(state.refresh);
  const ai = useAction();
  const [message, setMessage] = useState("");
  const [recap, setRecap] = useState("");
  const [copy, setCopy] = useState(false);
  const data = state.data;
  useEffect(() => {
    const id = setInterval(() => {
      void state.refresh();
    }, 8000);
    return () => clearInterval(id);
  }, [state.refresh]);
  const act = (input: Record<string, unknown>) =>
    action.run(`/api/games/${params.id}`, input);
  return (
    <Shell
      eyebrow="CASE FILE · STARLIGHT DETECTIVES"
      title={data?.title ?? "사건 수첩을 여는 중"}
      description={data?.description ?? "함께 추리하는 정거장의 밤."}
      aside={
        <Link className="platform-link" href="/games">
          ← 사건 목록
        </Link>
      }
    >
      <Feedback error={state.error} />
      {data && (
        <>
          <div className="row" style={{ marginBottom: 22 }}>
            <div className="wrap">
              <span className="chip">
                {data.status === "LOBBY"
                  ? "참여 모집"
                  : data.status === "RUNNING"
                    ? `단서 ${data.round}/3`
                    : "해결 완료"}
              </span>
              <span className="muted">
                {data.participants
                  .map((p) => p.nickname ?? p.handle)
                  .join(" · ")}
              </span>
            </div>
            <Button
              variant="quiet"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(window.location.href);
                  setCopy(true);
                } catch {
                  setCopy(false);
                }
              }}
            >
              {copy ? "링크 복사됨" : "친구 초대 링크 복사"}
            </Button>
          </div>
          <div className="platform-columns">
            <div className="stack">
              <Panel>
                <SectionHeading
                  title="세 명의 등장인물"
                  subtitle="옷 색과 배지, 역할을 단서와 비교해보세요."
                />
                <div className="platform-grid">
                  {data.suspects.map((s, i) => (
                    <div className="game-character" key={s.name}>
                      <p className="eyebrow">{s.role}</p>
                      <h3>{s.name}</h3>
                      <p>
                        {s.color} 옷 · 배지 {s.code}번
                      </p>
                      {data.culprit === i && (
                        <span className="chip spaced">정답</span>
                      )}
                      <Button
                        className="spaced"
                        variant={data.myVote === i ? "primary" : "quiet"}
                        disabled={
                          !data.joined ||
                          data.round < 2 ||
                          data.status !== "RUNNING" ||
                          action.busy
                        }
                        onClick={() => act({ action: "vote", suspect: i })}
                      >
                        {data.myVote === i ? "내 추리 ✓" : "이 사람이에요"}
                      </Button>
                    </div>
                  ))}
                </div>
              </Panel>
              <Panel>
                <SectionHeading
                  title="공개된 단서"
                  subtitle="방장이 한 장씩 열어요. 정답은 종료 전까지 숨겨져 있어요."
                />
                {data.clues.length ? (
                  data.clues.map((clue, i) => (
                    <div key={i} className="timeline-item">
                      <time>CLUE {i + 1}</time>
                      <p>{clue}</p>
                    </div>
                  ))
                ) : (
                  <p className="muted">사건이 시작되면 첫 단서가 열려요.</p>
                )}
                <div className="wrap spaced">
                  {!data.joined && data.status === "LOBBY" && (
                    <Button
                      disabled={!data.authenticated || action.busy}
                      onClick={() => act({ action: "join" })}
                    >
                      추리단에 합류하기
                    </Button>
                  )}
                  {data.isHost && data.status === "LOBBY" && (
                    <Button
                      disabled={action.busy}
                      onClick={() => act({ action: "start" })}
                    >
                      사건 시작 · 첫 단서
                    </Button>
                  )}
                  {data.isHost && data.status === "RUNNING" && (
                    <Button
                      disabled={action.busy}
                      onClick={() =>
                        act({ action: data.round < 3 ? "advance" : "finish" })
                      }
                    >
                      {data.round < 3
                        ? "다음 단서 열기"
                        : "정답 공개 · 사건 종료"}
                    </Button>
                  )}
                </div>
                <Feedback {...action} />
              </Panel>
              {data.status === "FINISHED" && (
                <Panel>
                  <SectionHeading title="사건의 결말" />
                  <div className="rich-text">{data.result}</div>
                  <Button
                    className="spaced"
                    variant="quiet"
                    disabled={ai.busy}
                    onClick={async () => {
                      const r = await ai.run<{ text: string }>("/api/ai", {
                        mode: "mafia-recap",
                        prompt:
                          "내가 참여하고 종료된 추리 게임의 단서와 결과를 복기해줘.",
                      });
                      if (r) setRecap(r.text);
                    }}
                  >
                    ✳ AI 사건 수첩
                  </Button>
                  <Feedback {...ai} />
                  {recap && <div className="ai-message spaced">{recap}</div>}
                </Panel>
              )}
            </div>
            <Panel>
              <SectionHeading
                title="추리단의 대화"
                subtitle={`${data.votesCast}명이 추리를 남겼어요 · 약 8초마다 갱신`}
              />
              <div className="stack">
                {data.chat.map((chat, i) => (
                  <div key={i}>
                    <p className="muted">{chat.name}</p>
                    <p className="rich-text">{chat.content}</p>
                  </div>
                ))}
              </div>
              {data.joined && data.status !== "FINISHED" && (
                <form
                  className="stack spaced"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (await act({ action: "chat", content: message }))
                      setMessage("");
                  }}
                >
                  <label className="platform-field">
                    단서에 대한 생각
                    <input
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      required
                      maxLength={300}
                    />
                  </label>
                  <Button variant="quiet" disabled={action.busy}>
                    이야기 보내기
                  </Button>
                </form>
              )}
              <p className="platform-footer-note">
                참여 보상 20P, 정답이면 35P. 하루 첫 완료 게임에서만 받아요.
                단서와 결과는 서버 규칙으로 결정돼요.
              </p>
            </Panel>
          </div>
        </>
      )}
    </Shell>
  );
}
