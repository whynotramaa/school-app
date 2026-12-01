"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Banner, Button, OtpInput, TextField } from "@/campus";
import { authClient } from "@/lib/auth-client";
import { verifyTwoFactor } from "../actions";

export function VerifyForm() {
  const router = useRouter();
  const [recovery, setRecovery] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [pending, startTransition] = useTransition();

  function verify(code: string) {
    setError(null);
    startTransition(async () => {
      const result = await verifyTwoFactor({ code });
      if (!result.ok) {
        setError(result.error);
        setAttempt((n) => n + 1);
        return;
      }
      router.replace("/app");
      router.refresh();
    });
  }

  return (
    <div>
      <h1 className="moment2">Two-step login</h1>
      <p className="body1 mt-3 text-ink-2">{recovery ? "Enter one of your recovery codes. Each works once." : "Enter the 6-digit code from your authenticator app."}</p>
      <div className="mt-8">
        {recovery ? (
          <form onSubmit={(e) => { e.preventDefault(); verify(String(new FormData(e.currentTarget).get("code"))); }} className="flex flex-col gap-6">
            <TextField name="code" label="Recovery code" placeholder="1a2b3-c4d5e" autoComplete="off" autoFocus required />
            <Button type="submit" block size="lg" loading={pending}>Continue</Button>
          </form>
        ) : (
          <OtpInput key={attempt} label="Authenticator code" onComplete={verify} />
        )}
      </div>
      {error && <div className="mt-4"><Banner tone="error">{error}</Banner></div>}
      <div className="mt-8 flex flex-col gap-3">
        {pending && !recovery && <Button block loading disabled>Checking</Button>}
        <Button variant="ghost" block disabled={pending} onClick={() => { setRecovery((r) => !r); setError(null); }}>{recovery ? "Use authenticator code" : "Use a recovery code"}</Button>
        <Button
          variant="ghost"
          block
          disabled={pending}
          onClick={async () => {
            await authClient.signOut();
            router.replace("/login");
            router.refresh();
          }}
        >
          Sign out
        </Button>
      </div>
    </div>
  );
}
