"use client";

import { Button } from "@/frontend/components/ui/button";

export default function PublicPassportError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-xl font-semibold">We couldn&apos;t load this passport</h1>
      <p className="text-sm text-muted-foreground">Something went wrong on our side. Please try again.</p>
      <Button className="min-h-[44px]" onClick={() => reset()}>
        Try again
      </Button>
    </main>
  );
}
