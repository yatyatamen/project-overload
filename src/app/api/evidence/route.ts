import { NextResponse } from "next/server";
import { C31_APPROVED_PUBLIC_SUMMARY } from "@/utils/game/secret-role-content";
import { getGameRuntime } from "@/utils/game/runtime";

export async function GET() {
  try {
    const runtime = await getGameRuntime();
    if (!runtime.board.game_started_at) {
      return NextResponse.json([], { headers: { "Cache-Control": "no-store" } });
    }
    const { data, error } = await runtime.admin
      .from("c31_release_status")
      .select("status, public_release_at, public_version_id")
      .eq("id", true)
      .eq("game_started_at", runtime.board.game_started_at)
      .maybeSingle();
    if (error) {
      return NextResponse.json(
        { error: "Public evidence is temporarily unavailable." },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }
    if (
      data?.status !== "PUBLICLY RELEASED" ||
      data.public_version_id !== "C31-APPROVED-SUMMARY" ||
      !data.public_release_at
    ) {
      return NextResponse.json([], { headers: { "Cache-Control": "no-store" } });
    }
    const { data: release, error: releaseError } = await runtime.admin
      .from("public_event_feed")
      .select("message_en, message_zh, published_at")
      .eq("game_started_at", runtime.board.game_started_at)
      .eq("event_code", "E16-UPDATE")
      .eq("title_en", C31_APPROVED_PUBLIC_SUMMARY.titleEn)
      .eq("title_zh", C31_APPROVED_PUBLIC_SUMMARY.titleZh)
      .maybeSingle();
    if (releaseError || !release || release.published_at !== data.public_release_at) {
      return NextResponse.json(
        { error: "The approved C31 release record could not be loaded." },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.json(
      [{
        clueId: "C31",
        titleEn: C31_APPROVED_PUBLIC_SUMMARY.titleEn,
        titleZh: C31_APPROVED_PUBLIC_SUMMARY.titleZh,
        contentEn: release.message_en,
        contentZh: release.message_zh,
        releasedAt: data.public_release_at,
      }],
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Public evidence is temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
