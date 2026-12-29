"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { Participant, TripBundle } from "@/types/trip";
import {
  getStoredParticipantId,
  loadTripAccess,
} from "@/lib/repository/tripRepository";
import { getSupabaseClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/providers/AuthProvider";

interface TripContextValue {
  bundle: TripBundle | null;
  loading: boolean;
  accessStatus: "loading" | "ok" | "forbidden" | "not_found";
  isOwner: boolean;
  isDemo: boolean;
  currentParticipant: Participant | null;
  refresh: () => Promise<void>;
}

const TripContext = createContext<TripContextValue>({
  bundle: null,
  loading: true,
  accessStatus: "loading",
  isOwner: false,
  isDemo: false,
  currentParticipant: null,
  refresh: async () => {},
});

export function TripProvider({
  tripId,
  children,
}: {
  tripId: string;
  children: React.ReactNode;
}) {
  const { user, loading: authLoading } = useAuth();
  const [bundle, setBundle] = useState<TripBundle | null>(null);
  const [accessStatus, setAccessStatus] = useState<
    "loading" | "ok" | "forbidden" | "not_found"
  >("loading");
  const [isOwner, setIsOwner] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [currentParticipant, setCurrentParticipant] =
    useState<Participant | null>(null);

  const refresh = useCallback(async () => {
    const res = await loadTripAccess(tripId);
    if (res.status !== "ok") {
      setBundle(null);
      setIsOwner(false);
      setIsDemo(false);
      setCurrentParticipant(null);
      setAccessStatus(res.status);
      return;
    }

    setBundle(res.bundle);
    setIsOwner(res.isOwner);
    setIsDemo(res.isDemo);
    setAccessStatus("ok");

    if (res.bundle.participants.length > 0) {
      const byUser = user
        ? res.bundle.participants.find((p) => p.user_id === user.id)
        : undefined;
      const storedId = getStoredParticipantId(tripId);
      const found =
        byUser ??
        res.bundle.participants.find((p) => p.id === storedId) ??
        res.bundle.participants[0];
      setCurrentParticipant(found);
    } else {
      setCurrentParticipant(null);
    }
  }, [tripId, user]);

  useEffect(() => {
    if (authLoading) return;
    void refresh();
  }, [authLoading, refresh]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase || accessStatus !== "ok" || isDemo) return;
    const tables = [
      "trips",
      "participants",
      "schedule_items",
      "expenses",
      "expense_splits",
      "settlements",
      "polls",
      "poll_options",
      "poll_votes",
      "checklist_lists",
      "checklist_items",
      "custom_tables",
      "custom_table_columns",
      "custom_table_rows",
      "notes",
    ];
    let channel = supabase.channel(`trip:${tripId}`);
    for (const table of tables) {
      channel = channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        () => {
          void refresh();
        }
      );
    }
    channel.subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [tripId, accessStatus, isDemo, refresh]);

  return (
    <TripContext.Provider
      value={{
        bundle,
        loading: authLoading || accessStatus === "loading",
        accessStatus,
        isOwner,
        isDemo,
        currentParticipant,
        refresh,
      }}
    >
      {children}
    </TripContext.Provider>
  );
}

export function useTrip() {
  return useContext(TripContext);
}
