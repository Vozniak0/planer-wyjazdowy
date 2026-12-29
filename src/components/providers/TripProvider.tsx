"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
  patchBundle: (updater: (prev: TripBundle) => TripBundle) => void;
}

const TripContext = createContext<TripContextValue>({
  bundle: null,
  loading: true,
  accessStatus: "loading",
  isOwner: false,
  isDemo: false,
  currentParticipant: null,
  refresh: async () => {},
  patchBundle: () => {},
});

const DIRECT_TRIP_TABLES = [
  "participants",
  "schedule_items",
  "expenses",
  "settlements",
  "polls",
  "checklist_lists",
  "checklist_items",
  "custom_tables",
  "notes",
] as const;

const CHILD_TABLES = [
  "expense_splits",
  "poll_options",
  "poll_votes",
  "custom_table_columns",
  "custom_table_rows",
] as const;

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
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const patchBundle = useCallback(
    (updater: (prev: TripBundle) => TripBundle) => {
      setBundle((prev) => (prev ? updater(prev) : prev));
    },
    []
  );

  useEffect(() => {
    if (authLoading) return;
    void refresh();
  }, [authLoading, refresh]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase || accessStatus !== "ok" || isDemo) return;

    // Debounce bursts (e.g. creating a table + 3 columns or expense + 6 splits)
    // so they collapse into a single refetch instead of a request storm.
    const scheduleRefresh = () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        debounceTimerRef.current = null;
        void refresh();
      }, 180);
    };

    let channel = supabase
      .channel(`trip:${tripId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "trips", filter: `id=eq.${tripId}` },
        scheduleRefresh
      );

    for (const table of DIRECT_TRIP_TABLES) {
      channel = channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table,
          filter: `trip_id=eq.${tripId}`,
        },
        scheduleRefresh
      );
    }

    for (const table of CHILD_TABLES) {
      channel = channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        scheduleRefresh
      );
    }

    channel.subscribe();
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      void supabase.removeChannel(channel);
    };
  }, [tripId, accessStatus, isDemo, refresh]);

  const contextValue = useMemo(
    () => ({
      bundle,
      loading: authLoading || accessStatus === "loading",
      accessStatus,
      isOwner,
      isDemo,
      currentParticipant,
      refresh,
      patchBundle,
    }),
    [
      bundle,
      authLoading,
      accessStatus,
      isOwner,
      isDemo,
      currentParticipant,
      refresh,
      patchBundle,
    ]
  );

  return (
    <TripContext.Provider value={contextValue}>{children}</TripContext.Provider>
  );
}

export function useTrip() {
  return useContext(TripContext);
}
