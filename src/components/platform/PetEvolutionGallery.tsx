"use client";

import { useEffect, useRef, useState } from "react";
import { PET_STAGES } from "@/lib/pet-catalog";
import { LUMI_PALETTES } from "./lumi-art";
import PetPortrait from "./PetPortrait";

export default function PetEvolutionGallery({
  currentStage,
}: {
  currentStage: number | null;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (selected === null) return;
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, [selected]);

  function close() {
    dialog.current?.close();
    setSelected(null);
    returnFocus.current?.focus();
  }

  return (
    <>
      <div className="evolution-track lumi-evolution-track">
        {PET_STAGES.map((stage, index) => (
          <button
            type="button"
            key={stage.name}
            className={`evolution-step ${currentStage !== null && index <= currentStage ? "reached" : ""} ${index === currentStage ? "current" : ""}`}
            aria-label={`${stage.name} 모습 크게 보기`}
            onClick={(event) => {
              returnFocus.current = event.currentTarget;
              setSelected(index);
            }}
          >
            <span className="lumi-evolution-number">0{index + 1}</span>
            <PetPortrait stage={index} compact />
            <span className="lumi-evolution-name">{stage.name}</span>
            <span className="lumi-evolution-xp">
              {stage.xp.toLocaleString()} XP
            </span>
            <span className="lumi-evolution-view">크게 보기 ↗</span>
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        className="lumi-gallery-dialog astra-platform"
        aria-labelledby="lumi-gallery-title"
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        onKeyDown={(event) => {
          if (selected === null) return;
          if (event.key === "ArrowRight") {
            event.preventDefault();
            setSelected((selected + 1) % 5);
          }
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            setSelected((selected + 4) % 5);
          }
        }}
      >
        {selected !== null && (
          <div className="lumi-gallery-body">
            <header>
              <div>
                <p className="eyebrow">LUMI · EVOLUTION COLLECTION</p>
                <h2 id="lumi-gallery-title">{PET_STAGES[selected].name}</h2>
              </div>
              <button
                type="button"
                className="lumi-gallery-close"
                onClick={close}
                aria-label="진화 미리보기 닫기"
                autoFocus
              >
                ✕
              </button>
            </header>
            <div className={`lumi-gallery-art lumi-gallery-art--${selected}`}>
              <button
                type="button"
                className="lumi-gallery-arrow"
                aria-label="이전 진화 모습"
                onClick={() => setSelected((selected + 4) % 5)}
              >
                ‹
              </button>
              <PetPortrait stage={selected} priority />
              <button
                type="button"
                className="lumi-gallery-arrow"
                aria-label="다음 진화 모습"
                onClick={() => setSelected((selected + 1) % 5)}
              >
                ›
              </button>
            </div>
            <p className="lumi-gallery-subtitle">
              {PET_STAGES[selected].title}
            </p>
            <div className="lumi-gallery-dots" aria-label="진화 단계 선택">
              {PET_STAGES.map((item, index) => (
                <button
                  type="button"
                  key={item.name}
                  className={selected === index ? "selected" : ""}
                  aria-label={`${item.name} 선택`}
                  aria-pressed={selected === index}
                  onClick={() => setSelected(index)}
                  style={{ background: LUMI_PALETTES[index].light }}
                />
              ))}
            </div>
            <p className="lumi-gallery-description">
              {selected === 0
                ? "아직 깨어나지 않은 작은 별. 따뜻한 보살핌으로 첫 신호를 보내주세요."
                : `성장 ${PET_STAGES[selected].xp.toLocaleString()} XP · 보살핌 ${PET_STAGES[selected].care}회 · 탐험 ${PET_STAGES[selected].adventures}회`}
            </p>
            <p className="muted">
              진화 후 모습을 미리 감상하는 공간이에요. 내 루미의 성장 상태는
              바뀌지 않아요.
            </p>
          </div>
        )}
      </dialog>
    </>
  );
}
