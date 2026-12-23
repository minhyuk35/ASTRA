"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";

export default function GuestAccessNotice() {
  const { status } = useSession();
  if (status !== "unauthenticated") return null;

  return (
    <aside className="mx-8 mt-5 border border-white/10 px-4 py-3 text-xs leading-6 text-white/55 md:mx-14">
      비회원도 정거장과 커뮤니티를 둘러볼 수 있어요. 루미 육성·글쓰기·포인트
      활동은 ASTRA 계정으로 시작하세요.{" "}
      <Link
        href="/auth/login"
        className="text-blue-300/80 underline underline-offset-4"
      >
        로그인
      </Link>
    </aside>
  );
}
