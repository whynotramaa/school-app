"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Banner, Button, OtpInput, StatusPill } from "@/campus";
import { regenerateRecoveryCodes } from "../../../(auth)/two-factor/actions";

export function SecurityClient({ enabled, since, recoveryLeft }: { enabled: boolean; since: string | null; recoveryLeft: number }) {
  const [asking, setAsking] = useState(false);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [pending, startTransition] = useTransition();

  function regenerate(code: string) {
    setError(null);
    startTransition(async () => {
      const result = await regenerateRecoveryCodes({ code });
      if (!result.ok) {
        setError(result.error);
        setAttempt((n) => n + 1);
        return;
      }
      setCodes(result.data);
      setAsking(false);
    });
  }

  return (
    <div className="flex flex-col gap-10">
      <div className="cp-card flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div>
          <p className="label1 flex items-center gap-3">
            Authenticator app
            <StatusPill status={enabled ? "approved" : "pending"}>{enabled ? "On" : "Off"}</StatusPill>
          </p>
          <p className="body3 mt-1.5 text-ink-2">{enabled ? `Turned on ${since}. ${recoveryLeft} recovery codes left.` : "Add a second step to protect this account."}</p>
        </div>
        {!enabled && <Link href="/two-factor/setup" className="cp-btn cp-btn--primary">Set up</Link>}
      </div>

      {enabled && (
        <section>
          <h2 className="title2">Recovery codes</h2>
          <p className="body2 mt-2 text-ink-2">Generate a fresh set if you are running low or lost the old list. The old codes stop working.</p>
          {codes ? (
            <>
              <ul className="cp-card cp-num mt-6 grid grid-cols-2 gap-x-6 gap-y-3 font-mono">
                {codes.map((c) => <li key={c}>{c}</li>)}
              </ul>
              <div className="mt-6"><Button variant="secondary" onClick={() => navigator.clipboard.writeText(codes.join("\n"))}>Copy codes</Button></div>
            </>
          ) : asking ? (
            <div className="mt-6 flex flex-col gap-4">
              <OtpInput key={attempt} label="Enter your current authenticator code" onComplete={regenerate} />
              {error && <Banner tone="error">{error}</Banner>}
              {pending && <Button loading disabled>Checking</Button>}
            </div>
          ) : (
            <div className="mt-6"><Button variant="secondary" onClick={() => setAsking(true)}>Regenerate recovery codes</Button></div>
          )}
        </section>
      )}
    </div>
  );
}
