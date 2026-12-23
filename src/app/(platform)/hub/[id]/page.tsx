"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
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
export default function HubDetail({ params }: { params: { id: string } }) {
  const state = useResource<Listing | null>(`/api/hub/${params.id}`, null);
  const action = useAction(state.refresh);
  const report = useAction();
  const [reply, setReply] = useState("");
  const [reason, setReason] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const item = state.data;
  const act = (input: Record<string, unknown>) =>
    action.run(`/api/hub/${params.id}`, input);
  async function postReply(e: FormEvent) {
    e.preventDefault();
    if (await act({ action: "reply", content: reply })) setReply("");
  }
  return (
    <Shell
      eyebrow="COMMUNITY SIGNAL"
      title={item?.title ?? "신호를 읽고 있어요."}
      description={
        item
          ? `${HUB_KINDS.find((k) => k.key === item.kind)?.label} · ${item.author.nickname ?? item.author.handle} · ${formatDate(item.createdAt)}`
          : "허브의 이야기를 불러오는 중입니다."
      }
      aside={
        <Link className="platform-link" href="/hub">
          ← 모든 신호
        </Link>
      }
    >
      <Feedback error={state.error} />
      {item && (
        <>
          {!item.authenticated && <LoginPrompt />}
          <div className="platform-columns">
            <Panel>
              <div className="wrap">
                <span className="chip">
                  {item.status === "OPEN" ? "모집 중" : "마감"}
                </span>
                {item.tags
                  .split(",")
                  .filter(Boolean)
                  .map((tag) => (
                    <span className="chip" key={tag}>
                      #{tag}
                    </span>
                  ))}
              </div>
              {editing ? (
                <form
                  className="stack spaced"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (
                      await act({
                        action: "edit",
                        title,
                        content,
                        link: item.link,
                        budget: item.budget,
                        schedule: item.schedule,
                      })
                    )
                      setEditing(false);
                  }}
                >
                  <label className="platform-field">
                    제목
                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      minLength={3}
                      maxLength={100}
                      required
                    />
                  </label>
                  <label className="platform-field">
                    내용
                    <textarea
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      minLength={10}
                      maxLength={6000}
                      required
                    />
                  </label>
                  <div className="wrap">
                    <Button disabled={action.busy}>수정 저장</Button>
                    <Button
                      type="button"
                      variant="quiet"
                      onClick={() => setEditing(false)}
                    >
                      취소
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="rich-text spaced">{item.content}</div>
              )}
              <div className="soft-divider" />
              <div className="wrap">
                <Button
                  variant="quiet"
                  disabled={!item.authenticated || action.busy}
                  onClick={() => act({ action: "save" })}
                >
                  {item.saved ? "♥ 보관 중" : "♡ 내 보관함에 담기"} ·{" "}
                  {item._count.saves}
                </Button>
                <Button
                  variant="quiet"
                  disabled={!item.authenticated}
                  onClick={() => setReportOpen(!reportOpen)}
                >
                  신고
                </Button>
                {item.isOwner && (
                  <>
                    <Button
                      variant="quiet"
                      disabled={action.busy}
                      onClick={() =>
                        act({
                          action: "status",
                          status: item.status === "OPEN" ? "CLOSED" : "OPEN",
                        })
                      }
                    >
                      {item.status === "OPEN" ? "모집 마감" : "다시 모집"}
                    </Button>
                    <Button
                      variant="quiet"
                      onClick={() => {
                        setTitle(item.title);
                        setContent(item.content);
                        setEditing(!editing);
                      }}
                    >
                      글 수정
                    </Button>
                  </>
                )}
              </div>
              <Feedback {...action} />
              {reportOpen && (
                <div className="stack spaced">
                  <label className="platform-field">
                    신고 이유
                    <textarea
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      maxLength={1000}
                      placeholder="확인할 내용과 이유를 적어주세요."
                    />
                  </label>
                  <Button
                    variant="danger"
                    disabled={report.busy || reason.length < 5}
                    onClick={() =>
                      report.run("/api/support", {
                        action: "report",
                        targetType: "LISTING",
                        targetId: item.id,
                        reason,
                      })
                    }
                  >
                    운영진에게 비공개 신고
                  </Button>
                  <Feedback {...report} />
                </div>
              )}
            </Panel>
            <div className="stack">
              <Panel>
                <p className="eyebrow">PROJECT DETAILS</p>
                <h2>연결의 조건</h2>
                {item.budget && (
                  <div className="health-row">
                    <span>예산·보상</span>
                    <span>{item.budget}</span>
                  </div>
                )}
                {item.schedule && (
                  <div className="health-row">
                    <span>일정</span>
                    <span>{item.schedule}</span>
                  </div>
                )}
                {item.link && (
                  <a
                    className="platform-link spaced"
                    style={{ display: "block" }}
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    프로젝트 링크 열기 ↗
                  </a>
                )}
                <p className="muted spaced">
                  답글로 관심을 남기거나 작성자 프로필에서 인사를 나눠보세요.
                </p>
                <Link
                  className="platform-link"
                  href={`/profile/${item.author.handle}`}
                >
                  작성자 프로필 ↗
                </Link>
              </Panel>
              {item.isOwner && (
                <Panel>
                  <p className="eyebrow">SPOTLIGHT</p>
                  <h2>내 신호를 조금 더 멀리.</h2>
                  <p className="muted spaced">
                    100P로 24시간 추천 영역에 노출해요.
                  </p>
                  <Button
                    className="spaced"
                    disabled={
                      action.busy ||
                      item.status !== "OPEN" ||
                      (!!item.featuredUntil &&
                        new Date(item.featuredUntil) > new Date())
                    }
                    onClick={() => act({ action: "promote" })}
                  >
                    100P · 추천 노출 시작
                  </Button>
                </Panel>
              )}
            </div>
          </div>
          <SectionHeading
            title={`답글 · ${item.replies?.length ?? 0}`}
            subtitle="관심 있는 사람과 이야기를 시작해요."
          />
          <Panel>
            <div className="stack">
              {item.replies?.length ? (
                item.replies.map((r) => (
                  <div key={r.id} className="timeline-item">
                    <p>
                      <Link
                        className="platform-link"
                        href={`/profile/${r.author.handle}`}
                      >
                        {r.author.nickname ?? r.author.handle}
                      </Link>{" "}
                      <time>· {formatDate(r.createdAt)}</time>
                    </p>
                    <div className="rich-text">{r.content}</div>
                  </div>
                ))
              ) : (
                <Empty>첫 인사를 남겨주세요.</Empty>
              )}
            </div>
            {item.authenticated && item.status === "OPEN" && (
              <form className="stack spaced" onSubmit={postReply}>
                <label className="platform-field">
                  답글
                  <textarea
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    minLength={2}
                    maxLength={1000}
                    required
                    placeholder="참여하고 싶은 이유나 궁금한 점을 남겨주세요."
                  />
                </label>
                <Button disabled={action.busy}>답글 남기기</Button>
              </form>
            )}
          </Panel>
        </>
      )}
    </Shell>
  );
}
