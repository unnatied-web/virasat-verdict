"use client";

import { Dispatch, SetStateAction, useEffect } from "react";
import { getCurrentUser, loadMessages } from "@/lib/accountStorage";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabaseClient";
import { fetchLiveListingsFromSupabase, fetchMessagesFromSupabase, getSupabaseCurrentUser, subscribeToMessagesInSupabase } from "@/lib/supabaseData";
import { loadListings } from "@/lib/storage";
import { ArtifactListing, DirectMessage, UserAccount } from "@/lib/types";

interface VaultHydrationSetters {
  currentUserId?: string;
  setListings: Dispatch<SetStateAction<ArtifactListing[]>>;
  setCurrentUser: Dispatch<SetStateAction<UserAccount | null>>;
  setActiveCity: Dispatch<SetStateAction<string>>;
  setMessages: Dispatch<SetStateAction<DirectMessage[]>>;
}

export function useVaultHydration({
  currentUserId,
  setListings,
  setCurrentUser,
  setActiveCity,
  setMessages,
}: VaultHydrationSetters) {
  useEffect(() => {
    let active = true;

    async function hydrateVault() {
      if (isSupabaseConfigured) {
        const [liveListings, user] = await Promise.all([
          fetchLiveListingsFromSupabase(),
          getSupabaseCurrentUser(),
        ]);
        if (!active) return;

        setListings(liveListings);
        if (user) {
          setCurrentUser(user);
          setActiveCity(user.city);
          const liveMessages = await fetchMessagesFromSupabase();
          if (active) setMessages(liveMessages);
        }
      } else {
        const localListings = loadListings().map((item) => ({
          ...item,
          isSample: item.id.startsWith("vv-00"),
        }));
        if (!active) return;
        setListings(localListings);
        setMessages(loadMessages());
        const user = getCurrentUser();
        if (user) {
          setCurrentUser(user);
          setActiveCity(user.city);
        }
      }
    }

    void hydrateVault();

    const supabase = isSupabaseConfigured ? getSupabaseClient() : null;
    const authSub = supabase?.auth.onAuthStateChange((event) => {
      if (!active) return;
      if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        window.setTimeout(() => {
          if (!active) return;
          void (async () => {
            const verifiedUser = await getSupabaseCurrentUser();
            if (!active || !verifiedUser) return;
            setCurrentUser(verifiedUser);
            setActiveCity(verifiedUser.city);
            const [liveListings, liveMessages] = await Promise.all([
              fetchLiveListingsFromSupabase(),
              fetchMessagesFromSupabase(),
            ]);
            if (active) {
              setListings(liveListings);
              setMessages(liveMessages);
            }
          })();
        }, 0);
      }
    });

    return () => {
      active = false;
      authSub?.data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !currentUserId) return;
    return subscribeToMessagesInSupabase((incoming) => {
      setMessages((prev) =>
        prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
      );
    });
  }, [currentUserId, setMessages]);
}
