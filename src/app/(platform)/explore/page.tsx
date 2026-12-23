"use client";
import Link from "next/link";
import { useState } from "react";
import {
  Button,
  Feedback,
  LoginPrompt,
  Panel,
  SectionHeading,
  Shell,
  useAction,
  useResource,
} from "@/components/platform/PlatformUI";
import { CHAPTERS } from "@/lib/expedition-catalog";
type Mission = {
  key: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  energy: number;
  reward: number;
  contribution: number;
  questions: { prompt: string; choices: readonly string[] }[];
  completed: { score: number; reward: number } | null;
};
type Data = {
  authenticated: boolean;
  project: { progress: number; chapter: number };
  totalRuns: number;
  missions: Mission[];
};
export default function ExplorePage() {
  const state = useResource<Data>("/api/expeditions", {
    authenticated: false,
    project: { progress: 0, chapter: 0 },
    totalRuns: 0,
    missions: [],
  });
  const action = useAction(state.refresh);
  const [active, setActive] = useState<string | null>(null);
  const [answers, setAnswers] = useState<number[]>([-1, -1, -1]);
  const [result, setResult] = useState<{
    story: string;
    correctAnswers: number[];
    score: number;
  } | null>(null);
  const ai = useAction();
  const [story, setStory] = useState("");
  const data = state.data;
  const mission = data.missions.find((m) => m.key === active);
  async function submit() {
    const output = await action.run<{
      story: string;
      correctAnswers: number[];
      score: number;
    }>("/api/expeditions", { missionKey: active, answers });
    if (output) setResult(output);
  }
  return (
    <Shell
      eyebrow="COMMUNITY EXPEDITION"
      title="우리의 작은 발자국이, 은하를 바꿔요."
      description="루미와 하루 세 번의 임무. 질문을 풀고 정거장의 전력을 복구하세요. Discord 활동 없이도 모든 탐험에 참여할 수 있어요."
    >
      {!data.authenticated && !state.loading && <LoginPrompt />}
      <Feedback error={state.error} />
      <Panel>
        <div className="row">
          <div>
            <p className="eyebrow">COMMUNITY PROJECT · OBSERVATORY</p>
            <h2>{CHAPTERS[data.project.chapter]}</h2>
          </div>
          <span className="metric">
            {data.project.progress}
            <small>공동 기여</small>
          </span>
        </div>
        <div className="stat-bar spaced">
          <span
            style={{ width: `${Math.min(100, data.project.progress / 4)}%` }}
          />
        </div>
        <div className="row spaced">
          <p className="muted">
            100점마다 다음 장이 열려요. 최종 장 이후에도 계속 기여할 수 있어요.
          </p>
          <span className="chip">누적 탐험 {data.totalRuns}회</span>
        </div>
      </Panel>
      <SectionHeading
        title="오늘의 항해"
        subtitle="매일 한국 시간 자정에 다시 시작 · 부화한 루미 필요"
      />
      <div className="platform-grid">
        {data.missions.map((m) => (
          <Panel key={m.key}>
            <span style={{ fontSize: 30, color: m.color }}>{m.icon}</span>
            <h2 className="spaced">{m.title}</h2>
            <p className="muted spaced">{m.subtitle}</p>
            <div className="tag-row">
              <span className="chip">에너지 -{m.energy}</span>
              <span className="chip">최대 {m.reward}P</span>
              <span className="chip">기여 +{m.contribution}</span>
            </div>
            <Button
              className="spaced"
              variant={active === m.key ? "primary" : "quiet"}
              disabled={!data.authenticated || !!m.completed || action.busy}
              onClick={() => {
                setActive(m.key);
                setAnswers([-1, -1, -1]);
                setResult(null);
              }}
            >
              {m.completed
                ? `완료 · ${m.completed.score}/3개 해결`
                : "루미와 출발하기"}
            </Button>
          </Panel>
        ))}
      </div>
      {mission && (
        <Panel className="spaced">
          <SectionHeading
            title={mission.title}
            subtitle="정답은 제출 뒤 확인할 수 있어요. 틀려도 작은 보상과 기여를 얻어요."
          />
          {mission.questions.map((q, i) => (
            <div key={q.prompt} className="spaced">
              <p>
                {i + 1}. {q.prompt}
              </p>
              <div className="platform-grid spaced">
                {q.choices.map((choice, j) => (
                  <button
                    key={choice}
                    className={`choice ${answers[i] === j ? "selected" : ""}`}
                    disabled={!!result || action.busy}
                    onClick={() =>
                      setAnswers((old) => old.map((a, k) => (k === i ? j : a)))
                    }
                  >
                    {result && result.correctAnswers[i] === j ? "✓ " : ""}
                    {choice}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="spaced">
            <Button
              disabled={answers.some((a) => a < 0) || action.busy || !!result}
              onClick={submit}
            >
              탐험 마치기
            </Button>
          </div>
          <Feedback {...action} />
          {result && <div className="ai-message spaced">{result.story}</div>}
        </Panel>
      )}
      <SectionHeading
        title="정거장의 다음 이야기"
        subtitle="실제 복구 진행을 바탕으로 AI가 항해 이야기를 들려줘요."
      />
      <Panel>
        <div className="row">
          <p className="muted">우리의 행동은 실제 복구 기록에 남아요.</p>
          <Button
            variant="quiet"
            disabled={ai.busy}
            onClick={async () => {
              const r = await ai.run<{ text: string }>("/api/ai", {
                mode: "story",
                prompt: "지금 공동 정거장의 복구 이야기를 짧게 들려줘.",
              });
              if (r) setStory(r.text);
            }}
          >
            ✳ 이야기 듣기
          </Button>
        </div>
        <Feedback {...ai} />
        {story && <div className="rich-text spaced">{story}</div>}
        <Link
          href="/pets"
          className="platform-link spaced"
          style={{ display: "block" }}
        >
          루미의 방에서 에너지 채우기 ↗
        </Link>
      </Panel>
    </Shell>
  );
}
