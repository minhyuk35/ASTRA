"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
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
import { HUB_KINDS } from "@/lib/hub-catalog";
import type { Listing } from "@/lib/hub-types";
type Data = { authenticated: boolean; listings: Listing[] };
export default function HubPage() {
  const [kind, setKind] = useState("ALL");
  const [search, setSearch] = useState("");
  const [saved, setSaved] = useState(false);
  const [editor, setEditor] = useState(false);
  const [form, setForm] = useState({
    kind: "DEV",
    title: "",
    content: "",
    tags: "",
    budget: "",
    schedule: "",
    link: "",
  });
  const state = useResource<Data>(
    `/api/hub?kind=${kind}&q=${encodeURIComponent(search)}&saved=${saved ? 1 : 0}`,
    { authenticated: false, listings: [] },
  );
  const action = useAction(state.refresh);
  const ai = useAction();
  const router = useRouter();
  function field(key: keyof typeof form, value: string) {
    setForm((old) => ({ ...old, [key]: value }));
  }
  async function publish(e: FormEvent) {
    e.preventDefault();
    const result = await action.run<{ listing: Listing }>("/api/hub", form);
    if (result) router.push(`/hub/${result.listing.id}`);
  }
  async function draft() {
    const result = await ai.run<{ text: string }>("/api/ai", {
      mode: "listing-draft",
      prompt: `${HUB_KINDS.find((k) => k.key === form.kind)?.label} 글 초안. 제목: ${form.title}. 조건: ${form.content}. 예산: ${form.budget}. 일정: ${form.schedule}`,
    });
    if (result) field("content", result.text);
  }
  return (
    <Shell
      eyebrow="COMMUNITY HUB · MAKE A CONNECTION"
      title="만드는 사람도, 만나는 사람도."
      description="개발 협업, 외주 의뢰, 프로젝트 소개, 광고와 친목. 당신의 다음 연결이 시작되는 곳."
      aside={
        <Button onClick={() => setEditor(!editor)}>
          {editor ? "작성 접기" : "＋ 새로운 신호 보내기"}
        </Button>
      }
    >
      {!state.data.authenticated && !state.loading && <LoginPrompt />}
      {editor && (
        <Panel>
          <SectionHeading
            title="어떤 신호를 보낼까요?"
            subtitle="직접 쓴 글도, AI와 다듬은 초안도 좋아요."
          />
          <form onSubmit={publish} className="stack">
            <div className="platform-grid two">
              <label className="platform-field">
                공간
                <select
                  value={form.kind}
                  onChange={(e) => field("kind", e.target.value)}
                >
                  {HUB_KINDS.map((k) => (
                    <option value={k.key} key={k.key}>
                      {k.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="platform-field">
                제목
                <input
                  required
                  minLength={3}
                  maxLength={100}
                  value={form.title}
                  onChange={(e) => field("title", e.target.value)}
                  placeholder="함께 만들거나, 나누고 싶은 것"
                />
              </label>
            </div>
            <label className="platform-field">
              내용
              <textarea
                required
                minLength={10}
                maxLength={6000}
                value={form.content}
                onChange={(e) => field("content", e.target.value)}
                placeholder="소개, 원하는 동료, 작업 범위와 참여 방법을 알려주세요."
              />
            </label>
            <div className="platform-grid two">
              <label className="platform-field">
                태그 · 쉼표로 구분
                <input
                  value={form.tags}
                  onChange={(e) => field("tags", e.target.value)}
                  maxLength={160}
                  placeholder="React, AI, 디자인"
                />
              </label>
              <label className="platform-field">
                예산·보상
                <input
                  value={form.budget}
                  onChange={(e) => field("budget", e.target.value)}
                  maxLength={100}
                  placeholder="협의 / 개인 프로젝트 / 50만원"
                />
              </label>
              <label className="platform-field">
                일정·시간대
                <input
                  value={form.schedule}
                  onChange={(e) => field("schedule", e.target.value)}
                  maxLength={120}
                  placeholder="평일 저녁 / 11월 말까지"
                />
              </label>
              <label className="platform-field">
                프로젝트·소개 링크
                <input
                  type="url"
                  value={form.link}
                  onChange={(e) => field("link", e.target.value)}
                  maxLength={500}
                  placeholder="https://"
                />
              </label>
            </div>
            <div className="wrap">
              <Button
                type="submit"
                disabled={!state.data.authenticated || action.busy}
              >
                신호 보내기
              </Button>
              <Button
                type="button"
                variant="quiet"
                disabled={
                  !state.data.authenticated || ai.busy || form.title.length < 3
                }
                onClick={draft}
              >
                ✳ AI로 초안 다듬기
              </Button>
            </div>
            <Feedback {...action} />
            <Feedback {...ai} />
          </form>
        </Panel>
      )}
      <div className="search-row">
        <label className="platform-field">
          <span className="sr-only">허브 검색</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            maxLength={80}
            placeholder="기술, 관심사, 프로젝트를 검색하세요"
          />
        </label>
        <Button
          variant={saved ? "primary" : "quiet"}
          onClick={() => setSaved(!saved)}
        >
          ♡ {saved ? "전체 글 보기" : "내 보관함"}
        </Button>
      </div>
      <div className="wrap" style={{ marginBottom: 24 }}>
        <Button
          variant={kind === "ALL" ? "primary" : "quiet"}
          onClick={() => setKind("ALL")}
        >
          모든 신호
        </Button>
        {HUB_KINDS.map((k) => (
          <Button
            key={k.key}
            variant={kind === k.key ? "primary" : "quiet"}
            onClick={() => setKind(k.key)}
          >
            {k.icon} {k.label}
          </Button>
        ))}
      </div>
      <Feedback error={state.error} />
      {state.loading ? (
        <p className="spinner-label">새로운 연결을 찾고 있어요…</p>
      ) : state.data.listings.length ? (
        <div className="platform-grid">
          {state.data.listings.map((item) => {
            const category = HUB_KINDS.find((k) => k.key === item.kind);
            return (
              <Link
                key={item.id}
                href={`/hub/${item.id}`}
                className={`panel listing-card ${item.featured ? "promo-card" : ""}`}
              >
                <div className="row">
                  <span className="chip" style={{ color: category?.color }}>
                    {category?.icon} {category?.label}
                  </span>
                  <span className="muted">
                    {item.featured
                      ? "✧ 추천"
                      : item.status === "CLOSED"
                        ? "마감"
                        : "모집 중"}
                  </span>
                </div>
                <h3>{item.title}</h3>
                <p className="excerpt">{item.content}</p>
                <div className="tag-row">
                  {item.tags
                    .split(",")
                    .filter(Boolean)
                    .slice(0, 4)
                    .map((tag) => (
                      <span className="chip" key={tag}>
                        #{tag}
                      </span>
                    ))}
                </div>
                {(item.budget || item.schedule) && (
                  <p className="muted">
                    {[item.budget, item.schedule].filter(Boolean).join(" · ")}
                  </p>
                )}
                <footer>
                  <span>
                    {item.author.nickname ?? item.author.handle} ·{" "}
                    {formatDate(item.createdAt)}
                  </span>
                  <span>
                    답글 {item._count.replies ?? 0} · ♡ {item._count.saves}
                  </span>
                </footer>
              </Link>
            );
          })}
        </div>
      ) : (
        <Empty>
          {saved
            ? "마음에 드는 글에서 보관 버튼을 눌러보세요."
            : "아직 신호가 없어요. 첫 프로젝트나 모임을 소개해보세요."}
        </Empty>
      )}
      <p className="platform-footer-note">
        홍보 글은 홍보·광고 공간에서, 의뢰는 범위와 예산을 함께 적어주세요.
        모집글의 답글과 사이트 쪽지로 직접 대화를 이어갈 수 있어요.
      </p>
    </Shell>
  );
}
