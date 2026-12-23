"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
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
type Data = {
  authenticated: boolean;
  points: number;
  checkedIn?: boolean;
  ledger: { id: string; amount: number; reason: string; createdAt: string }[];
};
type DiscordBalance = {
  discordPoints: number | null;
  sitePoints: number;
  integrationAvailable?: boolean;
};
export default function MoneyLabPage() {
  const state = useResource<Data>("/api/activities", {
    authenticated: false,
    points: 0,
    ledger: [],
  });
  const action = useAction(state.refresh);
  const [discord, setDiscord] = useState<DiscordBalance | null>(null);
  const [amount, setAmount] = useState(100);
  useEffect(() => {
    if (!state.data.authenticated) return;
    fetch("/api/discord-points")
      .then((r) => (r.ok ? r.json() : null))
      .then(setDiscord)
      .catch(() => {});
  }, [state.data.authenticated]);
  return (
    <Shell
      eyebrow="MONEYLAB · YOUR COMMUNITY POINTS"
      title="즐기는 만큼, 쌓이는 작은 가능성."
      description="웹 활동으로 포인트를 모으고 루미의 먹이, 내 프로필 꾸미기와 허브 추천 노출에 사용해요."
      aside={
        <span className="points-pill">
          ✦ {state.data.points.toLocaleString()} P
        </span>
      }
    >
      {!state.data.authenticated && !state.loading && <LoginPrompt />}
      <Feedback error={state.error} />
      <div className="platform-grid">
        <Panel>
          <p className="eyebrow">YOUR BALANCE</p>
          <p className="metric">
            {state.data.points.toLocaleString()}
            <small>ASTRA P</small>
          </p>
          <p className="muted spaced">
            내일의 모험과 새로운 연결을 위한 활동 포인트예요.
          </p>
        </Panel>
        <Panel>
          <p className="eyebrow">DAILY ARRIVAL</p>
          <h2>매일 100P + 사료 1개</h2>
          <p className="muted spaced">
            정거장에 도착하면 오늘의 보급품을 받아가세요.
          </p>
          <Button
            className="spaced"
            disabled={
              !state.data.authenticated || state.data.checkedIn || action.busy
            }
            onClick={() => action.run("/api/activities", { action: "checkin" })}
          >
            {state.data.checkedIn ? "오늘 출석 완료 ✓" : "출석 보상 받기"}
          </Button>
        </Panel>
        <Panel>
          <p className="eyebrow">YOUR NEXT MISSION</p>
          <h2>일일 퀘스트와 완주 보상</h2>
          <p className="muted spaced">
            루미를 돌보고 이야기와 프로젝트를 나눠보세요.
          </p>
          <Link
            className="platform-link spaced"
            style={{ display: "block" }}
            href="/quests"
          >
            오늘의 퀘스트 보기 ↗
          </Link>
        </Panel>
      </div>
      <Feedback {...action} />
      <SectionHeading title="나에게 맞는 사용처" />
      <div className="platform-grid">
        {[
          {
            href: "/pets",
            icon: "✦",
            title: "루미의 보급소",
            text: "15P부터 구매하는 먹이와 간식, 나만의 작은 방",
          },
          {
            href: "/moneylab/shop",
            icon: "◈",
            title: "프로필 꾸미기",
            text: "테두리, 배경, 닉네임 색상과 프로필 테마",
          },
          {
            href: "/hub",
            icon: "↗",
            title: "나의 신호 홍보",
            text: "100P로 모집·프로젝트·홍보 글을 24시간 추천 노출",
          },
        ].map((item) => (
          <Link key={item.href} href={item.href} className="panel route-card">
            <span className="route-icon">{item.icon}</span>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </Link>
        ))}
      </div>
      <SectionHeading title="최근 보상·구매 기록" />
      <Panel>
        {state.data.ledger.length ? (
          state.data.ledger.map((item) => (
            <div className="health-row" key={item.id}>
              <div>
                {item.reason}
                <p className="muted">{formatDate(item.createdAt)}</p>
              </div>
              <span style={{ color: item.amount > 0 ? "#a9dfcc" : "#e6b0bf" }}>
                {item.amount > 0 ? "+" : ""}
                {item.amount}P
              </span>
            </div>
          ))
        ) : (
          <Empty>첫 활동을 시작하면 보상과 구매 기록이 남아요.</Empty>
        )}
      </Panel>
      {discord &&
        discord.integrationAvailable !== false &&
        discord.discordPoints !== null && (
          <Panel className="spaced">
            <SectionHeading
              title="선택 연결 · Discord 포인트"
              subtitle="연결된 봇의 포인트 100개를 웹 포인트 1개로 전환할 수 있어요."
            />
            <p className="muted">
              현재 Discord 포인트: {discord.discordPoints.toLocaleString()}
            </p>
            <form
              className="wrap spaced"
              onSubmit={async (e) => {
                e.preventDefault();
                const result = await action.run<{ sitePoints: number }>(
                  "/api/discord-points",
                  { amount },
                );
                if (result)
                  setDiscord((old) =>
                    old
                      ? {
                          ...old,
                          discordPoints: (old.discordPoints ?? 0) - amount,
                          sitePoints: result.sitePoints,
                        }
                      : null,
                  );
              }}
            >
              <label className="platform-field">
                전환할 수량
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  step={100}
                  min={100}
                  max={discord.discordPoints}
                />
              </label>
              <Button
                disabled={action.busy || amount < 100 || amount % 100 !== 0}
              >
                전환하기
              </Button>
            </form>
          </Panel>
        )}
      <p className="platform-footer-note">
        포인트는 ASTRA 안에서만 사용하는 활동 보상이며 현금으로 환전되지 않아요.
      </p>
    </Shell>
  );
}
