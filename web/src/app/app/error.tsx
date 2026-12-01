"use client";

import { Button, EmptyState } from "@/campus";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid min-h-[70dvh] place-items-center px-6">
      <EmptyState
        module="notices"
        title="This page didn't load"
        body="We couldn't reach the school's data just now. Your work is saved. Try again in a moment."
        action={<Button icon="refresh" onClick={reset}>Try again</Button>}
      />
    </div>
  );
}
