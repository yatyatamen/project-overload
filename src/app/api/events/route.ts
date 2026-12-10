import { NextResponse } from "next/server";
import { toPublicWorkflowAnnouncement } from "@/utils/game/c31-branch";
import { containsPrivateClueReference } from "@/utils/game/announcement";
import { isEventCode } from "@/utils/game/event-schedule";
import {
  PUBLIC_EVENT_GUIDE,
  type BilingualText,
} from "@/utils/game/public-event-guide";
import { getGameRuntime } from "@/utils/game/runtime";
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

    const releasedEvents: PublicEventItem[] = [];
    for (const event of getReleasedEvents(
      (events ?? []) as PublicEventRow[],
      runtime.board.game_started_at,
    )) {
      if (!isEventCode(event.event_code)) continue;
      const guide = PUBLIC_EVENT_GUIDE[event.event_code];
      const useOfficialAnnouncement =
        event.event_code === "E03" || event.event_code === "E04";
      releasedEvents.push({
        event_code: event.event_code,
        title_en: guide.titleEn,
        title_zh: guide.titleZh,
        body_en: useOfficialAnnouncement || containsPrivateClueReference(event.body_en)
          ? guide.announcement.en
          : event.body_en,
        body_zh: useOfficialAnnouncement || containsPrivateClueReference(event.body_zh)
          ? guide.announcement.zh
          : event.body_zh,
        officialAnnouncement: guide.announcement,
        release_minute: guide.releaseMinute,
        released_at: event.released_at,
        conditional: false,
        playerExperience: guide.playerExperience,
        playerActions: guide.playerActions,
        clueIds: guide.clueIds,
        departments: guide.departments,
        locations: guide.locations,
        statusImpact: guide.statusImpact,
        followUp: guide.followUp,
      });
    }

    for (const row of workflowRows ?? []) {
      if (row.event_code !== "E16-UPDATE") continue;
      const event = toPublicWorkflowAnnouncement(row);
      releasedEvents.push({
        event_code: event.event_code,
        release_minute: null,
        title_en: event.title_en,
        title_zh: event.title_zh,
        body_en: event.body_en,
        body_zh: event.body_zh,
        released_at: event.released_at,
        conditional: true,
        officialAnnouncement: { en: event.body_en, zh: event.body_zh },
        playerExperience: {
          en: "A conditional update to the existing E14–E16 investigation is displayed. The source's identity and private choice remain restricted.",
          zh: "顯示 E14–E16 調查的條件更新。消息來源身份及私人選擇仍受限制。",
        },
        playerActions: {
          en: "Continue the normal investigation and use only released, independently verified information.",
          zh: "繼續正常調查，只使用已公開並經獨立核實的資料。",
        },
        clueIds: event.event_code === "E16-UPDATE" ? ["C31"] : [],
        departments: ["NOT SPECIFIED"],
        locations: ["NOT SPECIFIED"],
        statusImpact: {
          en: "The four main public status variables are unchanged.",
          zh: "四項主要公開狀態變數不變。",
        },
        followUp: {
          en: "The E01–E18 schedule continues without interruption.",
          zh: "E01–E18 時間表照常進行。",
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
