import { getSupabase } from "@/lib/supabaseClient";
import type { SkillScores } from "@/types/game";

export type VerificationRecord = {
  verification_id: string;
  grade: string;
  total_score: number;
  max_score: number;
  cefr: string | null;
  job_ready_label: string | null;
  skill_scores: SkillScores;
  job_axes: Record<string, number> | null;
  partner_trust: number | null;
  student_label: string | null;
  created_at?: string;
};

/** Soft-save to Supabase `test_verifications`. Never throws to UI. */
export async function saveTestVerification(
  record: VerificationRecord,
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  try {
    const sb = getSupabase();
    if (!sb) return { ok: true, skipped: true };

    const { error } = await sb.from("test_verifications").upsert(
      {
        verification_id: record.verification_id,
        grade: record.grade,
        total_score: record.total_score,
        max_score: record.max_score,
        cefr: record.cefr,
        job_ready_label: record.job_ready_label,
        skill_scores: record.skill_scores,
        job_axes: record.job_axes,
        partner_trust: record.partner_trust,
        student_label: record.student_label,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "verification_id" },
    );

    if (error) {
      console.warn("[test_verifications] upsert", error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    console.warn("[test_verifications]", err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : "save failed",
    };
  }
}

export async function lookupTestVerification(
  code: string,
): Promise<VerificationRecord | null> {
  try {
    const sb = getSupabase();
    if (!sb) return null;
    const id = code.trim().toUpperCase();
    const { data, error } = await sb
      .from("test_verifications")
      .select("*")
      .eq("verification_id", id)
      .maybeSingle();
    if (error || !data) return null;
    return data as VerificationRecord;
  } catch {
    return null;
  }
}
