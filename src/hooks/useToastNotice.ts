"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ToastNotice } from "@/components/ToastBanner";

export type NotifyFn = (message: string, tone?: ToastNotice["tone"]) => void;

export function useToastNotice() {
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const timerRef = useRef<number | null>(null);

  const dismissToast = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const notify: NotifyFn = useCallback((message, tone = "info") => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    setToast({ id: Date.now(), message, tone });
    timerRef.current = window.setTimeout(() => {
      setToast(null);
      timerRef.current = null;
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return { toast, notify, dismissToast };
}
