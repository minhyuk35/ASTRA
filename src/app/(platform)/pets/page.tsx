"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { WebPet, PetInventory, PetMemory } from "@prisma/client";
import PetPortrait from "@/components/platform/PetPortrait";
import PetEvolutionGallery from "@/components/platform/PetEvolutionGallery";
import {
  LUMI_PALETTES,
  type PetPose,
  type PetReaction,
} from "@/components/platform/lumi-art";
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
import { PET_ITEMS, PET_STAGES, ACTION_COOLDOWNS } from "@/lib/pet-catalog";
type Pet = Omit<
  WebPet,
  | "createdAt"
  | "updatedAt"
  | "lastTickAt"
  | "lastPlayAt"
  | "lastTrainAt"
  | "lastRestAt"
  | "lastExploreAt"
> & {
  lastPlayAt: string | null;
  lastTrainAt: string | null;
  lastRestAt: string | null;
  lastExploreAt: string | null;
};
type Data = {
  authenticated: boolean;
  pet: Pet | null;
  inventory: PetInventory[];
  memories: (Omit<PetMemory, "createdAt"> & { createdAt: string })[];
  points: number;
  canEvolve?: boolean;
};

export default function PetsPage() {
  const state = useResource<Data>("/api/pets", {
    authenticated: false,
    pet: null,
    inventory: [],
    memories: [],
    points: 0,
  });
  const action = useAction(state.refresh);
  const [name, setName] = useState("");
  const [tab, setTab] = useState("care");
  const [aiText, setAiText] = useState("");
  const [reaction, setReaction] = useState<PetReaction | null>(null);
  const reactionSequence = useRef(0);
  const ai = useAction();
  const { pet, inventory, memories, points, authenticated } = state.data;
  const stage = pet?.stage ?? 0;
  const next = PET_STAGES[stage + 1];
  const quantity = (key: string) =>
    inventory.find((i) => i.itemKey === key)?.quantity ?? 0;
  useEffect(() => {
    if (!reaction) return;
    const timer = setTimeout(
      () => setReaction(null),
      reaction.pose === "rest"
        ? 5200
        : reaction.pose === "evolve"
          ? 4000
          : 3400,
    );
    return () => clearTimeout(timer);
  }, [reaction]);
  function react(pose: PetPose, text: string) {
    setReaction({ pose, text, id: ++reactionSequence.current });
  }
  async function act(kind: string, extra: Record<string, unknown> = {}) {
    setReaction(null);
    const result = await action.run<Data & { message: string }>("/api/pets", {
      action: kind,
      ...extra,
    });
    if (!result) return;
    const phrases: Record<string, string> = {
      adopt: "알 속에서 작은 별빛이 반짝여요.",
      feed: "냠냠, 오늘의 별빛도 정말 맛있어요!",
      play: "같이 노는 시간이 제일 좋아요!",
      train: "반짝! 조금 더 멋진 루미가 될게요.",
      rest: "잠깐만 쉬었다가, 다시 함께 가요…",
      explore: "우리의 작은 발자국이 하나 더 생겼어요!",
      evolve: `${PET_STAGES[result.pet?.stage ?? stage].name}, 새로운 빛으로 만나요!`,
      rename: "새 이름, 마음에 들어요.",
      decorate: "내 작은 우주가 달라졌어요!",
    };
    const pose: PetPose =
      kind === "adopt" || kind === "evolve"
        ? "evolve"
        : ["feed", "play", "train", "rest", "explore"].includes(kind)
          ? (kind as PetPose)
          : "pet";
    react(pose, phrases[kind] ?? "함께해줘서 고마워요.");
  }
  async function diary() {
    const result = await ai.run<{ text: string }>("/api/ai", {
      mode: "pet-diary",
      prompt: "오늘 루미와 함께한 항해를 짧은 일기로 남겨줘.",
    });
    if (result) setAiText(result.text);
  }
  return (
    <Shell
      eyebrow="LUMI · YOUR COSMIC COMPANION"
      title="작은 별 하나, 나의 루미."
      description="한 종의 별여우와 오래 함께하는 시간. 먹이고, 놀고, 별 사이를 탐험하며 마지막 진화까지."
      aside={<span className="points-pill">✦ {points.toLocaleString()} P</span>}
    >
      {!authenticated && !state.loading && <LoginPrompt />}
      <Feedback error={state.error} />
      {state.loading ? (
        <p className="spinner-label">루미의 신호를 찾는 중…</p>
      ) : (
        <>
          <div className="platform-columns">
            <Panel>
              <div
                className={`pet-stage lumi-habitat ${pet?.habitat ?? "observatory"}`}
                data-reaction={reaction?.pose ?? "idle"}
              >
                <div className="lumi-habitat-topline">
                  <span className="pet-stage-label">
                    {LUMI_PALETTES[stage].name}
                  </span>
                  <span className="lumi-live-badge">
                    {pet ? "YOUR COMPANION" : "A NEW BEGINNING"}
                  </span>
                </div>
                <PetPortrait
                  stage={stage}
                  happy={(pet?.happiness ?? 80) > 35}
                  priority
                  reaction={reaction}
                  disabled={action.busy}
                  onPet={() =>
                    react(
                      "pet",
                      stage === 0
                        ? "따뜻한 빛이 알 속으로 전해져요."
                        : "살짝 기대오는 루미. 함께라서 좋아요.",
                    )
                  }
                />
                {reaction && (
                  <div className="lumi-speech" key={reaction.id} role="status">
                    {reaction.text}
                  </div>
                )}
                <span className="lumi-habitat-caption">
                  {PET_STAGES[stage].title} · ASTRA OBSERVATORY
                </span>
              </div>
              <div className="row spaced">
                <div>
                  <p className="eyebrow">{PET_STAGES[stage].name}</p>
                  <h2>{pet?.name ?? "아직 만나지 않은 루미"}</h2>
                </div>
                <span className="chip">
                  {pet ? `성장 ${pet.xp} XP` : "입양 비용 0 P"}
                </span>
              </div>
              {!pet ? (
                <div className="stack spaced">
                  <p className="muted">
                    별의 알부터 은하수 수호자까지. 계정당 한 마리, 같은 종의
                    루미가 당신만의 이름과 추억을 갖게 돼요.
                  </p>
                  <label className="platform-field">
                    루미의 이름
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={20}
                      placeholder="루미"
                    />
                  </label>
                  <Button
                    disabled={!authenticated || action.busy}
                    onClick={() => act("adopt", { name: name || "루미" })}
                  >
                    별의 알 입양하기 · 사료 3개 받기
                  </Button>
                </div>
              ) : (
                <>
                  <div className="platform-grid spaced">
                    {[
                      ["포만감", pet.hunger, "#b6d3ff"],
                      ["행복", pet.happiness, "#e5b2d4"],
                      ["에너지", pet.energy, "#ade0cc"],
                    ].map(([label, value, color]) => (
                      <div key={String(label)}>
                        <div className="stat-label">
                          <span>{label}</span>
                          <span>{value}/100</span>
                        </div>
                        <div className="stat-bar">
                          <span
                            style={{
                              width: `${value}%`,
                              background: String(color),
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="wrap spaced" aria-label="보유한 먹이 주기">
                    {PET_ITEMS.filter((item) => item.kind === "FOOD").map(
                      (item) => (
                        <Button
                          key={item.key}
                          variant="quiet"
                          disabled={
                            action.busy ||
                            !quantity(item.key) ||
                            pet.hunger >= 95
                          }
                          onClick={() => act("feed", { itemKey: item.key })}
                        >
                          {item.icon} {item.name} · {quantity(item.key)}개
                        </Button>
                      ),
                    )}
                  </div>
                  {stage === 0 && (
                    <p className="platform-footer-note">
                      첫 부화까지 성장 40 XP와 보살핌 3회가 필요해요. 먹이,
                      놀이, 훈련으로 알에 작은 신호를 보내주세요.
                    </p>
                  )}
                  <div className="pet-actions">
                    {[
                      { key: "play", label: "별빛 공 놀이", icon: "◉" },
                      { key: "train", label: "별자리 훈련", icon: "✧" },
                      { key: "rest", label: "달빛 휴식", icon: "☽" },
                      { key: "explore", label: "작은 탐험", icon: "⌁" },
                    ].map((item) => (
                      <Button
                        key={item.key}
                        variant="quiet"
                        disabled={
                          action.busy || (item.key === "explore" && stage === 0)
                        }
                        onClick={() => act(item.key)}
                      >
                        {item.icon} {item.label}
                      </Button>
                    ))}
                  </div>
                  <p className="platform-footer-note">
                    놀이 20초 · 훈련 45초 · 휴식·탐험 2분마다. 배고픔은 시간에
                    따라 줄고 에너지는 천천히 회복돼요. 루미는 사라지거나 죽지
                    않아요.
                  </p>
                </>
              )}
              <Feedback {...action} />
            </Panel>
            <div className="stack">
              <Panel>
                <p className="eyebrow">NEXT EVOLUTION</p>
                <h2>{next ? next.name : "은하수의 수호자가 되었어요"}</h2>
                {pet && next ? (
                  <>
                    <p className="muted spaced">
                      진화는 세 조건을 모두 채우면 직접 선택할 수 있어요. 진화할
                      때마다 축하 포인트도 받아요.
                    </p>
                    {[
                      ["성장", pet.xp, next.xp],
                      ["보살핌", pet.careCount, next.care],
                      ["탐험", pet.adventures, next.adventures],
                    ].map(([label, value, target]) => (
                      <div key={label} className="spaced">
                        <div className="stat-label">
                          <span>{label}</span>
                          <span>
                            {value} / {target}
                          </span>
                        </div>
                        <div className="stat-bar">
                          <span
                            style={{
                              width: `${Math.min(100, (Number(value) / Math.max(1, Number(target))) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                    <Button
                      className="spaced"
                      disabled={!state.data.canEvolve || action.busy}
                      onClick={() => act("evolve")}
                    >
                      ✦ {stage === 0 ? "부화하기" : "진화하기"}
                    </Button>
                  </>
                ) : (
                  <p className="muted spaced">
                    {pet
                      ? "진화가 끝나도 새로운 탐험과 돌봄, 일지는 계속 쌓여요."
                      : "루미를 입양하면 성장 조건과 기록이 시작돼요."}
                  </p>
                )}
              </Panel>
              {pet && (
                <Panel>
                  <p className="eyebrow">NAME & HOME</p>
                  <label className="platform-field">
                    새로운 이름
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={20}
                      placeholder={pet.name}
                    />
                  </label>
                  <Button
                    className="spaced"
                    variant="quiet"
                    disabled={action.busy || !name.trim()}
                    onClick={() => act("rename", { name })}
                  >
                    이름 바꾸기
                  </Button>
                  <div className="soft-divider" />
                  <div className="wrap">
                    {[
                      { key: "observatory", name: "별빛 관측소" },
                      ...PET_ITEMS.filter((i) => i.kind === "DECORATION"),
                    ].map((item) => (
                      <Button
                        key={item.key}
                        variant="quiet"
                        disabled={
                          action.busy ||
                          (item.key !== "observatory" && !quantity(item.key))
                        }
                        onClick={() => act("decorate", { itemKey: item.key })}
                      >
                        {pet.habitat === item.key ? "✓ " : ""}
                        {item.name}
                      </Button>
                    ))}
                  </div>
                </Panel>
              )}
              <Panel>
                <p className="eyebrow">A LETTER FROM LUMI</p>
                <h2>오늘의 항해 일지</h2>
                <p className="muted spaced">
                  실제 돌봄과 탐험 기록만 읽고 짧은 편지를 써요.
                </p>
                <Button
                  className="spaced"
                  variant="quiet"
                  disabled={!pet || ai.busy}
                  onClick={diary}
                >
                  ✳ 루미의 편지 읽기
                </Button>
                <Feedback {...ai} />
                {aiText && <div className="rich-text spaced">{aiText}</div>}
              </Panel>
            </div>
          </div>
          <SectionHeading
            title="다섯 번의 빛"
            subtitle="한 마리의 루미, 처음부터 마지막 진화까지"
          />
          <PetEvolutionGallery currentStage={pet ? stage : null} />
          <SectionHeading
            title="보급소"
            subtitle="활동으로 번 포인트로 먹이와 작은 집을 구매하세요."
          >
            <Link className="platform-link" href="/quests">
              포인트 모으기 ↗
            </Link>
          </SectionHeading>
          <div className="wrap" style={{ marginBottom: 18 }}>
            <Button
              variant={tab === "care" ? "primary" : "quiet"}
              onClick={() => setTab("care")}
            >
              먹이와 간식
            </Button>
            <Button
              variant={tab === "room" ? "primary" : "quiet"}
              onClick={() => setTab("room")}
            >
              방 꾸미기
            </Button>
          </div>
          <div className="platform-grid four">
            {PET_ITEMS.filter(
              (i) => i.kind === (tab === "care" ? "FOOD" : "DECORATION"),
            ).map((item) => (
              <Panel key={item.key} className="item-card">
                <span className="item-icon">{item.icon}</span>
                <div className="row">
                  <h3>{item.name}</h3>
                  <span className="chip">보유 {quantity(item.key)}</span>
                </div>
                <p>
                  {item.description}
                  {item.kind === "FOOD" &&
                    ` · 포만감 +${item.hunger}, 성장 +${item.xp}`}
                </p>
                <div className="wrap">
                  <Button
                    variant="quiet"
                    disabled={
                      !authenticated ||
                      action.busy ||
                      points < item.price ||
                      (item.kind === "DECORATION" && quantity(item.key) > 0)
                    }
                    onClick={() =>
                      action.run("/api/pets/shop", {
                        itemKey: item.key,
                        quantity: 1,
                      })
                    }
                  >
                    {item.price} P · 구매
                  </Button>
                  {item.kind === "FOOD" && (
                    <Button
                      disabled={!pet || !quantity(item.key) || action.busy}
                      onClick={() => act("feed", { itemKey: item.key })}
                    >
                      먹이 주기
                    </Button>
                  )}
                </div>
              </Panel>
            ))}
          </div>
          <SectionHeading
            title="함께한 순간들"
            subtitle="루미와의 실제 활동이 남는 기록"
          />
          <Panel>
            {memories.length ? (
              memories.map((item) => (
                <div key={item.id} className="timeline-item">
                  <time>
                    {formatDate(item.createdAt)} · {item.kind}
                  </time>
                  <p>{item.content}</p>
                </div>
              ))
            ) : (
              <Empty>첫 만남을 기다리고 있어요.</Empty>
            )}
          </Panel>
        </>
      )}
    </Shell>
  );
}
