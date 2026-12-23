"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { CASES } from "@/lib/game-catalog";
type Room = {
  id: string;
  title: string;
  status: string;
  round: number;
  createdAt: string;
  host: { nickname: string | null; handle: string | null };
  _count: { participants: number };
};
export default function GamesPage() {
  const state = useResource<{ rooms: Room[] }>("/api/games", { rooms: [] });
  const action = useAction();
  const router = useRouter();
  return (
    <Shell
      eyebrow="STARLIGHT DETECTIVES"
      title="오늘 밤의 범인은, 누구일까요?"
      description="혼자 시작해도, 링크를 나눠 친구와 함께해도 좋아요. 세 명의 등장인물, 세 개의 단서, 한 번의 추리. 참여 보상은 하루 한 번."
    >
      <div className="platform-grid">
        {CASES.map((c) => (
          <Panel key={c.key}>
            <p className="eyebrow">CASE · {c.key}</p>
            <h2>{c.title}</h2>
            <p className="muted spaced">{c.description}</p>
            <Button
              className="spaced"
              disabled={action.busy}
              onClick={async () => {
                const r = await action.run<{ roomId: string }>("/api/games", {
                  caseKey: c.key,
                });
                if (r) router.push(`/games/${r.roomId}`);
              }}
            >
              새 사건 시작하기
            </Button>
          </Panel>
        ))}
      </div>
      <Feedback {...action} />
      <SectionHeading
        title="열려 있는 사건 수첩"
        subtitle="모집 중인 방에서 함께 시작하거나, 종료된 사건을 살펴보세요."
      />
      <Feedback error={state.error} />
      <div className="platform-grid">
        {state.data.rooms.map((room) => (
          <Link
            key={room.id}
            className="panel listing-card"
            href={`/games/${room.id}`}
          >
            <span className="chip">
              {room.status === "LOBBY"
                ? "참여 모집"
                : room.status === "RUNNING"
                  ? "추리 중"
                  : "사건 해결"}
            </span>
            <h3>{room.title}</h3>
            <p className="muted">
              방장 {room.host.nickname ?? room.host.handle} ·{" "}
              {room._count.participants}명
            </p>
            <footer>
              {formatDate(room.createdAt)} · 단서 {room.round}/3
            </footer>
          </Link>
        ))}
      </div>
      {!state.data.rooms.length && <Empty>첫 사건 수첩을 열어보세요.</Empty>}
    </Shell>
  );
}
