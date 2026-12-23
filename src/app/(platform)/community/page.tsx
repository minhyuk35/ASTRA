"use client";
import Link from "next/link";
import { useState } from "react";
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
import { INTERESTS } from "@/lib/hub-catalog";
import { PET_STAGES } from "@/lib/pet-catalog";
type Person = {
  id: string;
  nickname: string | null;
  handle: string;
  bio: string | null;
  pet: { name: string; stage: number } | null;
  guild: { guild: { name: string; slug: string } } | null;
};
type Data = {
  authenticated: boolean;
  currentUserId: string | null;
  people: Person[];
  notes: { id: string; content: string; createdAt: string }[];
  events: {
    id: string;
    title: string;
    detail: string;
    href: string;
    createdAt: string;
    actor: { nickname: string | null; handle: string | null } | null;
  }[];
};
export default function CommunityPage() {
  const state = useResource<Data>("/api/community", {
    authenticated: false,
    currentUserId: null,
    people: [],
    notes: [],
    events: [],
  });
  const action = useAction(state.refresh);
  const ai = useAction();
  const [tab, setTab] = useState("people");
  const [bio, setBio] = useState("");
  const [note, setNote] = useState("");
  const [consent, setConsent] = useState(false);
  const [story, setStory] = useState("");
  const [recipient, setRecipient] = useState<Person | null>(null);
  const [message, setMessage] = useState("");
  const [prefs, setPrefs] = useState<string[]>([]);
  const [availability, setAvailability] = useState("");
  const [matching, setMatching] = useState("");
  const data = state.data;
  return (
    <Shell
      eyebrow="PEOPLE & STORIES"
      title="서로의 우주가 조금 가까워져요."
      description="자기소개, 작은 인사, 같은 관심사, 우주에 남기는 편지. 웹에서 만난 사람들과 이야기를 이어가요."
      aside={
        <Link className="platform-link" href="/messenger">
          내 쪽지함 ↗
        </Link>
      }
    >
      {!data.authenticated && !state.loading && <LoginPrompt />}
      <Feedback error={state.error} />
      <div className="wrap" style={{ marginBottom: 24 }}>
        {[
          { key: "people", label: "항해자들" },
          { key: "match", label: "첫 항해 매칭" },
          { key: "notes", label: "우주 편지 공명" },
          { key: "feed", label: "정거장 소식" },
        ].map((t) => (
          <Button
            key={t.key}
            variant={tab === t.key ? "primary" : "quiet"}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </Button>
        ))}
      </div>
      {tab === "people" && (
        <>
          <Panel>
            <SectionHeading
              title="나를 한 줄로 소개해요"
              subtitle="공개 프로필 소개에 저장돼요. 관심사·할 수 있는 일·함께하고 싶은 것을 적어보세요."
            />
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                await action.run("/api/community", { action: "intro", bio });
              }}
            >
              <label className="platform-field">
                공개 자기소개
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={300}
                  required
                  placeholder="React로 작은 서비스를 만들고 있어요. 주말에 같이 사이드 프로젝트 할 동료를 찾아요."
                />
              </label>
              <Button disabled={!data.authenticated || action.busy}>
                프로필 소개 저장
              </Button>
            </form>
          </Panel>
          <Feedback {...action} />
          <SectionHeading
            title="같은 정거장의 항해자들"
            subtitle="공개 소개와 함께하는 루미, 길드로 알아가요."
          />
          <div className="platform-grid">
            {data.people.map((p) => (
              <Panel key={p.id}>
                <div className="row">
                  <h3>{p.nickname ?? p.handle}</h3>
                  <span className="chip">@{p.handle}</span>
                </div>
                <p className="muted spaced">
                  {p.bio || "아직 소개를 남기지 않았어요."}
                </p>
                {p.pet && (
                  <p className="muted spaced">
                    ✦ {p.pet.name} · {PET_STAGES[p.pet.stage].name}
                  </p>
                )}
                {p.guild && (
                  <p className="muted">길드 · {p.guild.guild.name}</p>
                )}
                <div className="wrap spaced">
                  <Link className="platform-link" href={`/profile/${p.handle}`}>
                    프로필 ↗
                  </Link>
                  {p.id !== data.currentUserId && (
                    <Button
                      variant="quiet"
                      disabled={!data.authenticated}
                      onClick={() => {
                        setRecipient(p);
                        setMessage("");
                      }}
                    >
                      쪽지로 인사
                    </Button>
                  )}
                </div>
              </Panel>
            ))}
          </div>
          {recipient && (
            <Panel className="spaced">
              <SectionHeading
                title={`${recipient.nickname ?? recipient.handle}님에게 인사`}
              />
              <form
                className="stack"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (
                    await action.run("/api/community", {
                      action: "message",
                      recipientId: recipient.id,
                      content: message,
                    })
                  ) {
                    setRecipient(null);
                    setMessage("");
                  }
                }}
              >
                <label className="platform-field">
                  비공개 쪽지
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    maxLength={800}
                    required
                  />
                </label>
                <div className="wrap">
                  <Button disabled={action.busy}>쪽지 보내기</Button>
                  <Button
                    type="button"
                    variant="quiet"
                    onClick={() => setRecipient(null)}
                  >
                    취소
                  </Button>
                </div>
              </form>
            </Panel>
          )}
        </>
      )}
      {tab === "match" && (
        <div className="platform-columns">
          <Panel>
            <p className="eyebrow">YOUR FIRST CREW</p>
            <h2>어떤 연결을 찾고 있나요?</h2>
            <div className="wrap spaced">
              {INTERESTS.map((i) => (
                <Button
                  key={i}
                  variant={prefs.includes(i) ? "primary" : "quiet"}
                  onClick={() =>
                    setPrefs((old) =>
                      old.includes(i)
                        ? old.filter((x) => x !== i)
                        : [...old, i],
                    )
                  }
                >
                  {i}
                </Button>
              ))}
            </div>
            <label className="platform-field spaced">
              함께할 수 있는 시간
              <input
                value={availability}
                onChange={(e) => setAvailability(e.target.value)}
                placeholder="평일 저녁, 주말 오후"
                maxLength={100}
              />
            </label>
            <Button
              className="spaced"
              disabled={ai.busy || !prefs.length}
              onClick={async () => {
                const r = await ai.run<{ text: string }>("/api/ai", {
                  mode: "match",
                  prompt: `관심사 ${prefs.join(", ")}. 가능 시간 ${availability || "아직 미정"}. 현재 열린 모집글 중 잘 맞는 곳과 이유를 알려줘.`,
                });
                if (r) setMatching(r.text);
              }}
            >
              ✳ 나와 맞는 신호 찾기
            </Button>
            <Feedback {...ai} />
          </Panel>
          <Panel>
            {matching ? (
              <div className="ai-message">{matching}</div>
            ) : (
              <Empty>
                관심사와 시간을 알려주세요.
                <br />
                실제로 열린 모집글에서 연결을 찾아요.
              </Empty>
            )}
            <Link
              className="platform-link spaced"
              style={{ display: "block" }}
              href="/hub"
            >
              모집글 직접 둘러보기 ↗
            </Link>
          </Panel>
        </div>
      )}
      {tab === "notes" && (
        <>
          <div className="platform-columns">
            <Panel>
              <p className="eyebrow">COSMIC LETTER</p>
              <h2>어딘가의 누군가에게, 한 줄.</h2>
              <form
                className="stack spaced"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (
                    await action.run("/api/community", {
                      action: "note",
                      content: note,
                      creativeConsent: consent,
                    })
                  )
                    setNote("");
                }}
              >
                <label className="platform-field">
                  우주 편지 · 150자
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    maxLength={150}
                    minLength={3}
                    required
                    placeholder="낯선 별에서 만난 작은 친절에 대하여…"
                  />
                </label>
                <label className="consent">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                  />
                  이 편지를 공동 창작과 AI 이야기의 재료로 사용하는 데 동의해요.
                  작성자 정보는 전달되지 않아요.
                </label>
                <Button disabled={!data.authenticated || action.busy}>
                  30P · 우주에 띄우기
                </Button>
                <Feedback {...action} />
              </form>
            </Panel>
            <Panel>
              <p className="eyebrow">RESONANCE</p>
              <h2>편지들이 만나 하나의 이야기로.</h2>
              <p className="muted spaced">
                동의를 선택한 편지만 AI가 읽어요. 동의하지 않은 편지도 기존 우주
                공간에는 남길 수 있어요.
              </p>
              <Button
                className="spaced"
                variant="quiet"
                disabled={ai.busy}
                onClick={async () => {
                  const r = await ai.run<{ text: string }>("/api/ai", {
                    mode: "cosmos",
                    prompt:
                      "동의받은 편지들에서 짧은 공동 창작 이야기를 만들어줘.",
                  });
                  if (r) setStory(r.text);
                }}
              >
                ✳ 공명 이야기 만들기
              </Button>
              <Feedback {...ai} />
              {story && <div className="rich-text spaced">{story}</div>}
            </Panel>
          </div>
          <SectionHeading
            title="창작에 함께하는 편지"
            subtitle="작성자 정보 없이 공개된 문장만 보여요."
          />
          <div className="platform-grid">
            {data.notes.map((n) => (
              <Panel key={n.id}>
                <div className="rich-text">{n.content}</div>
                <p className="muted spaced">
                  {formatDate(n.createdAt)} · 익명의 항해자
                </p>
              </Panel>
            ))}
          </div>
          {!data.notes.length && (
            <Empty>공동 창작의 첫 편지를 기다리고 있어요.</Empty>
          )}
        </>
      )}
      {tab === "feed" && (
        <Panel>
          {data.events.length ? (
            data.events.map((e) => (
              <div className="timeline-item" key={e.id}>
                <time>
                  {formatDate(e.createdAt)} ·{" "}
                  {e.actor?.nickname ?? e.actor?.handle ?? "정거장"}
                </time>
                <p>
                  <Link href={e.href}>{e.title} ↗</Link>
                </p>
                <p className="muted">{e.detail}</p>
              </div>
            ))
          ) : (
            <Empty>
              아직 기록된 소식이 없어요. 함께 첫 이야기를 만들어봐요.
            </Empty>
          )}
        </Panel>
      )}
    </Shell>
  );
}
