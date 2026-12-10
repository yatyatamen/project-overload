"use client";

import { useEffect, useRef, useState } from "react";
import type { GameState } from "@/utils/game/constants";

const signalWords = [
  ["-", "....", "."],
  ["...", "-", ".-", ".-."],
  ["..", "..."],
  [".-"],
  ["-.-", ".", "-.--"],
];

type Pulse = { duration: number; gap: number };

function getPulses(): Pulse[] {
  const pulses: Pulse[] = [];

  signalWords.forEach((word, wordIndex) => {
    word.forEach((letter, letterIndex) => {
      Array.from(letter).forEach((symbol, symbolIndex) => {
        const lastSymbol = symbolIndex === letter.length - 1;
        const lastLetter = letterIndex === word.length - 1;
        const lastWord = wordIndex === signalWords.length - 1;
        pulses.push({
          duration: symbol === "." ? 500 : 1500,
          gap: !lastSymbol ? 500 : lastLetter ? (lastWord ? 0 : 3500) : 1500,
        });
      });
    });
  });

  return pulses;
}

const pulses = getPulses();

export function RedIndicator({
  gameState,
  morseWarning,
  signalAvailable,
  textFallbackAvailable,
}: {
  gameState: GameState;
  morseWarning: boolean;
  signalAvailable: boolean;
  textFallbackAvailable: boolean;
}) {
  const [playing, setPlaying] = useState(false);
  const [lightOn, setLightOn] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [slow, setSlow] = useState(false);
  const autoStarted = useRef(false);
  const released = signalAvailable;
  const canPlay = signalAvailable && gameState === "ACTIVE";

  useEffect(() => {
    if (
      !signalAvailable ||
      gameState === "READY" ||
      gameState === "STOPPED"
    ) {
      autoStarted.current = false;
      return;
    }

    if (canPlay && !autoStarted.current) {
      autoStarted.current = true;
      const startTimer = window.setTimeout(() => setPlaying(true), 0);
      return () => window.clearTimeout(startTimer);
    }
  }, [canPlay, gameState, signalAvailable]);

  useEffect(() => {
    if (
      !playing ||
      !canPlay ||
      !released
    ) return;

    let active = true;
    let timeout: number | undefined;
    function wait(duration: number) {
      return new Promise<void>((resolve) => {
        timeout = window.setTimeout(resolve, duration);
      });
    }

    async function playOnce() {
      for (const pulse of pulses) {
        if (!active) return;
        setLightOn(true);
        await wait(pulse.duration * (slow ? 2 : 1));
        if (!active) return;
        setLightOn(false);
        if (pulse.gap > 0) await wait(pulse.gap * (slow ? 2 : 1));
      }
      if (active) setPlaying(false);
    }

    void playOnce();
    return () => {
      active = false;
      if (timeout !== undefined) window.clearTimeout(timeout);
      setLightOn(false);
    };
  }, [canPlay, playing, released, replayKey, slow]);

  function replay() {
    if (!canPlay || !signalAvailable) return;
    setLightOn(false);
    setPlaying(true);
    setReplayKey((current) => current + 1);
  }

  return (
    <div className="signal-controls signal-controls-overview" aria-label="MORSE-S1 signal">
      {morseWarning && !released && (
        <p className="panel-copy" role="status">MORSE-S1 begins at T+12:30.</p>
      )}
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`signal-light h-3 w-3 rounded-full bg-red-600 ${
            lightOn && canPlay && released
              ? "is-lit shadow-[0_0_10px_3px_rgba(220,38,38,0.65)]"
              : "opacity-40"
          }`}
        />
        <button className="secondary-action" disabled={!canPlay || playing} onClick={replay} type="button">
          REPLAY
        </button>
        <button
          aria-pressed={slow}
          className="secondary-action"
          disabled={!canPlay || playing}
          onClick={() => setSlow((current) => !current)}
          type="button"
        >
          {slow ? "NORMAL SPEED" : "SLOW"}
        </button>
        <button
          className="secondary-action"
          disabled={!playing}
          onClick={() => {
            setPlaying(false);
            setLightOn(false);
          }}
          type="button"
        >
          STOP
        </button>
      </div>
      {textFallbackAvailable && (
        <p className="panel-copy mt-3" aria-label="Morse sequence in static text; not decoded">
          STATIC MORSE · {signalWords.map((word) => word.join(" ")).join(" / ")}
        </p>
      )}
    </div>
  );
}
