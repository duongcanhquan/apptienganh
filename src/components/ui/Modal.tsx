import type { ReactNode } from "react";
import { VietMyLogo } from "@/components/BrandLogos";
import { Button } from "./Button";

type Props = {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose?: () => void;
  actions?: ReactNode;
};

export function Modal({ open, title, children, onClose, actions }: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-3xl border border-white/70 bg-white/95 p-6 shadow-2xl shadow-blue-900/15 backdrop-blur-md md:p-8"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <VietMyLogo size="sm" className="!h-12 shrink-0" />
          <h2 className="min-w-0 flex-1 font-display text-xl font-black text-brand md:text-2xl">
            {title}
          </h2>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-brand-soft px-3 py-1 text-lg font-bold text-brand"
              aria-label="Đóng"
            >
              ×
            </button>
          ) : null}
        </div>
        <div className="text-lg leading-relaxed text-ink/80">{children}</div>
        {actions ? <div className="mt-6 flex flex-wrap gap-3">{actions}</div> : null}
      </div>
    </div>
  );
}

export function ConfirmHomeModal({
  open,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      open={open}
      title="Thoát giữa chừng?"
      onClose={onCancel}
      actions={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Tiếp tục chơi
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            Về trang chủ
          </Button>
        </>
      }
    >
      Phần đang chơi dở sẽ không được tính điểm. Bạn chắc chắn muốn thoát?
    </Modal>
  );
}
