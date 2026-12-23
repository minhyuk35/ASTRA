"use client";

import { getProviders, signIn } from "next-auth/react";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import NativeAuthForm from "@/components/platform/NativeAuthForm";

export default function SignupPage() {
  const [discordEnabled, setDiscordEnabled] = useState(false);
  useEffect(() => {
    getProviders().then((providers) => setDiscordEnabled(!!providers?.discord)).catch(() => {});
  }, []);
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6" style={{ background: "#050508" }}>
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(1px 1px at 18% 22%, rgba(180,215,255,0.25) 0%, transparent 100%), radial-gradient(1px 1px at 62% 55%, rgba(180,215,255,0.18) 0%, transparent 100%), radial-gradient(1px 1px at 80% 12%, rgba(180,215,255,0.20) 0%, transparent 100%), radial-gradient(1px 1px at 35% 78%, rgba(180,215,255,0.15) 0%, transparent 100%), radial-gradient(1px 1px at 91% 40%, rgba(180,215,255,0.22) 0%, transparent 100%)",
        }}
        aria-hidden="true"
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-sm relative z-10"
      >
        {/* Logo */}
        <div className="flex items-center gap-3 mb-14">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
            <path d="M8 1.5L14.5 14H1.5L8 1.5Z" stroke="rgba(80,165,255,0.70)" strokeWidth="1" strokeLinejoin="round" />
          </svg>
          <Link href="/" className="text-white/35 text-[10px] font-light hover:text-white/60 transition-colors" style={{ letterSpacing: "0.48em" }}>
            ASTRA
          </Link>
        </div>

        <h1
          className="text-white font-light mb-2 leading-tight"
          style={{ fontFamily: "var(--font-display, Georgia, serif)", fontSize: "2.6rem", letterSpacing: "-0.02em" }}
        >
          Join the<br />signal.
        </h1>
        <p className="text-white/30 text-xs font-light mb-12" style={{ letterSpacing: "0.12em" }}>
          Already have an account?{" "}
          <Link href="/auth/login" className="text-white/55 hover:text-white/80 transition-colors underline underline-offset-2">
            Sign in
          </Link>
        </p>

        <NativeAuthForm signup />
        {discordEnabled && <button
          disabled={!discordEnabled}
          onClick={() => {
            sessionStorage.setItem("pending_auth", "1");
            signIn("discord", { callbackUrl: "/station" });
          }}
          className="w-full py-3.5 flex items-center justify-center gap-3 text-[10px] font-light transition-all duration-200 hover:bg-[rgba(255,255,255,0.05)] active:scale-[0.99]"
          style={{ letterSpacing: "0.32em", color: "rgba(255,255,255,0.60)", border: "1px solid rgba(255,255,255,0.12)" }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="rgba(255,255,255,0.60)" aria-hidden="true">
            <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
          </svg>
          CONTINUE WITH DISCORD
        </button>}


        <Link
          href="/"
          className="mt-5 flex min-h-11 items-center justify-center text-xs font-light text-white/55 transition-colors hover:text-white/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
          style={{ letterSpacing: "0.06em" }}
        >
          로그인 없이 둘러보기
        </Link>

        <p className="text-white/15 text-[9px] font-light text-center mt-8" style={{ letterSpacing: "0.12em", lineHeight: 1.8 }}>
          프로필 소개와 작성한 게시글은 공개돼요. 비밀번호와 개인 쪽지는 공개되지 않아요.
        </p>
      </motion.div>

      <div
        className="fixed bottom-0 left-0 right-0 h-px"
        style={{ background: "linear-gradient(to right, transparent, rgba(80,150,255,0.12), transparent)" }}
        aria-hidden="true"
      />
    </div>
  );
}
