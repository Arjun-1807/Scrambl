import { useEffect, useRef, type ReactNode } from "react";
import { useGestures } from "../lib/gestures";
import { IconX } from "./Icons";

export default function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", h, true);
    return () => window.removeEventListener("keydown", h, true);
  }, [open, onClose]);
  const head = useRef<HTMLDivElement>(null);
  useGestures(head, { onSwipe: (d) => d === "down" && onClose() });
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid max-sm:items-end place-items-center bg-black/60 backdrop-blur-sm sm:p-4" onMouseDown={onClose}>
      <div
        className={`card w-full ${wide ? "max-w-3xl" : "max-w-md"} max-h-[90dvh] overflow-auto overscroll-contain fade-in shadow-2xl max-sm:rounded-b-none max-sm:max-w-none max-sm:pb-[env(safe-area-inset-bottom)] sheet-up`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div ref={head} className="sm:hidden flex justify-center pt-2 -mb-2 touch-none">
          <div className="w-10 h-1.5 rounded-full bg-line" />
        </div>
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <div className="font-semibold text-lg">{title}</div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <IconX size={16} />
          </button>
        </div>
        <div className="px-5 pb-5">{children}</div>
      </div>
    </div>
  );
}
