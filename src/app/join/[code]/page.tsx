import React, { Suspense } from "react";
import { JoinClient } from "@/components/trip/JoinClient";

async function JoinLoader({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <JoinClient code={code} />;
}

export default function JoinPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center text-sm text-[var(--text-secondary)]">
          Wczytywanie...
        </div>
      }
    >
      <JoinLoader params={params} />
    </Suspense>
  );
}
