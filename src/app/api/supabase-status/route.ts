import { NextResponse } from "next/server";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return NextResponse.json(
      { configured: false, error: "Missing Supabase public environment variables" },
      { status: 500 },
    );
  }

  try {
    const response = await fetch(`${url}/auth/v1/health`, {
      headers: { apikey: anonKey },
      cache: "no-store",
    });

    return NextResponse.json(
      { configured: response.ok, status: response.status },
      { status: response.ok ? 200 : 502 },
    );
  } catch {
    return NextResponse.json(
      { configured: false, error: "Unable to reach Supabase" },
      { status: 502 },
    );
  }
}
