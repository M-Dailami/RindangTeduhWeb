import { NextResponse } from "next/server";
import { isSupabaseAdminConfigured, supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    return NextResponse.json({
      status: "skipped",
      message:
        "Supabase is not configured. The keep-alive ping only runs against the production database.",
      timestamp: new Date().toISOString(),
    });
  }

  const startedAt = Date.now();
  const { error } = await supabaseAdmin
    .from("cafe_settings")
    .select("id")
    .limit(1);

  if (error) {
    console.error("Keep-alive query failed:", error.message);
    return NextResponse.json(
      {
        status: "error",
        message: "Database keep-alive query failed.",
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }

  return NextResponse.json({
    status: "ok",
    message: "Rindang Teduh keep-alive ping successful. System active.",
    database: "up",
    latencyMs: Date.now() - startedAt,
    timestamp: new Date().toISOString(),
  });
}
