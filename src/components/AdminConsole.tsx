"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { GAME_DURATION_SECONDS, MORSE_SIGNAL_RELEASE_SECONDS } from "@/utils/game/constants";

type GameState = "READY" | "ACTIVE" | "PAUSED" | "STOPPED" | "COMPLETED";
type AdminData = {
  board: {
    game_state: GameState;
    elapsed_seconds: number;
    morse_signal_start_seconds: number;
  };
};
type GameAction = "start_game" | "restart_game" | "pause_game" | "resume_game" | "end_game";

function isGameState(value: unknown): value is GameState {
  return ["READY", "ACTIVE", "PAUSED", "STOPPED", "COMPLETED"].includes(String(value));
}

function isAdminData(value: unknown): value is AdminData {
  if (!value || typeof value !== "object" || !("board" in value)) return false;
  const board = value.board;
  if (!board || typeof board !== "object") return false;
  return "game_state" in board
    && isGameState(board.game_state)
    && "elapsed_seconds" in board
    && typeof board.elapsed_seconds === "number"
    && "morse_signal_start_seconds" in board
    && typeof board.morse_signal_start_seconds === "number";
}

function formatTime(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function errorMessage(result: unknown, fallback: string) {
  if (
    result &&
    typeof result === "object" &&
    "error" in result &&
    typeof result.error === "string"
  ) {
    return result.error;
  }
  return fallback;
}

export function AdminConsole() {
  const router = useRouter();
  const [data, setData] = useState<AdminData | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [operationTimeSeconds, setOperationTimeSeconds] = useState(0);
  const [morseStartSeconds, setMorseStartSeconds] = useState(MORSE_SIGNAL_RELEASE_SECONDS);
  const operationTimeChanged = useRef(false);
  const morseStartChanged = useRef(false);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/admin", { cache: "no-store" });
    const result: unknown = await response.json();
    if (!response.ok) throw new Error(errorMessage(result, "Staff controls could not be loaded."));
    if (!isAdminData(result)) throw new Error("Staff controls returned invalid operation status.");
    setData(result);
    if (!operationTimeChanged.current) {
      setOperationTimeSeconds(result.board.elapsed_seconds);
    }
    if (!morseStartChanged.current) {
      setMorseStartSeconds(result.board.morse_signal_start_seconds);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const load = () =>
      refresh().catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Staff controls could not be loaded.");
        }
      });

    void load();
    const intervalId = window.setInterval(() => void load(), 5000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [refresh]);

  async function perform(action: GameAction, successMessage: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const result: unknown = await response.json();
      if (!response.ok) throw new Error(errorMessage(result, "Staff action failed."));
      await refresh();
      setNotice(successMessage);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Staff action failed.");
    } finally {
      setBusy(false);
    }
  }

  async function seekMorseSignal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "seek_morse_signal",
          startSeconds: morseStartSeconds,
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) throw new Error(errorMessage(result, "MORSE-S1 could not be moved."));
      morseStartChanged.current = false;
      await refresh();
      setNotice(`MORSE-S1 will repeat from T+${formatTime(morseStartSeconds)}.`);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "MORSE-S1 could not be moved.");
    } finally {
      setBusy(false);
    }
  }

  async function seekOperationTime(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "seek_operation_time",
          elapsedSeconds: operationTimeSeconds,
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) throw new Error(errorMessage(result, "Operation time could not be changed."));
      operationTimeChanged.current = false;
      await refresh();
      setNotice(`Operation time advanced to T+${formatTime(operationTimeSeconds)}. Unreleased events move with the clock.`);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Operation time could not be changed.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    try {
      const response = await fetch("/api/restricted-access/logout", { method: "POST" });
      if (!response.ok) throw new Error("Sign out failed.");
      router.replace("/login");
    } catch {
      setError("Sign out failed. Please try again.");
    }
  }

  const state = data?.board.game_state;
  const elapsedMinutes = Math.floor((data?.board.elapsed_seconds ?? 0) / 60);
  const canStop = state === "ACTIVE";
  const canEnd = state === "ACTIVE" || state === "PAUSED" || state === "STOPPED";
  const canSeekOperationTime = state === "ACTIVE" || state === "PAUSED";
  const canSeekMorse = state === "ACTIVE" || state === "PAUSED";
  const startAction =
    state === "PAUSED" ? "resume_game" : state === "COMPLETED" ? "restart_game" : "start_game";
  const startLabel = state === "COMPLETED" ? "RESET & START" : "START";
  const startConfirmation = state === "PAUSED"
    ? "Resume the operation timer?"
    : state === "COMPLETED"
      ? "Reset the completed operation and start a fresh operation?"
      : "Start the scheduled operation now?";

  return (
    <main className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <p className="text-sm font-bold tracking-wider text-emerald-800">HTW PROJECT EVERGREEN</p>
          <h1 className="mt-1 text-3xl font-semibold">Staff Controls</h1>
          <p className="mt-1 text-sm text-zinc-600">Events release automatically after the operation starts.</p>
        </div>
        <button className="rounded-lg border border-zinc-300 px-4 py-2 text-sm" onClick={signOut}>
          Sign out
        </button>
      </header>

      {error && <p className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p>}
      {notice && <p className="mt-5 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-900" role="status">{notice}</p>}

      {!data ? (
        <p className="py-8">Loading staff controls…</p>
      ) : (
        <section className="mt-8 rounded-xl border border-zinc-200 p-6">
          <p className="text-sm text-zinc-600">Operation status</p>
          <p className="mt-1 text-2xl font-semibold">{state}</p>
          <p className="mt-1 text-sm text-zinc-600">Elapsed: T+{elapsedMinutes} minutes</p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              className="rounded-lg bg-emerald-800 px-5 py-3 font-semibold text-white disabled:opacity-50"
              disabled={busy || (state !== "READY" && state !== "PAUSED" && state !== "COMPLETED")}
              onClick={() => {
                if (window.confirm(startConfirmation)) {
                  void perform(
                    startAction,
                    state === "PAUSED"
                      ? "Operation resumed. Events continue on schedule."
                      : state === "COMPLETED"
                        ? "Operation reset and restarted. Events will release on schedule."
                        : "Operation started. Events will release on schedule.",
                  );
                }
              }}
              type="button"
            >
              {startLabel}
            </button>
            <button
              className="rounded-lg border border-amber-400 px-5 py-3 font-semibold text-amber-900 disabled:opacity-50"
              disabled={busy || !canStop}
              onClick={() => {
                if (window.confirm("Stop the timer? You can resume the operation later.")) {
                  void perform("pause_game", "Operation paused.");
                }
              }}
              type="button"
            >
              STOP
            </button>
            <button
              className="rounded-lg border border-red-300 px-5 py-3 font-semibold text-red-800 disabled:opacity-50"
              disabled={busy || !canEnd}
              onClick={() => {
                if (window.confirm("End the operation and mark it completed? This cannot be undone.")) {
                  void perform("end_game", "Operation ended.");
                }
              }}
              type="button"
            >
              END
            </button>
          </div>
        </section>
      )}

      <section className="mt-6 rounded-xl border border-zinc-200 p-6">
        <h2 className="text-lg font-semibold">Operation timing</h2>
        <p className="mt-1 text-sm text-zinc-600">
          Advance the shared clock to move every unreleased event together. Released events stay unchanged; the clock cannot be moved backward.
        </p>
        <form className="mt-4 grid gap-3" onSubmit={seekOperationTime}>
          <label className="grid gap-2 text-sm font-medium" htmlFor="operation-time">
            <span>Advance to T+{formatTime(operationTimeSeconds)}</span>
            <input
              disabled={busy || !canSeekOperationTime}
              id="operation-time"
              max={GAME_DURATION_SECONDS}
              min={0}
              onChange={(event) => {
                operationTimeChanged.current = true;
                setOperationTimeSeconds(Number(event.target.value));
              }}
              step={1}
              type="range"
              value={operationTimeSeconds}
            />
          </label>
          <button
            className="w-fit rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold disabled:opacity-50"
            disabled={
              busy ||
              !canSeekOperationTime ||
              operationTimeSeconds < (data?.board.elapsed_seconds ?? 0)
            }
            type="submit"
          >
            {busy ? "UPDATING…" : "ADVANCE OPERATION TIME"}
          </button>
        </form>
      </section>

      <section className="mt-6 rounded-xl border border-zinc-200 p-6">
        <h2 className="text-lg font-semibold">MORSE-S1 timing</h2>
        <p className="mt-1 text-sm text-zinc-600">
          The public signal loops automatically. Set its game-time start point.
        </p>
        <form className="mt-4 grid gap-3" onSubmit={seekMorseSignal}>
          <label className="grid gap-2 text-sm font-medium" htmlFor="morse-start-time">
            <span>Jump to T+{formatTime(morseStartSeconds)}</span>
            <input
              disabled={busy || !canSeekMorse}
              id="morse-start-time"
              max={GAME_DURATION_SECONDS}
              min={0}
              onChange={(event) => {
                morseStartChanged.current = true;
                setMorseStartSeconds(Number(event.target.value));
              }}
              type="range"
              value={morseStartSeconds}
            />
          </label>
          <button
            className="w-fit rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold disabled:opacity-50"
            disabled={busy || !canSeekMorse}
            type="submit"
          >
            {busy ? "UPDATING…" : "JUMP TO TIME"}
          </button>
        </form>
      </section>
    </main>
  );
}
