"use client";
import Link from "next/link";
import { useState } from "react";
import {
  Button,
  DESTINATIONS,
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
import PetPortrait from "@/components/platform/PetPortrait";
import { CHAPTERS } from "@/lib/expedition-catalog";
import { HUB_KINDS } from "@/lib/hub-catalog";
type Data = {
  authenticated: boolean;
  nickname: string | null;
  points: number;
  users: number;
  listings: number;
  pets: number;
  project: { chapter: number; progress: number };
  pet: { stage: number; name: string } | null;
  events: { id: string; title: string; href: string; createdAt: string }[];
  spotlight: {
    id: string;
    kind: string;
    title: string;
    content: string;
    tags: string;
  }[];
};
export default function StationPage() {
  const state = useResource<Data>("/api/station", {
    authenticated: false,
    nickname: null,
    points: 0,
    users: 0,
    listings: 0,
    pets: 0,
    project: { chapter: 0, progress: 0 },
    pet: null,
    events: [],
    spotlight: [],
  });
  const [briefing, setBriefing] = useState("");
  const ai = useAction();
  const data = state.data;
  return (
    <Shell
      eyebrow="ASTRA · A PLACE FOR YOUR NEXT THING"
      title={
        data.nickname
          ? `${data.nickname}님, 정거장에 도착했어요.`
          : "당신의 다음 우주가 시작되는 곳."
      }
      description="무언가 만들고, 사람을 만나고, 작은 별을 키우는 곳. Discord가 없어도 모든 웹 콘텐츠를 함께 즐겨요."
      aside={
        data.authenticated ? (
          <Link className="points-pill" href="/quests">
            ✦ {data.points.toLocaleString()} P
          </Link>
        ) : (
          <Link className="platform-link" href="/auth/signup">
            첫 항해 시작 ↗
          </Link>
        )
      }
    >
      <Feedback error={state.error} />
      {!data.authenticated && !state.loading && <LoginPrompt />}
      <section className="hero-station">
        <div>
          <p className="eyebrow">YOUR OWN LITTLE UNIVERSE</p>
          <h2>
            작은 별여우와
            <br />
            이곳에서 함께 자라요.
          </h2>
          <p>
            한 마리의 루미가 당신만의 이름과 추억을 갖게 돼요. 처음 만난 알부터
            은하수의 수호자까지.
          </p>
          <div className="wrap">
            <Link className="platform-button" href="/pets">
              {data.pet
                ? `${data.pet.name} 만나러 가기`
                : "무료로 루미 입양하기"}{" "}
              ↗
            </Link>
            <Link className="platform-button quiet" href="/hub">
              새로운 연결 찾기
            </Link>
          </div>
        </div>
        <PetPortrait stage={data.pet?.stage ?? 1} priority />
      </section>
      <div className="platform-grid four spaced">
        {[
          ["정거장 항해자", data.users],
          ["열린 커뮤니티 신호", data.listings],
          ["함께하는 루미", data.pets],
          ["관측소 공동 기여", data.project.progress],
        ].map(([label, value]) => (
          <Panel key={String(label)}>
            <p className="eyebrow">{label}</p>
            <p className="metric">
              {Number(value).toLocaleString()}
              <small>{label === "관측소 공동 기여" ? "점" : ""}</small>
            </p>
          </Panel>
        ))}
      </div>
      <SectionHeading
        title="오늘은 어떤 궤도로?"
        subtitle="목적 없이 둘러봐도, 새로운 아이디어를 들고 와도 좋아요."
      />
      <div className="platform-grid four">
        {DESTINATIONS.filter((d) => d.href !== "/station").map((d) => (
          <Link key={d.href} href={d.href} className="panel route-card">
            <span className="route-icon">{d.icon}</span>
            <h3>{d.label}</h3>
            <p>
              {
                {
                  "/pets": "알에서 수호자까지, 나만의 동반자",
                  "/hub": "개발·외주·광고·친목의 연결",
                  "/quests": "매일 쌓이는 포인트와 선물",
                  "/explore": "함께 복구하는 은하 정거장",
                  "/assistant": "관제사와 10가지 AI 도구",
                  "/community": "새로운 항해자와 편지 나누기",
                  "/games": "웹에서 단서를 읽고 범인 찾기",
                }[d.href]
              }
            </p>
          </Link>
        ))}
      </div>
      <div className="platform-columns spaced">
        <Panel>
          <SectionHeading
            title="귀환 브리핑"
            subtitle="최근 실제 소식으로 작성하는 짧은 요약"
          >
            <Button
              variant="quiet"
              disabled={ai.busy}
              onClick={async () => {
                const r = await ai.run<{ text: string }>("/api/ai", {
                  mode: "briefing",
                  prompt:
                    "최근 정거장 소식과 지금 참여할 수 있는 활동을 알려줘.",
                });
                if (r) setBriefing(r.text);
              }}
            >
              ✳ 요약 받기
            </Button>
          </SectionHeading>
          <Feedback {...ai} />
          {briefing ? (
            <div className="rich-text">{briefing}</div>
          ) : data.events.length ? (
            data.events.map((e) => (
              <div className="timeline-item" key={e.id}>
                <time>{formatDate(e.createdAt)}</time>
                <p>
                  <Link href={e.href}>{e.title} ↗</Link>
                </p>
              </div>
            ))
          ) : (
            <Empty>당신의 첫 활동이 정거장의 소식이 될 수 있어요.</Empty>
          )}
        </Panel>
        <Panel>
          <p className="eyebrow">OUR SHARED UNIVERSE</p>
          <h2>{CHAPTERS[data.project.chapter]}</h2>
          <p className="muted spaced">
            모든 항해자의 탐험이 모여 관측소의 새로운 장을 열어요.
          </p>
          <div className="stat-bar spaced">
            <span
              style={{ width: `${Math.min(100, data.project.progress / 4)}%` }}
            />
          </div>
          <Link
            className="platform-link spaced"
            style={{ display: "block" }}
            href="/explore"
          >
            공동 탐험에 참여하기 ↗
          </Link>
        </Panel>
      </div>
      <SectionHeading
        title="방금 도착한 신호"
        subtitle="개발자부터 새로운 친구까지, 오늘의 연결"
      >
        <Link className="platform-link" href="/hub">
          전체 보기 ↗
        </Link>
      </SectionHeading>
      <div className="platform-grid">
        {data.spotlight.map((item) => (
          <Link
            className="panel listing-card"
            href={`/hub/${item.id}`}
            key={item.id}
          >
            <span className="chip">
              {HUB_KINDS.find((k) => k.key === item.kind)?.label}
            </span>
            <h3>{item.title}</h3>
            <p className="excerpt">{item.content}</p>
            <div className="tag-row">
              {item.tags
                .split(",")
                .filter(Boolean)
                .map((t) => (
                  <span className="chip" key={t}>
                    #{t}
                  </span>
                ))}
            </div>
          </Link>
        ))}
      </div>
      {!data.spotlight.length && (
        <Empty>
          새 프로젝트, 작은 모임, 첫 서비스를 소개해보세요.{" "}
          <Link className="platform-link" href="/hub">
            첫 신호 보내기 ↗
          </Link>
        </Empty>
      )}
    </Shell>
  );
}
