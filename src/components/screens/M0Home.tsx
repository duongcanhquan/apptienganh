"use client";

import { useEffect, useState } from "react";
import {
  EQuestAffiliationBar,
  HomeBrandHeader,
} from "@/components/BrandLogos";
import { LyonMascot } from "@/components/LyonMascot";
import { ScreenShell, Panel } from "@/components/ScreenShell";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useGame } from "@/context/GameContext";
import {
  assessHardwareGate,
  copyTextToClipboard,
} from "@/lib/mediaHardware";
import { unlockAudio } from "@/lib/sfx";
import {
  LEVEL_OPTIONS,
  MODE_OPTIONS,
  TOPIC_OPTIONS,
  type LevelFilter,
  type SentenceMode,
  type TopicFilter,
} from "@/types/game";

export function M0Home() {
  const {
    startGame,
    openGuide,
    closeGuide,
    showGuide,
    lyonMood,
    lyonSpeech,
    topic,
    level,
    mode,
    setTopic,
    setLevel,
    setMode,
    setClassroomSeed,
    rollClassroomSeed,
    classroomSeed,
    setDeviceReady,
    micReady,
    cameraReady,
    newSession,
    usedIds,
    setLyon,
  } = useGame();

  const [checking, setChecking] = useState(false);
  const [deviceMsg, setDeviceMsg] = useState<string | null>(null);
  const [showWebViewHelp, setShowWebViewHelp] = useState(false);
  const [webViewMsg, setWebViewMsg] = useState("");
  const [showLookup, setShowLookup] = useState(false);
  const [lookupCode, setLookupCode] = useState("");
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupResult, setLookupResult] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const gate = assessHardwareGate();
    if (!gate.ok) {
      setWebViewMsg(gate.messageVi);
      setShowWebViewHelp(true);
      setLyon("encourage", gate.messageVi);
    }
  }, [setLyon]);

  const checkDevices = async () => {
    setChecking(true);
    setDeviceMsg(null);
    let mic = false;
    let cam = false;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: true,
      });
      mic = stream.getAudioTracks().length > 0;
      cam = stream.getVideoTracks().length > 0;
      stream.getTracks().forEach((t) => t.stop());
      setDeviceMsg(
        mic && cam
          ? "Mic & Camera sẵn sàng!"
          : mic
            ? "Mic OK — Camera chưa có."
            : "Chưa truy cập được thiết bị.",
      );
    } catch {
      try {
        const audioOnly = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        mic = audioOnly.getAudioTracks().length > 0;
        audioOnly.getTracks().forEach((t) => t.stop());
        setDeviceMsg("Mic OK — Camera bị từ chối (Round 4 vẫn có thể thử sau).");
      } catch {
        setDeviceMsg("Không mở được Mic. Hãy cho phép quyền trình duyệt.");
        const gate = assessHardwareGate();
        if (gate.inAppBrowser) {
          setWebViewMsg(gate.messageVi);
          setShowWebViewHelp(true);
        }
      }
    }
    setDeviceReady(mic, cam);
    setChecking(false);
  };

  const runLookup = async () => {
    setLookupBusy(true);
    setLookupResult(null);
    try {
      const code = lookupCode.trim().toUpperCase();
      const res = await fetch("/api/verify-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = (await res.json()) as {
        error?: string;
        found?: boolean;
        record?: {
          verification_id: string;
          grade: string;
          total_score: number;
          max_score: number;
          cefr?: string;
          job_ready_label?: string;
          student_label?: string;
        };
      };
      if (!res.ok) {
        setLookupResult(data.error || "Không tra cứu được.");
      } else if (data.record) {
        const r = data.record;
        setLookupResult(
          `${r.verification_id} · Hạng ${r.grade} · ${r.total_score}/${r.max_score}` +
            (r.cefr ? ` · CEFR ${r.cefr}` : "") +
            (r.student_label ? ` · ${r.student_label}` : "") +
            (r.job_ready_label ? `\n${r.job_ready_label}` : ""),
        );
      } else {
        setLookupResult("Không tìm thấy phiếu.");
      }
    } catch {
      setLookupResult("Lỗi mạng khi tra cứu.");
    } finally {
      setLookupBusy(false);
    }
  };

  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1.5 text-xs font-semibold transition md:text-sm ${
      active
        ? "border-brand bg-brand text-white shadow"
        : "border-brand/20 bg-white/80 text-ink/70 hover:border-brand/40"
    }`;

  return (
    <ScreenShell>
      <HomeBrandHeader
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowLookup(true)}
              className="rounded-full border border-brand/20 bg-white/80 px-3 py-2 text-xs font-semibold text-brand shadow-sm"
            >
              Tra cứu Mã Phiếu
            </button>
            <button
              type="button"
              onClick={newSession}
              className="rounded-full border border-brand/20 bg-white/80 px-3 py-2 text-xs font-semibold text-brand shadow-sm"
              title="Xóa usedIds & bắt đầu phiên mới"
            >
              Phiên mới
            </button>
            <button
              type="button"
              onClick={openGuide}
              className="btn-3d flex h-11 w-11 items-center justify-center rounded-full border-brand-dark bg-gradient-to-b from-brand-bright to-brand text-xl font-black text-white shadow-lg"
              aria-label="Hướng dẫn"
            >
              ?
            </button>
          </>
        }
      />

      <Panel className="sq-scroll mt-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-2">
        <div className="flex justify-center">
          <LyonMascot state={lyonMood} message={lyonSpeech} size="md" />
        </div>

        <section>
          <p className="mb-2 font-display text-xs font-bold uppercase tracking-wider text-ink/50">
            Lĩnh vực
          </p>
          <div className="flex flex-wrap gap-2">
            {TOPIC_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={chip(topic === t.id)}
                onClick={() => setTopic(t.id as TopicFilter)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <p className="mb-2 font-display text-xs font-bold uppercase tracking-wider text-ink/50">
            Cấp độ
          </p>
          <div className="flex flex-wrap gap-2">
            {LEVEL_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={chip(level === t.id)}
                onClick={() => setLevel(t.id as LevelFilter)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <p className="mb-2 font-display text-xs font-bold uppercase tracking-wider text-ink/50">
            Chế độ câu
          </p>
          <div className="grid grid-cols-2 gap-2">
            {MODE_OPTIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id as SentenceMode)}
                className={`rounded-2xl border px-3 py-3 text-left transition ${
                  mode === m.id
                    ? "border-accent bg-accent/10 shadow"
                    : "border-ink/10 bg-white/70"
                }`}
              >
                <span className="font-display text-sm font-bold text-ink">
                  {m.label}
                </span>
                <span className="mt-0.5 block text-[11px] text-ink/55">
                  {m.hint}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-brand/15 bg-white/80 px-3 py-3">
          <p className="mb-1 font-display text-xs font-bold uppercase tracking-wider text-ink/50">
            Mã đề lớp học (4 số)
          </p>
          <p className="mb-2 text-[11px] text-ink/50">
            Cùng mã → cùng 16 câu trên mọi máy (không cần phòng chơi realtime).
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              inputMode="numeric"
              maxLength={4}
              placeholder="4821"
              value={classroomSeed}
              onChange={(e) => setClassroomSeed(e.target.value)}
              className="w-24 rounded-xl border border-ink/10 bg-white px-3 py-2 font-mono text-center text-lg font-bold tracking-[0.2em] outline-none ring-brand focus:ring-2"
              aria-label="Mã đề lớp học"
            />
            <button
              type="button"
              onClick={rollClassroomSeed}
              className="rounded-xl border border-brand/30 bg-brand-soft px-3 py-2 text-xs font-bold text-brand"
            >
              Sinh mã
            </button>
            {classroomSeed ? (
              <span className="text-xs font-semibold text-correct">
                Đang dùng · {classroomSeed}
              </span>
            ) : (
              <span className="text-xs text-ink/45">Để trống = tự sinh khi bắt đầu</span>
            )}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/70 bg-white/75 px-3 py-2.5">
          <div className="text-xs text-ink/65 md:text-sm">
            Mic {micReady ? "✅" : "—"} · Camera {cameraReady ? "✅" : "—"}
            {usedIds.length > 0 ? (
              <span className="ml-2 text-brand">
                · Đã hỏi {usedIds.length} câu trong phiên
              </span>
            ) : null}
            {deviceMsg ? (
              <span className="mt-1 block text-correct">{deviceMsg}</span>
            ) : null}
          </div>
          <button
            type="button"
            disabled={checking}
            onClick={() => void checkDevices()}
            className="rounded-xl border border-brand/30 bg-brand-soft px-3 py-2 text-xs font-bold text-brand disabled:opacity-50"
          >
            {checking ? "Đang kiểm tra…" : "Kiểm tra Mic/Camera"}
          </button>
        </div>

        <Button
          onClick={() => {
            unlockAudio();
            const gate = assessHardwareGate();
            if (!gate.ok) {
              setWebViewMsg(gate.messageVi);
              setShowWebViewHelp(true);
              return;
            }
            startGame();
          }}
          className="btn-3d mx-auto mt-auto min-h-14 w-full max-w-md border-b-4 border-[#9a1f1f] bg-gradient-to-b from-[#f04343] to-[#D32F2F] text-lg font-black tracking-wide shadow-xl shadow-rose-900/25 md:text-xl"
        >
          BẮT ĐẦU BÀI TEST
        </Button>

        <EQuestAffiliationBar className="mt-1" />
      </Panel>

      <Modal
        open={showGuide}
        title="Hướng dẫn Speak Quest V4.0"
        onClose={closeGuide}
        actions={
          <Button onClick={closeGuide} className="w-full sm:w-auto">
            Đã hiểu
          </Button>
        }
      >
        <ul className="list-disc space-y-2 pl-5 text-left text-sm">
          <li>Không đăng nhập — tiến trình lưu sessionStorage (mất khi đóng tab).</li>
          <li>Mã đề lớp 4 số: cùng mã → cùng 16 câu trên mọi máy trong lớp.</li>
          <li>Chấm điểm lai: điểm cục bộ tức thì + Gemini bổ sung âm vị/ngữ điệu.</li>
          <li>Mic lỗi ×2 sẽ nổi bật nút Tự chấm dự phòng.</li>
          <li>Giảng viên tra cứu mã SQ-VMH-XXXX ở nút “Tra cứu Mã Phiếu”.</li>
        </ul>
      </Modal>

      <Modal
        open={showWebViewHelp}
        title="Mở bằng Chrome / Safari"
        onClose={() => setShowWebViewHelp(false)}
        actions={
          <>
            <Button
              variant="secondary"
              onClick={async () => {
                const ok = await copyTextToClipboard(window.location.href);
                setCopied(ok);
              }}
            >
              {copied ? "Đã sao chép!" : "Sao chép đường dẫn"}
            </Button>
            <Button onClick={() => setShowWebViewHelp(false)}>Đã hiểu</Button>
          </>
        }
      >
        <p className="text-left text-sm leading-relaxed">{webViewMsg}</p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-left text-sm text-ink/70">
          <li>Chạm menu ⋯ trong Zalo/Facebook/TikTok.</li>
          <li>Chọn “Mở bằng trình duyệt” (Chrome/Safari).</li>
          <li>Cho phép Micro & Camera, rồi bắt đầu lại bài test.</li>
        </ol>
      </Modal>

      <Modal
        open={showLookup}
        title="Tra cứu Mã Phiếu Điểm"
        onClose={() => setShowLookup(false)}
        actions={
          <Button
            disabled={lookupBusy || !lookupCode.trim()}
            onClick={() => void runLookup()}
          >
            {lookupBusy ? "Đang tra…" : "Kiểm tra"}
          </Button>
        }
      >
        <p className="mb-3 text-left text-sm text-ink/65">
          Nhập mã dạng <strong>SQ-VMH-XXXX</strong> in trên phiếu PNG / email.
        </p>
        <input
          className="w-full rounded-xl border border-ink/10 bg-white px-3 py-2 font-mono text-sm uppercase outline-none ring-brand focus:ring-2"
          placeholder="SQ-VMH-XXXX"
          value={lookupCode}
          onChange={(e) => setLookupCode(e.target.value)}
        />
        {lookupResult ? (
          <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-brand-soft/80 p-3 text-left text-sm text-ink">
            {lookupResult}
          </pre>
        ) : null}
      </Modal>
    </ScreenShell>
  );
}
