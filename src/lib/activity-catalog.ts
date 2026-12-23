export const QUESTS = [
  {
    key: "feed",
    title: "따뜻한 한 끼",
    description: "루미에게 먹이 1회 주기",
    reward: 40,
    href: "/pets",
  },
  {
    key: "play",
    title: "함께 노는 시간",
    description: "루미와 1회 놀기",
    reward: 40,
    href: "/pets",
  },
  {
    key: "explore",
    title: "작은 발자국",
    description: "루미와 1회 탐험하기",
    reward: 60,
    href: "/pets",
  },
  {
    key: "post",
    title: "오늘의 이야기",
    description: "게시판에 글 1개 작성",
    reward: 30,
    href: "/board/new",
  },
  {
    key: "hub",
    title: "새로운 연결",
    description: "허브에 모집·소개·홍보 글 작성",
    reward: 50,
    href: "/hub",
  },
] as const;
