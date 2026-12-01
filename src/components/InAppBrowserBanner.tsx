"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import {
  assessHardwareGate,
  copyTextToClipboard,
  isLikelyInAppBrowser,
} from "@/lib/mediaHardware";

function readInAppGate(): { open: boolean; message: string } {
  if (typeof window === "undefined") {
    return { open: false, message: "" };
  }
  if (!isLikelyInAppBrowser()) {
    return { open: false, message: "" };
  }
  const gate = assessHardwareGate();
  return {
    open: true,
    message:
      gate.messageVi ||
      "Trình duyệt nhúng thường chặn Micro. Hãy mở bằng Chrome hoặc Safari.",
  };
}

/**
 * Persistent guard for Zalo/Facebook/TikTok WebViews — mic/camera often blocked.
 * Hydration-safe: initial state closed on server, then client gate on first interaction / mount via lazy init.
 */
export function InAppBrowserBanner() {
  const [gate] = useState(readInAppGate);
  const [open, setOpen] = useState(gate.open);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  return (
    <Modal
      open={open}
      title="Mở bằng Chrome / Safari"
      onClose={() => setOpen(false)}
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
          <Button onClick={() => setOpen(false)}>Đã hiểu</Button>
        </>
      }
    >
      <p className="text-left text-sm leading-relaxed text-[#475569]">
        {gate.message}
      </p>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-left text-sm text-[#64748B]">
        <li>Chạm menu ⋯ trong Zalo/Facebook/TikTok.</li>
        <li>Chọn “Mở bằng trình duyệt” (Chrome/Safari).</li>
        <li>Cho phép Micro &amp; Camera, rồi bắt đầu lại bài test.</li>
      </ol>
    </Modal>
  );
}
