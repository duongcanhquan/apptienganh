"use client";

import { motion } from "framer-motion";
import { VietMyLogo } from "@/components/BrandLogos";
import { Button } from "@/components/ui/Button";

type Props = {
  open: boolean;
  errors: string[];
  feedbackVi?: string;
  highlight?: string | null;
  onRetry: () => void;
};

export function HoldItOverlay({
  open,
  errors,
  feedbackVi,
  highlight,
  onRetry,
}: Props) {
  if (!open) return null;

  return (
    <motion.div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-rose-950/55 p-4 backdrop-blur-[2px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <motion.div
        className="w-full max-w-md rounded-3xl border-2 border-rose-300 bg-white p-5 shadow-2xl"
        initial={{ scale: 0.92, x: 0 }}
        animate={{
          scale: 1,
          x: [0, -8, 8, -6, 6, 0],
        }}
        transition={{ duration: 0.55 }}
      >
        <div className="mb-3 flex justify-center">
          <VietMyLogo size="xs" className="!h-12" />
        </div>
        <p className="font-display text-center text-xs font-black uppercase tracking-[0.2em] text-accent">
          CHỜ ĐÃ! · HOLD IT!
        </p>
        <h3 className="font-display mt-2 text-center text-2xl font-black text-ink">
          Phát âm cần chỉnh ngay
        </h3>
        {highlight ? (
          <p className="mt-3 rounded-xl bg-amber-100 px-3 py-2 text-center font-display text-lg font-bold text-amber-900">
            {highlight}
          </p>
        ) : null}
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink/80">
          {errors.slice(0, 3).map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
        {feedbackVi ? (
          <p className="mt-3 text-sm font-medium text-brand">{feedbackVi}</p>
        ) : null}
        <Button className="mt-5 w-full" onClick={onRetry}>
          Đọc lại ngay
        </Button>
      </motion.div>
    </motion.div>
  );
}
