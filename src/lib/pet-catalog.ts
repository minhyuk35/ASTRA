export const PET_STAGES = [
  {
    name: "별의 알",
    title: "작은 신호의 시작",
    xp: 0,
    care: 0,
    adventures: 0,
    color: "#a9b9ff",
  },
  {
    name: "아기 루미",
    title: "처음 눈을 뜬 별여우",
    xp: 40,
    care: 3,
    adventures: 0,
    color: "#8acfff",
  },
  {
    name: "초승달 루미",
    title: "호기심 많은 탐험가",
    xp: 180,
    care: 10,
    adventures: 3,
    color: "#b9a0ff",
  },
  {
    name: "성운 루미",
    title: "은하를 건너는 동반자",
    xp: 500,
    care: 25,
    adventures: 10,
    color: "#f5b2db",
  },
  {
    name: "은하수 루미",
    title: "완성된 별의 수호자",
    xp: 1100,
    care: 50,
    adventures: 25,
    color: "#ffd58b",
  },
] as const;

export const PET_ITEMS = [
  {
    key: "star-kibble",
    name: "별가루 사료",
    description: "든든한 매일의 한 끼",
    price: 15,
    kind: "FOOD",
    hunger: 25,
    happiness: 3,
    energy: 2,
    xp: 10,
    icon: "🥣",
  },
  {
    key: "moon-milk",
    name: "달빛 우유",
    description: "성장과 활력을 함께",
    price: 40,
    kind: "FOOD",
    hunger: 18,
    happiness: 8,
    energy: 15,
    xp: 25,
    icon: "🥛",
  },
  {
    key: "comet-cookie",
    name: "혜성 쿠키",
    description: "기분 좋은 간식 시간",
    price: 25,
    kind: "FOOD",
    hunger: 10,
    happiness: 25,
    energy: 5,
    xp: 12,
    icon: "🍪",
  },
  {
    key: "nebula-feast",
    name: "성운 만찬",
    description: "탐험 뒤의 특별한 보상",
    price: 60,
    kind: "FOOD",
    hunger: 40,
    happiness: 15,
    energy: 20,
    xp: 35,
    icon: "🍱",
  },
  {
    key: "moon-garden",
    name: "달빛 정원",
    description: "루미의 방을 보랏빛 정원으로",
    price: 180,
    kind: "DECORATION",
    hunger: 0,
    happiness: 0,
    energy: 0,
    xp: 0,
    icon: "🌙",
  },
  {
    key: "nebula-room",
    name: "성운 온실",
    description: "분홍빛 성운이 흐르는 작은 집",
    price: 300,
    kind: "DECORATION",
    hunger: 0,
    happiness: 0,
    energy: 0,
    xp: 0,
    icon: "🌌",
  },
] as const;

export const clampStat = (value: number) =>
  Math.max(0, Math.min(100, Math.floor(value)));
export function liveStats<
  T extends {
    hunger: number;
    happiness: number;
    energy: number;
    lastTickAt: Date;
  },
>(pet: T, now = new Date()) {
  const hours = Math.max(
    0,
    (now.getTime() - pet.lastTickAt.getTime()) / 3_600_000,
  );
  return {
    ...pet,
    hunger: clampStat(pet.hunger - Math.floor(hours * 2)),
    happiness: clampStat(pet.happiness - Math.floor(hours)),
    energy: clampStat(pet.energy + Math.floor(hours * 4)),
  };
}
export const ACTION_COOLDOWNS = {
  play: 20,
  train: 45,
  rest: 120,
  explore: 120,
} as const;
