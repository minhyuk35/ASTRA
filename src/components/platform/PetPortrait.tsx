"use client";

import { useState, type CSSProperties, type PointerEvent } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { PET_STAGES } from "@/lib/pet-catalog";
import { LUMI_ART, LUMI_PALETTES, type PetReaction } from "./lumi-art";
import "./lumi.css";

export default function PetPortrait({
  stage = 1,
  happy = true,
  compact = false,
  priority = false,
  reaction,
  onPet,
  disabled = false,
}: {
  stage?: number;
  happy?: boolean;
  compact?: boolean;
  priority?: boolean;
  reaction?: PetReaction | null;
  onPet?: () => void;
  disabled?: boolean;
}) {
  const index = Math.max(
    0,
    Math.min(4, Number.isFinite(stage) ? Math.floor(stage) : 0),
  );
  const palette = LUMI_PALETTES[index];
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState<number | null>(null);
  const Root = onPet ? "button" : "div";
  const pose = reaction?.pose ?? "idle";
  const style = {
    "--lumi-light": palette.light,
    "--lumi-glow": palette.glow,
  } as CSSProperties;

  function follow(event: PointerEvent<HTMLElement>) {
    if (compact || reduced || event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    event.currentTarget.style.setProperty("--lumi-look-x", `${x * 9}deg`);
    event.currentTarget.style.setProperty("--lumi-look-y", `${-y * 6}deg`);
  }
  function reset(event: PointerEvent<HTMLElement>) {
    event.currentTarget.style.setProperty("--lumi-look-x", "0deg");
    event.currentTarget.style.setProperty("--lumi-look-y", "0deg");
  }

  return (
    <Root
      type={onPet ? "button" : undefined}
      disabled={onPet ? disabled : undefined}
      className={`pet-portrait lumi-portrait ${compact ? "lumi-portrait--compact" : ""} ${onPet ? "lumi-pettable" : ""}`}
      data-stage={index}
      data-pose={pose}
      data-happy={happy}
      role={onPet ? undefined : "img"}
      aria-label={
        onPet
          ? `${PET_STAGES[index].name} 쓰다듬기`
          : `${PET_STAGES[index].name}의 모습`
      }
      onClick={onPet}
      onPointerMove={follow}
      onPointerLeave={reset}
      style={style}
    >
      <span className="lumi-aura" aria-hidden="true" />
      <span className="lumi-shadow" aria-hidden="true" />
      <span className="lumi-orbit lumi-orbit--one" aria-hidden="true" />
      {index >= 2 && (
        <span className="lumi-orbit lumi-orbit--two" aria-hidden="true" />
      )}
      <span className="lumi-parallax" aria-hidden="true">
        <span className="lumi-idle">
          <span className="lumi-sprite" key={reaction?.id ?? "idle"}>
            <AnimatePresence initial={false}>
              <motion.span
                key={index}
                className="lumi-art-layer"
                initial={
                  reduced
                    ? false
                    : { opacity: 0, scale: 0.9, filter: "blur(7px)" }
                }
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={
                  reduced
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 1.07, filter: "blur(9px)" }
                }
                transition={{
                  duration: reduced ? 0 : 0.65,
                  ease: [0.2, 0.7, 0.2, 1],
                }}
              >
                {failed === index ? (
                  <span className="lumi-image-error">
                    별빛 그림을 불러오지 못했어요.
                  </span>
                ) : (
                  <Image
                    src={LUMI_ART[index]}
                    alt=""
                    fill
                    sizes={
                      compact
                        ? "(max-width: 640px) 76px, 160px"
                        : "(max-width: 640px) 340px, (max-width: 1000px) 480px, 520px"
                    }
                    placeholder="blur"
                    quality={compact ? 80 : 90}
                    priority={priority}
                    draggable={false}
                    onError={() => setFailed(index)}
                    style={{ objectFit: "contain" }}
                  />
                )}
              </motion.span>
            </AnimatePresence>
          </span>
        </span>
      </span>
      {!compact && (
        <span className="lumi-stardust" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <i
              key={i}
              style={
                {
                  "--spark": i,
                  "--spark-size": `${10 + (i % 3) * 3}px`,
                  "--spark-top": `${18 + (i % 3) * 16}%`,
                } as CSSProperties
              }
            >
              ✧
            </i>
          ))}
        </span>
      )}
      {!compact && reaction && pose !== "idle" && (
        <span
          className="lumi-action-effects"
          key={reaction.id}
          aria-hidden="true"
        >
          {pose === "rest" ? (
            <span className="lumi-sleep">
              <i>z</i>
              <i>z</i>
              <i>Z</i>
            </span>
          ) : (
            <span className="lumi-particles">
              {Array.from({ length: pose === "evolve" ? 16 : 7 }, (_, i) => (
                <i
                  key={i}
                  style={
                    {
                      "--particle": i,
                      "--particle-angle": `${i * (pose === "evolve" ? 22.5 : 51.4)}deg`,
                    } as CSSProperties
                  }
                >
                  {pose === "pet" ? "♥" : pose === "feed" ? "✧" : "✦"}
                </i>
              ))}
            </span>
          )}
          {pose === "evolve" && (
            <>
              <span className="lumi-evolution-wave" />
              <span className="lumi-evolution-wave lumi-evolution-wave--second" />
            </>
          )}
        </span>
      )}
      {onPet && (
        <span className="lumi-touch-hint" aria-hidden="true">
          살짝 쓰다듬어 주세요
        </span>
      )}
    </Root>
  );
}
