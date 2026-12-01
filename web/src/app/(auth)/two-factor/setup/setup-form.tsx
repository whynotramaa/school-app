"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Banner, Button, OtpInput } from "@/campus";
import { confirmTwoFactor } from "../actions";

export function SetupForm({ secret, children }: { secret: string; children: React.ReactNode }) {
  const router = useRouter();
  const [codes, setCodes] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [pending, startTransition] = useTransition();

  function confirm(code: string) {
    setError(null);
    startTransition(async () => {
      const result = await confirmTwoFactor({ code });
      if (!result.ok) {
        setError(result.error);
        setAttempt((n) => n + 1);
        return;
      }
      setCodes(result.data);
    });
  }

  if (codes) {
    return (
      <div>
        <h1 className="moment2">Save your recovery codes</h1>
        <p className="body1 mt-3 text-ink-2">Each code works once if you lose your phone. We show them only now, so store them somewhere safe.</p>
        <ul className="cp-card cp-num mt-8 grid grid-cols-2 gap-x-6 gap-y-3 font-mono">
          {codes.map((c) => <li key={c}>{c}</li>)}
        </ul>
        <div className="mt-8 flex flex-col gap-3">
          <Button variant="secondary" block onClick={() => navigator.clipboard.writeText(codes.join("\n"))}>Copy codes</Button>
          <Button block size="lg" onClick={() => { router.replace("/app"); router.refresh(); }}>I saved them, continue</Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="moment2">Set up two-step login</h1>
      <p className="body1 mt-3 text-ink-2">Your role needs a second step at sign-in. Scan the code with an authenticator app such as Google Authenticator or Authy.</p>
      <div className="mt-8 flex justify-center">{children}</div>
      <p className="body3 mt-6 text-ink-2">Can&apos;t scan it? Enter this key in the app instead.</p>
      <p className="cp-num mt-2 break-all font-mono text-ink">{secret}</p>
      <div className="mt-8">
        <OtpInput key={attempt} label="6-digit code from the app" onComplete={confirm} />
      </div>
      {error && <div className="mt-4"><Banner tone="error">{error}</Banner></div>}
      {pending && <div className="mt-8"><Button block loading disabled>Checking</Button></div>}
    </div>
  );
}
