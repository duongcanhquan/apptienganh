import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

/**
 * Lecturer lookup for Verification ID (SQ-VMH-XXXX).
 * POST body: { code: "SQ-VMH-XXXX" }
 * Soft-fails with 503 when Supabase is not configured.
 */
export async function POST(req: Request) {
  try {
    let code = "";
    try {
      const body = (await req.json()) as { code?: string };
      code = String(body.code ?? "")
        .trim()
        .toUpperCase();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    if (!/^SQ-VMH-[A-Z0-9]{4,8}$/.test(code)) {
      return NextResponse.json(
        { error: "Mã không đúng định dạng SQ-VMH-XXXX" },
        { status: 400 },
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        {
          error:
            "Supabase chưa cấu hình — không thể tra cứu phiếu điểm trên server.",
          configured: false,
        },
        { status: 503 },
      );
    }

    const sb = createClient(supabaseUrl, supabaseKey);
    const { data, error } = await sb
      .from("test_verifications")
      .select(
        "verification_id, grade, total_score, max_score, cefr, job_ready_label, skill_scores, job_axes, partner_trust, student_label, created_at",
      )
      .eq("verification_id", code)
      .maybeSingle();

    if (error) {
      console.error("[verify-lookup]", error);
      return NextResponse.json(
        { error: "Không truy vấn được cơ sở dữ liệu" },
        { status: 502 },
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "Không tìm thấy phiếu với mã này", found: false },
        { status: 404 },
      );
    }

    return NextResponse.json({ found: true, record: data });
  } catch (err) {
    console.error("[verify-lookup]", err);
    return NextResponse.json({ error: "Lỗi máy chủ" }, { status: 500 });
  }
}
