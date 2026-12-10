"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  C31_INSTRUCTIONS_SECONDS,
  C31_VERIFICATION_DEADLINE_SECONDS,
} from "@/utils/game/constants";

type Player = {
  id: string;
  player_id: string;
  display_name_en: string | null;
  department: string | null;
  role: string;
};

type AdminX1X2Data = {
  players: Player[];
  assignment: null | {
    x1_user_id: string;
    x1_player_id: string;
    x1_department: string;
    x2_user_id: string;
    x2_player_id: string;
    x2_department: string;
    game_started_at: string | null;
    assignment_locked: boolean;
  };
  codes: Array<{ user_id: string; secret_role: string; status: string; valid_from: string | null; redeemed_at: string | null }>;
  decision: null | {
    choice: string | null;
    delivered_at: string;
    deadline_at: string;
    submitted_at: string | null;
    status: string;
    disclosure_consent: boolean;
    identity_disclosure_consent: boolean;
    x2_confirmed_at: string | null;
  };
  tasks: Array<{ task_id: string; submitted_at: string; submission_result: string; source_ids: string[] }>;
  mirrors: Array<{ task_id: string; mirrored_payload: Record<string, unknown>; mirrored_at: string }>;
  verifications: Array<{ department: string; audit_reference: string; verified_by: string; verified_at: string }>;
  c31Release: null | { status: string; public_release_at: string | null; public_trust_bonus: number };
  delivery: null | { completed_at: string | null; completed_by: string | null };
  messages: Array<{ secret_role: string; message_en: string; message_zh: string; created_at: string }>;
  elapsedSeconds: number;
  gameState: string;
};

