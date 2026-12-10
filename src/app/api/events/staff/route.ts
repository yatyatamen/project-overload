import { NextResponse } from "next/server";
import { EVENT_TIMELINE } from "@/utils/game/event-schedule";
import { getStaffEventGuide } from "@/utils/game/staff-event-guide";
import { getGuardianUser } from "@/utils/supabase/guardian";

export async function GET() {
  const guardian = await getGuardianUser();
  if (!guardian) {
    return NextResponse.json(
      { error: "Guardian access required." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    {
      events: EVENT_TIMELINE.map(({ event_code }) =>
        getStaffEventGuide(event_code),
      ),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
