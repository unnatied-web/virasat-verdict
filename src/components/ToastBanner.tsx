"use client";

import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

export interface ToastNotice {
  id: number;
  message: string;
  tone: "info" | "success" | "error";
}

interface ToastBannerProps {
  toast: ToastNotice | null;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  if (!toast) return null;

  const toneStyles =
    toast.tone === "error"
      ? "border-[#6B141E] bg-[#FDF2F3] text-[#6B141E]"
      : toast.tone === "success"
        ? "border-[#2D5A3D] bg-[#F2F7F4] text-[#2D5A3D]"
        : "border-[#9C7A42] bg-[#FFFDF9] text-[#14110F]";

  return (
    <div
      role={toast.tone === "error" ? "alert" : "status"}
      aria-live="polite"
      className="fixed inset-x-4 bottom-4 z-[60] sm:left-auto sm:right-6 sm:bottom-6 sm:w-full sm:max-w-md"
    >
      <div
        className={`flex items-start gap-3 border px-4 py-3.5 text-xs shadow-xl ${toneStyles}`}
      >
        {toast.tone === "error" ? (
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0"
            strokeWidth={1.6}
          />
        ) : toast.tone === "success" ? (
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0"
            strokeWidth={1.6}
          />
        ) : (
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#9C7A42]" strokeWidth={1.6} />
        )}
        <p className="min-w-0 flex-1 leading-relaxed font-medium">
          {toast.message}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="shrink-0 cursor-pointer p-0.5 opacity-70 transition-opacity hover:opacity-100"
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.6} />
        </button>
      </div>
    </div>
  );
}
