"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { GameState } from "@/utils/game/constants";

const safePositions = [
  { left: "2.6%", top: "19%" },
  { right: "2.6%", top: "24%" },
  { left: "2.6%", bottom: "18%" },
  { right: "2.6%", bottom: "17%" },
];

function randomDelay(min: number, max: number) {
  return Math.floor(min + Math.random() * (max - min));
}

export function RandomWarningLight({
  enabled,
  gameState,
  triggeredAt,
}: {
  enabled: boolean;
  gameState: GameState;
  triggeredAt: string | null;
}) {
  const [visible, setVisible] = useState(false);
  const [positionIndex, setPositionIndex] = useState(0);
  const lastTrigger = useRef<string | null>(null);
  const offTimer = useRef<number | null>(null);

  const flash = useCallback(() => {
    setPositionIndex((current) => {
      const selected = Math.floor(Math.random() * safePositions.length);
      return selected === current ? (selected + 1) % safePositions.length : selected;
    });
    setVisible(true);
    if (offTimer.current !== null) window.clearTimeout(offTimer.current);
    offTimer.current = window.setTimeout(() => {
      setVisible(false);
      offTimer.current = null;
    }, 220);
  }, []);

  useEffect(() => {
    if (!enabled || gameState !== "ACTIVE") {
      if (offTimer.current !== null) {
        window.clearTimeout(offTimer.current);
        offTimer.current = null;
      }
      return;
    }

    let active = true;
    let timeoutId = 0;
    const schedule = () => {
      timeoutId = window.setTimeout(() => {
        if (!active) return;
        flash();
        schedule();
      }, randomDelay(12_000, 28_000));
    };
    schedule();

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      if (offTimer.current !== null) {
        window.clearTimeout(offTimer.current);
        offTimer.current = null;
      }
    };
  }, [enabled, flash, gameState]);

  useEffect(() => {
    if (lastTrigger.current === null) {
      lastTrigger.current = triggeredAt;
      return;
    }

    if (
      triggeredAt &&
      triggeredAt !== lastTrigger.current &&
      enabled &&
      gameState === "ACTIVE"
    ) {
      flash();
    }
    lastTrigger.current = triggeredAt;
  }, [enabled, flash, gameState, triggeredAt]);

  if (!enabled || gameState !== "ACTIVE") return null;

  return (
    <span
      aria-hidden="true"
      className={`projector-warning-light${visible ? " is-visible" : ""}`}
      style={safePositions[positionIndex]}
    />
  );
}
