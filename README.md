<div align="center">

<img src="public/space-bg.jpg" alt="ASTRA" width="100%" style="border-radius:12px;margin-bottom:16px" />


# ASTRA

**디스코드 커뮤니티를 위한 우주 테마 풀스택 웹 플랫폼**

행성 기반 3D 네비게이션, 길드 시스템, 자체 경제 생태계, Discord OAuth까지<br>
커뮤니티 운영에 필요한 모든 것을 하나의 웹 플랫폼으로 통합했습니다.

[![Next.js](https://img.shields.io/badge/Next.js_14-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![NextAuth](https://img.shields.io/badge/NextAuth.js-000000?style=for-the-badge&logo=auth0&logoColor=white)](https://next-auth.js.org/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

🔗 **[astra.sign-company.co.kr](https://astra.sign-company.co.kr)**

</div>

---

## 개요

### 웹 커뮤니티 확장 (2026-10-28)

**Discord 없이 가입하고 즐기는 웹 플랫폼**으로 확장했습니다. `/station`에서 시작하세요. 자체 이메일·비밀번호 가입, 별여우 루미 한 종의 5단계 진화, 먹이·방 상점, 출석·퀘스트·포인트, 개발·외주·홍보·친목 허브, 공동 탐험, 친구와 하는 웹 추리, 비공개 문의와 10가지 AI 도구를 제공합니다.

- [구현된 기능·육성 규칙·설정·검증](docs/PLATFORM.md)
- [추가 콘텐츠 기획 12가지](docs/NEXT-IDEAS.md)
- 관련 봇의 선택 연동: `D:\GitHub\SIGN_Bot\docs\ASTRA-WEB.md`

아래 소개에는 기존 Discord 플랫폼의 기능도 함께 기록되어 있습니다. 현재 웹 콘텐츠와 실제 동작 범위는 위 구현 안내를 참고하세요.

ASTRA는 Discord 커뮤니티를 위해 설계한 우주 테마 커뮤니티 플랫폼입니다. 단순 소개 페이지가 아닌, 길드 결성·포인트 경제·공지 게시판·실시간 채팅·프로필까지 실제 커뮤니티 운영에 필요한 기능을 웹에서 통합 제공합니다.

메인 화면은 React Three Fiber로 구현된 **3D 태양계**로, 각 행성이 커뮤니티의 기능 영역과 1:1 매핑되는 인터랙티브 네비게이션 역할을 합니다.

---

## 주요 기능

### 🪐 3D 태양계 네비게이션

행성 8개가 각각 커뮤니티 기능으로 연결되는 횡스크롤 3D 메인 화면. 행성들은 스프라이트 기반으로 렌더링되며 각기 다른 속도와 진폭의 밥(bobbing) 애니메이션을 가집니다. 지구(Earth) 행성에는 TopoJSON 데이터 기반의 실시간 세계 지도가 구형 메시 위에 렌더링됩니다.

| 행성 | 연결 기능 |
|------|-----------|
| Mercury | 출석 체크 & 포인트 |
| Venus | MoneyLab (자체 화폐 경제) |
| Earth | 커뮤니티 게시판 |
| Mars | 길드 시스템 |
| Jupiter | 루미 & AI · 웹 추리 |
| Saturn | 이벤트 & 공지 |
| Uranus | 유저 프로필 |
| Neptune | 포트폴리오 |

### 👥 길드 시스템

유저가 직접 길드를 만들고 멤버를 초대하는 팀 기반 기능. 길드별 채팅, 기부(포인트 기여), 출석 등의 활동으로 길드 XP와 레벨을 올릴 수 있습니다. LEADER / SUBLEADER / MEMBER 권한 구조로 운영됩니다.

### 💰 MoneyLab (포인트 경제)

웹 활동 포인트 시스템. 출석, 퀘스트, 게시판, 펫·공동 탐험과 추리 게임으로 포인트를 획득하고 펫 먹이·방, 프로필 아이템, 허브 추천 노출에 사용합니다. MoneyLab에는 실제 잔액과 보상·구매 기록을 표시합니다. 기존 Discord 포인트 전환은 PostgreSQL 모드의 별도 선택 연결이며 로컬 모드에서는 비활성화합니다.

### 📢 공지 시스템

NOTICE / EVENT / UPDATE 세 카테고리의 공지를 게시하고, 유저가 댓글을 달면 매니저가 대댓글로 공식 응답하는 구조입니다. 공지 작성 시 Discord 웹훅으로 서버에 자동 전송됩니다. 핀 고정, 기간 설정(startsAt / endsAt) 기능을 지원합니다.

### 💬 메신저 & 길드 채팅

유저 간 쪽지(Message), 길드 초대, 가입 신청 등 알림을 인앱 메신저로 처리합니다. 길드 채팅은 길드 멤버 전용 실시간 채팅방을 제공합니다.

### 🪐 Space Notes

3D 우주 공간에 유저가 남기는 부유 메모 기능. 각 노트는 좌표(posX, posY)를 갖고 공간에 배치됩니다.

### 🏅 프로필 & 배지

Discord 아바타와 핸들이 자동 동기화되는 유저 프로필. Roblox 계정 연동, 방명록(ProfileMessage), 활동 기반으로 획득하는 뱃지 시스템을 포함합니다.

### 🛡️ 어드민 & 매니저 패널

별도 인증 계층이 있는 관리자 페이지. 유저 관리, 공지 작성, 매니저 권한 부여, 행성 노드 내용 수정(PlanetNode)이 가능합니다. 매니저는 카테고리별로 관리 범위(managerScope)를 지정할 수 있습니다.

---

## 기술 스택

| 분류 | 기술 |
|------|------|
| 프레임워크 | Next.js 14 (App Router) |
| 언어 | TypeScript |
| 3D 렌더링 | Three.js · React Three Fiber · @react-three/drei |
| 지도 데이터 | TopoJSON · world-atlas |
| 애니메이션 | Framer Motion · GSAP |
| ORM | Prisma |
| 데이터베이스 | SQLite (기본 로컬) · PostgreSQL (선택) |
| 인증 | 웹 자체 가입 · NextAuth.js v4 · 선택 OAuth |
| 스타일 | Tailwind CSS v3 |

---

## 데이터베이스 스키마

Prisma 기반 PostgreSQL 스키마. NextAuth 표준 테이블 위에 커뮤니티 전용 모델이 구성됩니다.

```
User              유저 · 닉네임 · 역할 · 포인트 · 배지
Guild             길드 · 레벨 · XP · 정원
GuildMember       길드 멤버십 (LEADER / SUBLEADER / MEMBER)
GuildChatMessage  길드 채팅
Post              게시판 (FREE / QUESTION / NOTICE / REVIEW)
Comment           댓글 · 대댓글 (self-relation)
Announcement      공지 (NOTICE / EVENT / UPDATE)
AnnComment        공지 댓글 · 매니저 대댓글
Message           인앱 메신저 (초대 · 신청 · 시스템 알림)
Attendance        출석 (userId + date 복합 유니크)
SGCPrice          자체 화폐 시세 기록
UserInventory     아이템 인벤토리
UserBadge         배지 보유 내역
SpaceNote         3D 공간 부유 메모
PlanetNode        행성별 포트폴리오 노드 (어드민 편집)
RobloxLink        Roblox 계정 연동
ProfileMessage    프로필 방명록
```

---

## 프로젝트 구조

```
src/
├── app/
│   ├── page.tsx                      # 메인 (3D 태양계 + 히어로)
│   ├── api/
│   │   ├── auth/[...nextauth]/       # Discord OAuth (NextAuth)
│   │   ├── guilds/[slug]/            # 길드 CRUD · 채팅 · 기부 · 출석
│   │   ├── announcements/            # 공지 · 댓글 · 대댓글
│   │   ├── discord-points/           # Discord 봇 포인트 조회
│   │   └── admin/                    # 어드민 전용 엔드포인트
│   ├── admin/                        # 어드민 UI
│   └── manager/                      # 매니저 UI
├── components/
│   ├── SolarSystem.tsx               # 3D 태양계 메인 씬
│   ├── SceneCanvas.tsx               # R3F Canvas 래퍼
│   ├── HeroSection.tsx               # 랜딩 히어로
│   ├── FeaturesSection.tsx           # 기능 소개
│   ├── Navigation.tsx                # 글로벌 네비게이션
│   ├── LoadingSequence.tsx           # 초기 로딩 시퀀스
│   └── GlitchOverlay.tsx             # 글리치 비주얼 효과
├── hooks/                            # 공통 커스텀 훅
├── lib/                              # 유틸 · 애니메이션 · 배지 정의
└── types/                            # 공통 타입 정의
```

---

## 환경 변수

기본 실행은 **로컬 SQLite**입니다. DB 서버·유료 서비스·OAuth 키 없이 비회원으로 메인, 게시판, 공지, 길드, 우주 편지, MoneyLab과 상점을 둘러볼 수 있습니다. 글쓰기·구매·길드 가입·개인 쪽지·계정 설정은 기존 인증을 유지합니다.

```powershell
npm install
npm run dev
```

`dev`가 Prisma Client와 SQLite 테이블을 자동으로 준비합니다. 기본 주소는 `http://localhost:3000`, 데이터 파일은 `prisma/local/astra.db`입니다. 재실행해도 데이터는 유지됩니다. 로컬 DB·생성 스키마·서명 시크릿은 Git에서 제외합니다.

기존 원격 DB의 데이터가 자동 복사되는 것은 아닙니다. 새 로컬 DB는 비어 있으므로 화면 확인용 데이터가 필요하면 다음 명령을 한 번 실행하세요. 샘플 제목에는 `[로컬 샘플]`이 표시되며 반복 실행해도 중복되지 않습니다.

```powershell
npm run db:seed
```

환경 변수를 바꾸려면 `.env.example`을 `.env.local`로 복사하세요. 기본 로컬 실행에는 복사가 필요하지 않습니다. `NEXTAUTH_SECRET`이 없으면 로컬 전용 랜덤 시크릿을 `prisma/local/auth-secret`에 생성해 재사용합니다. Google 로그인은 Google OAuth 키를 설정한 경우에만 활성화됩니다.

| 명령 | 동작 |
|------|------|
| `npm run db:setup` | 선택된 DB의 Client 생성 및 테이블 반영 |
| `npm run db:push` | 선택된 DB의 테이블 반영 (데이터 손실 자동 승인 없음) |
| `npm run db:seed` | 로컬 DB에만 샘플 공지·게시글·빈 길드 생성 |
| `npm run build` | Client 생성 및 빌드 (DB 데이터·스키마 변경 없음) |
| `npm start` | 로컬 테이블 확인 후 빌드된 서버 실행 |
| `npm run typecheck` | TypeScript 검사 |
| `npm run smoke` | 실행 중인 서버의 비회원 조회 및 인증 경계 검사 |

`ASTRA_SMOKE_URL`로 스모크 검사 주소를 지정할 수 있습니다. 기본값은 `http://localhost:3000`입니다.

로컬 DB의 로그인 세션·게시글 저장·포인트 트랜잭션도 검사하려면 PowerShell에서 `$env:ASTRA_SMOKE_LOCAL_WRITES='1'`을 설정한 뒤 `npm run smoke`를 실행하세요. 외부 OAuth 없이 임시 일반 유저와 세션으로 검사하고 종료 시 제거합니다. 로컬 모드의 localhost 서버만 허용합니다.

### 원격 PostgreSQL로 전환

**`ASTRA_DB_MODE=postgres`를 명시한 경우에만** 원격 DB를 사용합니다. 예전 `DATABASE_URL`이 남아 있어도 로컬 모드에서는 사용하지 않습니다. PostgreSQL 전환 시 `.env.local`에 모드와 URL을 설정하고 `npm run db:setup`, `npm run build`를 다시 실행하세요. 실행 중인 서버는 먼저 종료하세요. 서로 다른 DB 사이의 데이터 이전은 별도로 해야 합니다.

원본 `prisma/schema.prisma`는 PostgreSQL용으로 보존합니다. 로컬 스키마는 명령 실행 시 원본에서 자동 생성하며 `prisma/local/schema.prisma`를 직접 수정하지 않습니다.

### Discord 봇 연동 범위

관련 봇 저장소는 `D:\GitHub\SIGN_Bot`입니다. 봇 자체에는 SQLite 지원이 있지만, 현재 웹↔봇의 포인트 환전·역할 지급 큐·환불 연결은 PostgreSQL SQL로 구현되어 있습니다. 따라서 **웹 로컬 모드에서는 봇 DB 연결·포인트 환전·Discord 역할 구매를 비활성화**합니다. 웹 게시판·길드·프로필 아이템 등은 SQLite를 사용합니다. 실제 Discord 역할 지급이나 봇 기동은 로컬 실행에 포함되지 않습니다.

SQLite 배포는 쓰기 가능한 영속 디스크가 있는 단일 서버를 전제로 합니다. Vercel 같은 임시 파일 시스템에는 이 로컬 설정을 그대로 배포하지 마세요. 이 변경으로 운영 사이트가 자동 배포되지는 않습니다.

AI 기능 조사와 기획은 [docs/AI-PLAN.md](docs/AI-PLAN.md)에 정리했습니다.
현재 AI 기능 구현과 예산 설정은 [docs/PLATFORM.md](docs/PLATFORM.md)에 정리했습니다. `OPENAI_API_KEY`는 `.env.local`에만 저장하며 기본 비회원 안내에는 유료 호출이 없습니다.

`npm run build`는 DB 스키마를 변경하지 않습니다. 스키마를 반영할 때는 DB 연결을 확인한 뒤 `npm run db:push`를 별도로 실행하세요.

```env
ASTRA_DB_MODE=local    # 기본값. 원격 DB를 쓸 때만 postgres
DATABASE_URL=          # PostgreSQL 모드에서만 사용
DIRECT_URL=            # 선택: PostgreSQL 스키마 변경용 직접 연결
NEXTAUTH_SECRET=       # NextAuth 서명 시크릿
NEXTAUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=      # Google 로그인 (선택)
GOOGLE_CLIENT_SECRET=  # Google 로그인 (선택)
DISCORD_CLIENT_ID=     # Discord OAuth 앱 ID
DISCORD_CLIENT_SECRET= # Discord OAuth 시크릿
DISCORD_BOT_TOKEN=     # 봇 API 조회용 (포인트 연동)
DISCORD_DATABASE_URL=  # PostgreSQL 모드의 봇 포인트 DB
```
