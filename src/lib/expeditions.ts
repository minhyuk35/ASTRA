export const MISSIONS = [
  {
    key: "signal",
    title: "고요한 위성의 신호",
    subtitle: "끊어진 관측소의 전력을 복구하세요",
    icon: "⌁",
    color: "#96c8ff",
    energy: 12,
    reward: 35,
    contribution: 15,
    story:
      "세 번의 신호를 연결하자 작은 관측소에 불이 켜졌어요. 은하 지도에 새로운 점이 생겼습니다.",
    questions: [
      {
        prompt:
          "정거장 전력이 8이고 통신에 3, 산소 공급에 4가 필요해요. 남는 전력은?",
        choices: ["1", "2", "3"],
        answer: 0,
      },
      {
        prompt: "긴급 신호가 같은 간격으로 반복돼요. 2, 4, 8 다음은?",
        choices: ["10", "12", "16"],
        answer: 2,
      },
      {
        prompt: "돌아갈 배터리가 부족한 동료를 만났어요. 함께 돌아가는 방법은?",
        choices: ["그냥 떠난다", "예비 전력을 나눈다", "신호를 끈다"],
        answer: 1,
      },
    ],
  },
  {
    key: "garden",
    title: "달의 정원",
    subtitle: "성운 식물의 첫 싹을 지켜주세요",
    icon: "❋",
    color: "#a7dac9",
    energy: 10,
    reward: 30,
    contribution: 12,
    story:
      "루미가 조심스럽게 물방울을 옮겼어요. 달의 정원에서 빛나는 첫 싹이 자랐습니다.",
    questions: [
      {
        prompt: "물 6병을 화분 3개에 똑같이 나누면 하나에 몇 병?",
        choices: ["1", "2", "3"],
        answer: 1,
      },
      {
        prompt: "그늘 식물이 너무 밝은 빛에 시들었어요. 무엇을 바꿀까요?",
        choices: ["빛을 더 강하게", "물을 모두 없애기", "부드러운 그늘 만들기"],
        answer: 2,
      },
      {
        prompt: "세 팀이 하루에 씨앗 2개씩 심어요. 하루 총 씨앗은?",
        choices: ["6", "5", "4"],
        answer: 0,
      },
    ],
  },
  {
    key: "archive",
    title: "잃어버린 코드 기록실",
    subtitle: "별의 기록을 다시 정렬하세요",
    icon: "⌘",
    color: "#c4acff",
    energy: 15,
    reward: 40,
    contribution: 18,
    story:
      "흩어진 코드를 연결하자 오래된 탐험가들의 항해 일지가 돌아왔어요. 우리 이름도 그 옆에 기록됩니다.",
    questions: [
      {
        prompt: "같은 보상 요청이 두 번 왔어요. 안전한 처리는?",
        choices: ["두 번 지급", "요청 ID로 중복 확인", "모두 삭제"],
        answer: 1,
      },
      {
        prompt: "배열 [별, 달, 해]의 첫 번째 요소는?",
        choices: ["달", "해", "별"],
        answer: 2,
      },
      {
        prompt: "팀원의 비밀 API 키를 발견했어요. 어디에 보관할까요?",
        choices: ["서버 환경 변수", "공개 게시글", "프로필 소개"],
        answer: 0,
      },
    ],
  },
] as const;
export { CHAPTERS } from "@/lib/expedition-catalog";