async function postX1X2(payload: Record<string, unknown>) {
  const response = await fetch("/api/admin/x1x2", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = (await response.json()) as {
    error?: string;
    accessCodes?: { X1: string; X2: string };
  };
  if (!response.ok) throw new Error(result.error ?? "Guardian action failed.");
  return result;
}

export function X1X2AdminControls() {
  const [data, setData] = useState<AdminX1X2Data | null>(null);
  const [x1UserId, setX1UserId] = useState("");
  const [x2UserId, setX2UserId] = useState("");
  const [codes, setCodes] = useState<{ X1: string; X2: string } | null>(null);
  const [department, setDepartment] = useState("");
  const [auditReference, setAuditReference] = useState("");
  const [sourceAuthentic, setSourceAuthentic] = useState(false);
  const [commandDateConfirmed, setCommandDateConfirmed] = useState(false);
  const [messageRole, setMessageRole] = useState<"X1" | "X2">("X1");
  const [messageEn, setMessageEn] = useState("");
  const [messageZh, setMessageZh] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/admin/x1x2", { cache: "no-store" });
    const next = (await response.json()) as AdminX1X2Data & { error?: string };
    if (!response.ok) throw new Error(next.error ?? "X1/X2 state unavailable.");
    setData(next);
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        await refresh();
        if (active) setError("");
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : "X1/X2 state unavailable.");
      }
    }
    void load();
    const id = window.setInterval(() => void load(), 5000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [refresh]);

  const departments = useMemo(
    () => Array.from(new Set(data?.players.map((player) => player.department).filter((value): value is string => Boolean(value)) ?? [])),
    [data?.players],
  );

  async function perform(payload: Record<string, unknown>, success: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await postX1X2(payload);
      if (result.accessCodes) setCodes(result.accessCodes);
      setNotice(success);
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Guardian action failed.");
    } finally {
      setBusy(false);
    }
  }

  async function assign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await perform(
      { action: "assign_secret_roles", x1UserId, x2UserId },
      "Assignments saved. Record each one-time code in the matching sealed physical package.",
    );
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sourceAuthentic || !commandDateConfirmed) {
      setError("Confirm both source authenticity and command date.");
      return;
    }
    await perform(
      {
        action: "record_c31_verification",
        department,
        auditReference,
        sourceAuthentic,
        commandDateConfirmed,
      },
      "Department verification recorded.",
    );
    setAuditReference("");
    setSourceAuthentic(false);
    setCommandDateConfirmed(false);
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await perform(
      { action: "send_secret_message", role: messageRole, messageEn, messageZh },
      `Private message sent to ${messageRole}.`,
    );
    setMessageEn("");
    setMessageZh("");
  }

  const assignmentLocked = data?.assignment?.assignment_locked ?? false;
  const deliveryRecorded = Boolean(data?.delivery?.completed_at);
  const canVerify =
    data?.decision?.choice === "DEFECT" &&
    data.elapsedSeconds >= C31_INSTRUCTIONS_SECONDS &&
    data.elapsedSeconds <= C31_VERIFICATION_DEADLINE_SECONDS &&
    (data.verifications?.length ?? 0) < 2;

  return (
    <section className="rounded-xl border border-emerald-300 bg-emerald-50/40 p-5">
      <h2 className="text-xl font-semibold">X1/X2 restricted operations</h2>
      <p className="mt-1 text-sm text-zinc-700">
        Assign existing investigator profiles. Players use only their role-bound access code; codes are hashed in Supabase and shown once after assignment.
      </p>
      {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
      {notice && <p className="mt-4 rounded-lg bg-emerald-100 p-3 text-sm text-emerald-900" role="status">{notice}</p>}
      {!data ? (
        <p className="mt-4 text-sm text-zinc-600">Loading restricted-role controls…</p>
      ) : (
        <>
          <form className="mt-4 grid gap-3 rounded-lg bg-white p-4 md:grid-cols-2" onSubmit={assign}>
            <label className="text-sm font-medium">
              X1 — Loyal Agent
              <select
                className="mt-1 w-full rounded border border-zinc-300 px-3 py-2"
                disabled={assignmentLocked || busy}
                onChange={(event) => setX1UserId(event.target.value)}
                required
                value={x1UserId}
              >
                <option value="">Select an existing investigator…</option>
                {data.players.map((player) => (
                  <option key={player.id} value={player.id}>
                    {player.player_id} · {player.department} · {player.display_name_en ?? "Star Squad"}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium">
              X2 — Unwitting Insider
              <select
                className="mt-1 w-full rounded border border-zinc-300 px-3 py-2"
                disabled={assignmentLocked || busy}
                onChange={(event) => setX2UserId(event.target.value)}
                required
                value={x2UserId}
              >
                <option value="">Select a different existing investigator…</option>
                {data.players.map((player) => (
                  <option disabled={player.id === x1UserId} key={player.id} value={player.id}>
                    {player.player_id} · {player.department} · {player.display_name_en ?? "Star Squad"}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 md:col-span-2"
              disabled={busy || assignmentLocked || !x1UserId || !x2UserId}
            >
              {data.assignment ? "REASSIGN BEFORE T+00 / ISSUE NEW CODES" : "ASSIGN ROLES / GENERATE ACCESS CODES"}
            </button>
            {assignmentLocked && (
              <p className="text-xs text-zinc-600 md:col-span-2">
                Assignment locked at operation start. Corrections are disabled for this operation.
              </p>
            )}
          </form>

          {data.assignment && (
            <div className="mt-3 rounded-lg bg-white p-4 text-sm">
              <p><strong>X1:</strong> {data.assignment.x1_player_id} · {data.assignment.x1_department}</p>
              <p className="mt-1"><strong>X2:</strong> {data.assignment.x2_player_id} · {data.assignment.x2_department}</p>
              <p className="mt-1 text-xs text-zinc-500">
                Assignment {assignmentLocked ? "LOCKED" : "NOT LOCKED"} · Delivery {deliveryRecorded ? new Date(data.delivery!.completed_at!).toLocaleString() : "not confirmed"}
              </p>
            </div>
          )}

          {codes && (
            <div className="mt-3 grid gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm md:grid-cols-2">
              <p><strong>X1 one-time code:</strong> <code className="select-all break-all">{codes.X1}</code></p>
              <p><strong>X2 one-time code:</strong> <code className="select-all break-all">{codes.X2}</code></p>
              <p className="text-xs text-amber-900 md:col-span-2">These codes will not be shown again after leaving this page. Never paste them into public messages or client-side code.</p>
            </div>
          )}

          <div className="mt-4 rounded-lg bg-white p-4">
            <h3 className="font-semibold">E14 — Confirm X2 physical delivery at T+52</h3>
            <p className="mt-1 text-sm text-zinc-600">
              The 90-second deadline starts only when the Guardian confirms the actual sealed-envelope handoff. Current decision: {data.decision?.status ?? "NOT STARTED"}{data.decision?.choice ? ` · ${data.decision.choice}` : ""}.
            </p>
            {data.decision && (
              <p className="mt-1 text-xs text-zinc-500">
                Deadline {new Date(data.decision.deadline_at).toLocaleTimeString()} · submission {data.decision.submitted_at ? new Date(data.decision.submitted_at).toLocaleTimeString() : "none"}
              </p>
            )}
            <button
              className="mt-3 rounded border border-zinc-300 px-3 py-2 text-sm font-semibold disabled:opacity-50"
              disabled={busy || deliveryRecorded || !assignmentLocked || data.elapsedSeconds < C31_INSTRUCTIONS_SECONDS}
              onClick={() => {
                if (window.confirm("Confirm that the X2 envelope has physically been handed to the assigned player? This starts the 90-second decision window.")) {
                  void perform({ action: "confirm_x2_delivery" }, "Physical delivery recorded and the server deadline started.");
                }
              }}
              type="button"
            >
              CONFIRM X2 ENVELOPE DELIVERED
            </button>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-lg bg-white p-4">
              <h3 className="font-semibold">Private task and mirror audit</h3>
              {data.tasks.length === 0 ? <p className="mt-2 text-sm text-zinc-500">No task submitted.</p> : (
                <ul className="mt-2 space-y-2 text-sm">
                  {data.tasks.map((task) => (
                    <li className="border-t border-zinc-100 pt-2" key={task.task_id}>
                      {task.task_id} · {task.submission_result} · {task.source_ids.join(", ")} · {new Date(task.submitted_at).toLocaleTimeString()}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="rounded-lg bg-white p-4">
              <h3 className="font-semibold">C31 release status</h3>
              <p className="mt-2 text-sm">{data.c31Release?.status ?? "SEALED"}</p>
              <p className="mt-1 text-xs text-zinc-500">Distinct departments verified: {data.verifications.length}/2 · Public Trust reward: {data.c31Release?.public_trust_bonus ?? 0}</p>
              {data.verifications.map((verification) => (
                <p className="mt-2 text-xs" key={verification.department}>
                  {verification.department} · {verification.audit_reference} · {new Date(verification.verified_at).toLocaleString()}
                </p>
              ))}
            </div>
          </div>

          {canVerify && (
            <form className="mt-4 grid gap-3 rounded-lg border border-amber-300 bg-white p-4 md:grid-cols-2" onSubmit={verify}>
              <h3 className="font-semibold md:col-span-2">Guardian-recorded department verification · by T+62</h3>
              <label className="text-sm font-medium">
                Department
                <select className="mt-1 w-full rounded border border-zinc-300 px-3 py-2" onChange={(event) => setDepartment(event.target.value)} required value={department}>
                  <option value="">Select verifying department…</option>
                  {departments.filter((item) => !data.verifications.some((verification) => verification.department.toLowerCase() === item.toLowerCase())).map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium">
                Audit reference
                <input className="mt-1 w-full rounded border border-zinc-300 px-3 py-2" maxLength={200} onChange={(event) => setAuditReference(event.target.value)} required value={auditReference} />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input checked={sourceAuthentic} onChange={(event) => setSourceAuthentic(event.target.checked)} type="checkbox" />
                Source authenticity verified
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input checked={commandDateConfirmed} onChange={(event) => setCommandDateConfirmed(event.target.checked)} type="checkbox" />
                Command date verified
              </label>
              <button className="rounded-lg bg-amber-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 md:col-span-2" disabled={busy || !department || !auditReference.trim() || !sourceAuthentic || !commandDateConfirmed}>
                RECORD DEPARTMENT VERIFICATION
              </button>
            </form>
          )}

          <form className="mt-4 grid gap-3 rounded-lg bg-white p-4 md:grid-cols-3" onSubmit={sendMessage}>
            <h3 className="font-semibold md:col-span-3">Send a private role message</h3>
            <label className="text-sm font-medium">
              Recipient
              <select className="mt-1 w-full rounded border border-zinc-300 px-3 py-2" onChange={(event) => setMessageRole(event.target.value as "X1" | "X2")} value={messageRole}>
                <option value="X1">X1 only</option>
                <option value="X2">X2 only</option>
              </select>
            </label>
            <label className="text-sm font-medium">
              English
              <textarea className="mt-1 w-full rounded border border-zinc-300 px-3 py-2" maxLength={1000} onChange={(event) => setMessageEn(event.target.value)} required rows={3} value={messageEn} />
            </label>
            <label className="text-sm font-medium">
              繁體中文
              <textarea className="mt-1 w-full rounded border border-zinc-300 px-3 py-2" maxLength={1000} onChange={(event) => setMessageZh(event.target.value)} required rows={3} value={messageZh} />
            </label>
            <button className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold disabled:opacity-50 md:col-span-3" disabled={busy || !messageEn.trim() || !messageZh.trim()}>
              SEND PRIVATE MESSAGE
            </button>
          </form>
        </>
      )}
    </section>
  );
}
