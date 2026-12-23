"use client";
import Link from "next/link";
import {
  Button,
  Empty,
  Feedback,
  LoginPrompt,
  Panel,
  SectionHeading,
  Shell,
  useAction,
  useResource,
  formatDate,
} from "@/components/platform/PlatformUI";
import { QUESTS } from "@/lib/activity-catalog";
type Data = {
  authenticated: boolean;
  day?: string;
  points: number;
  checkedIn?: boolean;
  bonusClaimed?: boolean;
  quests: {
    key: string;
    title: string;
    description: string;
    reward: number;
    href: string;
    progress: number;
    claimed: boolean;
  }[];
  ledger: { id: string; amount: number; reason: string; createdAt: string }[];
};
export default function QuestsPage() {
  const state = useResource<Data>("/api/activities", {
    authenticated: false,
    points: 0,
    quests: [],
    ledger: [],
  });
  const action = useAction(state.refresh);
  const data = state.data;
  return (
    <Shell
      eyebrow="DAILY MISSIONS · KST"
      title="오늘도, 작은 항해 하나."
      description="포인트를 모으고 루미를 돌보는 매일의 루틴. 모든 일일 보상은 한국 시간 자정에 새로 시작해요."
      aside={
        <span className="points-pill">✦ {data.points.toLocaleString()} P</span>
      }
    >
      {!data.authenticated && !state.loading && <LoginPrompt />}
      <Feedback error={state.error} />
      <div className="platform-grid two">
        <Panel>
          <p className="eyebrow">DAILY CHECK-IN</p>
          <h2>정거장에 도착했어요.</h2>
          <p className="muted spaced">
            매일 100P와 별가루 사료 1개. 처음 가입하면 300P를 받아요.
          </p>
          <Button
            className="spaced"
            disabled={!data.authenticated || data.checkedIn || action.busy}
            onClick={() => action.run("/api/activities", { action: "checkin" })}
          >
            {data.checkedIn
              ? "오늘의 출석 완료 ✓"
              : "출석하고 100P + 사료 받기"}
          </Button>
        </Panel>
        <Panel>
          <p className="eyebrow">ALL CLEAR BONUS</p>
          <h2>모든 일퀘를 마치면, 150P.</h2>
          <p className="muted spaced">
            작은 돌봄과 새로운 연결을 모두 완수해보세요.
          </p>
          <Button
            className="spaced"
            variant="quiet"
            disabled={
              !data.authenticated ||
              data.bonusClaimed ||
              !data.quests.length ||
              !data.quests.every((q) => q.claimed) ||
              action.busy
            }
            onClick={() => action.run("/api/activities", { action: "bonus" })}
          >
            {data.bonusClaimed ? "완주 보상 수령 완료" : "완주 보상 받기"}
          </Button>
        </Panel>
      </div>
      <Feedback {...action} />
      <SectionHeading
        title="다섯 가지 오늘의 미션"
        subtitle={`${data.quests.filter((q) => q.claimed).length} / 5 보상 수령`}
      />
      <div className="stack">
        {(data.quests.length
          ? data.quests
          : QUESTS.map((q) => ({ ...q, progress: 0, claimed: false }))
        ).map((q) => (
          <Panel key={q.key} className="quest-card">
            <div>
              <h3>
                {q.claimed ? "✓ " : ""}
                {q.title}
              </h3>
              <p>{q.description}</p>
              <Link className="platform-link" href={q.href}>
                활동하러 가기 ↗
              </Link>
            </div>
            <div className="wrap">
              <span className="quest-reward">+{q.reward} P</span>
              <Button
                variant="quiet"
                disabled={
                  !data.authenticated || !q.progress || q.claimed || action.busy
                }
                onClick={() => action.run("/api/activities", { action: q.key })}
              >
                {q.claimed ? "수령 완료" : q.progress ? "보상 받기" : "진행 전"}
              </Button>
            </div>
          </Panel>
        ))}
      </div>
      <SectionHeading
        title="나의 포인트 기록"
        subtitle="포인트는 사이트 안에서만 사용하는 활동 보상이에요."
      />
      <Panel>
        {data.ledger.length ? (
          data.ledger.map((item) => (
            <div key={item.id} className="health-row">
              <div>
                {item.reason}
                <p className="muted">{formatDate(item.createdAt)}</p>
              </div>
              <span style={{ color: item.amount > 0 ? "#a5dfc9" : "#e5b3bc" }}>
                {item.amount > 0 ? "+" : ""}
                {item.amount} P
              </span>
            </div>
          ))
        ) : (
          <Empty>첫 포인트 기록을 기다리고 있어요.</Empty>
        )}
      </Panel>
    </Shell>
  );
}
