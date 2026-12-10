import { NextResponse } from "next/server";
import { toPublicWorkflowAnnouncement } from "@/utils/game/c31-branch";
import { containsPrivateClueReference } from "@/utils/game/announcement";
import { isEventCode } from "@/utils/game/event-schedule";
import { PUBLIC_EVENT_GUIDE } from "@/utils/game/public-event-guide";
import {
  FINAL_CODE_RELEASE_SECONDS,
  GAME_DURATION_SECONDS,
  MORSE_SIGNAL_RELEASE_SECONDS,
  getGameRuntime,
} from "@/utils/game/runtime";
import { getReleasedEvents } from "@/utils/game/released-events";

type PublicAnnouncement = {
  eventCode: string | null;
  titleEn: string;
  titleZh: string;
  bodyEn: string;
  bodyZh: string;
  releaseMinute: number | null;
  releasedAt: string;
};

function isMissingMorseControlsTable(error: {
  code?: string;
  message: string;
} | null) {
  return Boolean(
    error &&
      ["42P01", "PGRST205"].includes(error.code ?? "") &&
      error.message.includes("morse_signal_controls"),
  );
}

function safeStatus(value: string | null) {
  return containsPrivateClueReference(value) ? null : value;
}

export async function GET() {
  try {
    const runtime = await getGameRuntime();
    const [
      { data: events, error: eventsError },
      { data: controls, error: controlsError },
      { data: morseControls, error: morseControlsError },
      { data: workflowRows, error: workflowError },
      { data: releaseStatus, error: releaseStatusError },
    ] =
      await Promise.all([
        runtime.admin
          .from("events")
          .select("event_code, title_en, title_zh, body_en, body_zh, release_minute, released_at")
          .not("event_code", "is", null)
          .order("released_at", { ascending: true }),
        runtime.admin
          .from("guardian_controls")
          .select("final_code_override, warning_light_enabled, warning_light_triggered_at")
          .eq("id", true)
          .single(),
        runtime.board.game_started_at
          ? runtime.admin
              .from("morse_signal_controls")
              .select("start_seconds")
              .eq("game_started_at", runtime.board.game_started_at)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null }),
        runtime.board.game_started_at
          ? runtime.admin
              .from("public_event_feed")
              .select("event_code, title_en, title_zh, message_en, message_zh, published_at")
              .eq("game_started_at", runtime.board.game_started_at)
              .eq("event_code", "E16-UPDATE")
              .eq("title_en", "EXECUTIVE CONTROL ORDER VERIFIED")
              .eq("title_zh", "行政控制命令已核實")
              .order("published_at", { ascending: true })
          : Promise.resolve({ data: [], error: null }),
        runtime.board.game_started_at
          ? runtime.admin
              .from("c31_release_status")
              .select("status, public_release_at")
              .eq("id", true)
              .eq("game_started_at", runtime.board.game_started_at)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ]);

    const morseControlWarning = isMissingMorseControlsTable(morseControlsError);
    if (
      eventsError ||
      controlsError ||
      (morseControlsError && !morseControlWarning) ||
      workflowError ||
      releaseStatusError
    ) {
      return NextResponse.json(
        { error: "Public status is temporarily unavailable." },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    const releasedEvents = getReleasedEvents(
      events,
      runtime.board.game_started_at,
    );
    const eventAnnouncements: PublicAnnouncement[] = releasedEvents.flatMap((event) => {
      if (!isEventCode(event.event_code)) return [];
      const guide = PUBLIC_EVENT_GUIDE[event.event_code];
      const useOfficialAnnouncement =
        event.event_code === "E03" || event.event_code === "E04";
      return [{
        eventCode: event.event_code,
        titleEn: guide.titleEn,
        titleZh: guide.titleZh,
        bodyEn: useOfficialAnnouncement || containsPrivateClueReference(event.body_en)
          ? guide.announcement.en
          : event.body_en,
        bodyZh: useOfficialAnnouncement || containsPrivateClueReference(event.body_zh)
          ? guide.announcement.zh
          : event.body_zh,
        releaseMinute: guide.releaseMinute,
        releasedAt: event.released_at!,
      }];
    });

    const workflowAnnouncements: PublicAnnouncement[] = (workflowRows ?? [])
      .filter((row) => row.event_code === "E16-UPDATE")
      .map((row) => {
        const event = toPublicWorkflowAnnouncement(row);
        return {
          eventCode: event.event_code,
          titleEn: event.title_en,
          titleZh: event.title_zh,
          bodyEn: event.body_en,
          bodyZh: event.body_zh,
          releaseMinute: null,
          releasedAt: event.released_at,
        };
      });

    const latestAnnouncement =
      [...eventAnnouncements, ...workflowAnnouncements]
        .sort((left, right) => Date.parse(left.releasedAt) - Date.parse(right.releasedAt))
        .at(-1) ?? null;

    const currentPublicEvent =
      [...eventAnnouncements, ...workflowAnnouncements]
        .sort((left, right) => Date.parse(left.releasedAt) - Date.parse(right.releasedAt))
        .at(-1) ?? null;
    const morseSignalStartSeconds =
      morseControlWarning
        ? MORSE_SIGNAL_RELEASE_SECONDS
        : morseControls?.start_seconds ?? MORSE_SIGNAL_RELEASE_SECONDS;

    const endingHasPrivateReference = [
      runtime.board.ending_title_en,
      runtime.board.ending_title_zh,
      runtime.board.ending_body_en,
      runtime.board.ending_body_zh,
    ].some(containsPrivateClueReference);

    return NextResponse.json(
      {
        statuses: {
          cityStability: safeStatus(runtime.board.city_stability),
          infectionIndex: safeStatus(runtime.board.infection_index),
          powerGrid: safeStatus(runtime.board.power_grid),
          networkIntegrity: safeStatus(runtime.board.network_integrity),
          publicTrust: safeStatus(runtime.board.public_trust),
          radiationIndex: safeStatus(runtime.board.radiation_index),
        },
        gameState: runtime.gameState,
        gameStartedAt: runtime.board.game_started_at,
        operationStatus: {
          en:
            runtime.gameState === "READY" ||
            containsPrivateClueReference(runtime.board.operation_status_en)
              ? runtime.gameState === "READY" ? "NOT STARTED" : "STATUS UNAVAILABLE"
              : runtime.board.operation_status_en,
          zh:
            runtime.gameState === "READY" ||
            containsPrivateClueReference(runtime.board.operation_status_zh)
              ? runtime.gameState === "READY" ? "尚未開始" : "狀態未能顯示"
              : runtime.board.operation_status_zh,
        },
        currentEventCode: currentPublicEvent?.eventCode ?? null,
        latestAnnouncement,
        c31Status:
          releaseStatus?.status === "PUBLICLY RELEASED"
            ? "PUBLICLY RELEASED"
            : "SEALED",
        c31ReleasedAt:
          releaseStatus?.status === "PUBLICLY RELEASED"
            ? releaseStatus.public_release_at
            : null,
        timer: {
          running: runtime.running,
          elapsedSeconds: runtime.elapsedSeconds,
          remainingSeconds:
            runtime.gameState === "READY"
              ? GAME_DURATION_SECONDS
              : runtime.remainingSeconds,
        },
        finalCodeOpen:
          runtime.board.game_started_at !== null &&
          ["ACTIVE", "PAUSED", "COMPLETED"].includes(runtime.gameState) &&
          runtime.elapsedSeconds >= FINAL_CODE_RELEASE_SECONDS,
        morseWarning:
          runtime.board.game_started_at !== null &&
          runtime.elapsedSeconds >= Math.max(0, morseSignalStartSeconds - 30),
        signalAvailable:
          runtime.board.game_started_at !== null &&
          runtime.elapsedSeconds >= morseSignalStartSeconds,
        morseSignalStartSeconds,
        morseControlWarning,
        morseTextFallbackAvailable:
          runtime.board.game_started_at !== null &&
          runtime.elapsedSeconds >= Math.min(
            GAME_DURATION_SECONDS,
            morseSignalStartSeconds + 20,
          ),
        warningLightEnabled: controls.warning_light_enabled,
        warningLightTriggeredAt: controls.warning_light_triggered_at,
        ending:
          !endingHasPrivateReference &&
          runtime.board.ending_title_en &&
          runtime.board.ending_title_zh
            ? {
                titleEn: runtime.board.ending_title_en,
                titleZh: runtime.board.ending_title_zh,
                bodyEn: runtime.board.ending_body_en,
                bodyZh: runtime.board.ending_body_zh,
              }
            : null,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Public status is temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
