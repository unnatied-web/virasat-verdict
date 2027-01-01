import { getSupabaseClient } from "@/lib/supabaseClient";
import { DirectMessage } from "@/lib/types";
import { MessageRow, mapMessageRow } from "./helpers";

export async function fetchMessagesFromSupabase(): Promise<DirectMessage[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .order("created_at", { ascending: true });

  if (error || !data) {
    return [];
  }

  return (data as MessageRow[]).map(mapMessageRow);
}

export async function insertMessageToSupabase(
  input: Omit<DirectMessage, "id" | "createdAt">
): Promise<DirectMessage> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      ...input,
      id: `msg-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
  }

  const { data, error } = await supabase
    .from("messages")
    .insert({
      listing_id: input.listingId,
      listing_title: input.listingTitle,
      buyer_id: input.buyerId,
      sender_id: input.senderId,
      sender_name: input.senderName,
      sender_role: input.senderRole,
      sender_city: input.senderCity,
      sender_email: input.senderEmail ?? null,
      sender_phone: input.senderPhone || null,
      text: input.text,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Could not send message.");
  }

  return mapMessageRow(data as MessageRow);
}

export function subscribeToMessagesInSupabase(
  onInsert: (message: DirectMessage) => void
): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};

  const channel = supabase
    .channel("virasat-messages-realtime")
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "messages" },
      (payload) => {
        const row = payload.new as MessageRow | undefined;
        if (!row?.id) return;
        onInsert(mapMessageRow(row));
      }
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
