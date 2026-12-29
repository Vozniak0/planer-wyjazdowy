import React, { Suspense } from "react";
import { TripProvider } from "@/components/providers/TripProvider";
import { BottomNav } from "@/components/ui/BottomNav";

async function TripShell({
  params,
  children,
}: {
  params: Promise<{ tripId: string }>;
  children: React.ReactNode;
}) {
  const { tripId } = await params;
  return (
    <TripProvider tripId={tripId}>
      <div className="min-h-dvh pb-24">{children}</div>
      <BottomNav tripId={tripId} />
    </TripProvider>
  );
}

export default function TripLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tripId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center text-sm text-[var(--text-secondary)]">
          Wczytywanie wyjazdu...
        </div>
      }
    >
      <TripShell params={params}>{children}</TripShell>
    </Suspense>
  );
}
