export const CASES = [
  {
    key: "archive",
    title: "사라진 별의 지도",
    description:
      "봉인된 관측소에서 별의 지도가 사라졌어요. 세 기록관 중 누가 지도를 옮겼을까요?",
    object: "별의 지도",
  },
  {
    key: "garden",
    title: "달빛 정원의 마지막 씨앗",
    description:
      "복원 중인 정원의 마지막 씨앗이 없어졌어요. 세 항해자의 말과 기록을 비교해보세요.",
    object: "마지막 씨앗",
  },
  {
    key: "signal",
    title: "자정을 지난 비밀 신호",
    description:
      "아무도 없는 정거장에서 수신기가 켜졌어요. 신호를 보낸 항해자는 누구일까요?",
    object: "비밀 수신기",
  },
] as const;
export const SUSPECTS = [
  { name: "노바", role: "지도 제작자", color: "푸른색", code: 7 },
  { name: "세라", role: "정원 기록관", color: "보라색", code: 4 },
  { name: "오르", role: "신호 정비사", color: "금색", code: 9 },
] as const;
export type GameState = {
  caseKey: string;
  culprit: number;
  votes: Record<string, number>;
  chat: { name: string; content: string }[];
};
export function cluesFor(culprit: number) {
  const suspect = SUSPECTS[culprit];
  return [
    `목격 기록: 물건을 옮긴 항해자의 옷에는 ${suspect.color} 실이 남아 있었어요.`,
    `출입 기록: 물건이 움직인 시각, 출입 배지의 마지막 숫자는 ${suspect.code}였어요.`,
    `관측 카메라: ${suspect.role}의 작업대에서 같은 ${suspect.color} 실과 출입 배지 ${suspect.code}번이 확인됐어요.`,
  ];
}
