"use client";

import { useCallback, useMemo, useState } from "react";
import { loadInboxReadMap, saveInboxReadMap } from "@/lib/accountStorage";
import { UserAccount } from "@/lib/types";

export function useInboxReadState(currentUser: UserAccount | null) {
  const [threadReadState, setThreadReadState] = useState<{
    userId: string | null;
    map: Record<string, string>;
  }>({ userId: null, map: {} });

  const threadReadMap = useMemo(() => {
    if (!currentUser) return {};
    if (threadReadState.userId === currentUser.id) return threadReadState.map;
    return loadInboxReadMap(currentUser.id);
  }, [currentUser, threadReadState]);

  const handleMarkThreadRead = useCallback(
    (threadKey: string, readAtIso: string) => {
      if (!currentUser) return;
      setThreadReadState((prev) => {
        const base =
          prev.userId === currentUser.id
            ? prev.map
            : loadInboxReadMap(currentUser.id);
        const existing = base[threadKey];
        if (existing && Date.parse(existing) >= Date.parse(readAtIso)) {
          return prev.userId === currentUser.id
            ? prev
            : { userId: currentUser.id, map: base };
        }
        const nextMap = { ...base, [threadKey]: readAtIso };
        saveInboxReadMap(currentUser.id, nextMap);
        return { userId: currentUser.id, map: nextMap };
      });
    },
    [currentUser]
  );

  return { threadReadMap, handleMarkThreadRead };
}
