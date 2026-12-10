import { NextResponse } from "next/server";
import { toPublicWorkflowAnnouncement } from "@/utils/game/c31-branch";
import { containsPrivateClueReference } from "@/utils/game/announcement";
import {
  EVENT_RELEASE_MINUTES,
  isEventCode,
} from "@/utils/game/event-schedule";
import {
  PUBLIC_EVENT_GUIDE,
  type BilingualText,
} from "@/utils/game/public-event-guide";
import {
  GAME_DURATION_SECONDS,
  getGameRuntime,
} from "@/utils/game/runtime";
import { getReleasedEvents } from "@/utils/game/released-events";

type PublicEventItem = {
  event_code: string;
  release_minute: number | null;
  title_en: string;
  title_zh: string;
  body_en: string;
  body_zh: string;
  released_at: string | null;
  conditional: boolean;
  officialAnnouncement: BilingualText;
  playerExperience: BilingualText;
  playerActions: BilingualText;
  clueIds: string[];
  departments: string[];
  locations: string[];
  statusImpact: BilingualText;
  followUp: BilingualText;
};

type PublicEventRow = {
  event_code: string | null;
  release_minute: number | null;
  body_en: string;
  body_zh: string;
  released_at: string | null;
};

function makePublicText(value: string, releasedClueIds: ReadonlySet<string>) {
  return value
    .replace(/\bC[\s-]*31\b/gi, "private instruction")
    .replace(/\bC\d{2}\b/g, (clueId) =>
      releasedClueIds.has(clueId) ? clueId : "[REDACTED]",
    );
}

function makePublicBilingual(
  value: BilingualText,
  releasedClueIds: ReadonlySet<string>,
): BilingualText {
  return {
    en: makePublicText(value.en, releasedClueIds),
    zh: makePublicText(value.zh, releasedClueIds),
  };
}

export async function GET() {
  try {
    const runtime = await getGameRuntime();
    const { data: events, error } = await runtime.admin
      .from("events")
      .select("event_code, title_en, title_zh, body_en, body_zh, release_minute, released_at")
      .not("event_code", "is", null)
      .order("released_at", { ascending: true });

    if (error) {
      return NextResponse.json(
        { error: "Public events are temporarily unavailable." },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    const { data: workflowRows, error: workflowError } = runtime.board.game_started_at
      ? await runtime.admin
          .from("public_event_feed")
          .select("event_code, title_en, title_zh, message_en, message_zh, published_at")
          .eq("game_started_at", runtime.board.game_started_at)
          .eq("event_code", "E16-UPDATE")
          .eq("title_en", "EXECUTIVE CONTROL ORDER VERIFIED")
          .eq("title_zh", "行政控制命令已核實")
          .order("published_at", { ascending: true })
      : { data: [], error: null };

    if (workflowError) {
      return NextResponse.json(
        { error: "Public events are temporarily unavailable." },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    const releasedRows = getReleasedEvents(
      (events ?? []) as PublicEventRow[],
      runtime.board.game_started_at,
    );
    const scheduleEligibleRows = releasedRows.filter((event) => {
      if (!isEventCode(event.event_code)) return false;
      const releaseMinute = EVENT_RELEASE_MINUTES[event.event_code];
      if (releaseMinute === null) {
        return runtime.gameState === "COMPLETED" &&
          runtime.elapsedSeconds >= GAME_DURATION_SECONDS;
      }
      return runtime.elapsedSeconds >= releaseMinute * 60;
    });
    const releasedClueIds = new Set<string>();
    for (const event of scheduleEligibleRows) {
      if (!isEventCode(event.event_code)) continue;
      for (const clueId of PUBLIC_EVENT_GUIDE[event.event_code].clueIds) {
        if (clueId !== "C31") releasedClueIds.add(clueId);
      }
    }

    const releasedEvents: PublicEventItem[] = [];
    for (const event of scheduleEligibleRows) {
      if (!isEventCode(event.event_code)) continue;
      const guide = PUBLIC_EVENT_GUIDE[event.event_code];
      const useOfficialAnnouncement =
        event.event_code === "E03" || event.event_code === "E04";
      releasedEvents.push({
        event_code: event.event_code,
        title_en: makePublicText(guide.titleEn, releasedClueIds),
        title_zh: makePublicText(guide.titleZh, releasedClueIds),
        body_en: makePublicText(useOfficialAnnouncement || containsPrivateClueReference(event.body_en)
          ? guide.announcement.en
          : event.body_en, releasedClueIds),
        body_zh: makePublicText(useOfficialAnnouncement || containsPrivateClueReference(event.body_zh)
          ? guide.announcement.zh
          : event.body_zh, releasedClueIds),
        officialAnnouncement: makePublicBilingual(guide.announcement, releasedClueIds),
        release_minute: guide.releaseMinute,
        released_at: event.released_at,
        conditional: false,
        playerExperience: makePublicBilingual(guide.playerExperience, releasedClueIds),
        playerActions: makePublicBilingual(guide.playerActions, releasedClueIds),
        clueIds: guide.clueIds.filter((clueId) => releasedClueIds.has(clueId)),
        departments: guide.departments.map((value) => makePublicText(value, releasedClueIds)),
        locations: guide.locations.map((value) => makePublicText(value, releasedClueIds)),
        statusImpact: makePublicBilingual(guide.statusImpact, releasedClueIds),
        followUp: makePublicBilingual(guide.followUp, releasedClueIds),
      });
    }

    for (const row of workflowRows ?? []) {
      if (row.event_code !== "E16-UPDATE") continue;
      if (!releasedEvents.some((event) => event.event_code === "E16")) continue;
      const event = toPublicWorkflowAnnouncement(row);
      releasedEvents.push({
        event_code: event.event_code,
        release_minute: null,
        title_en: makePublicText(event.title_en, releasedClueIds),
        title_zh: makePublicText(event.title_zh, releasedClueIds),
        body_en: makePublicText(event.body_en, releasedClueIds),
        body_zh: makePublicText(event.body_zh, releasedClueIds),
        released_at: event.released_at,
        conditional: true,
        officialAnnouncement: {
          en: makePublicText(event.body_en, releasedClueIds),
          zh: makePublicText(event.body_zh, releasedClueIds),
        },
        playerExperience: {
          en: "A conditional update to the existing E14–E16 investigation is displayed. The source's identity and private choice remain restricted.",
          zh: "顯示 E14–E16 調查的條件更新。消息來源身份及私人選擇仍受限制。",
        },
        playerActions: {
          en: "Continue the normal investigation and use only released, independently verified information.",
          zh: "繼續正常調查，只使用已公開並經獨立核實的資料。",
        },
        clueIds: [],
        departments: ["NOT SPECIFIED"],
        locations: ["NOT SPECIFIED"],
        statusImpact: {
          en: "The four main public status variables are unchanged.",
          zh: "四項主要公開狀態變數不變。",
        },
        followUp: {
          en: makePublicText("The E01–E18 schedule continues without interruption.", releasedClueIds),
          zh: makePublicText("E01–E18 時間表照常進行。", releasedClueIds),
        },
      });
    }

    releasedEvents.sort(
      (left, right) =>
        Date.parse(left.released_at ?? "") - Date.parse(right.released_at ?? ""),
    );

    return NextResponse.json(releasedEvents, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Public events are temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
