"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Banner, Button, OtpInput, TextField } from "@/campus";
import { authClient } from "@/lib/auth-client";

type Step = { kind: "email" } | { kind: "code"; email: string };

export function LoginForm({ isNew, next }: { isNew: boolean; next: string }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>({ kind: "email" });
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [pending, startTransition] = useTransition();

  function sendCode(email: string) {
    setError(null);
    startTransition(async () => {
      const { error } = await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" });
      if (error) {
        setError(error.status === 429 ? "Too many codes requested. Wait a minute, then try again." : "We couldn't send a code to that address. Check it and try again.");
        return;
      }
      setStep({ kind: "code", email });
    });
  }

  function verify(email: string, otp: string) {
    setError(null);
    startTransition(async () => {
      const { error } = await authClient.signIn.emailOtp({ email, otp });
      if (error) {
        setError("That code didn't work. Check the latest email or send a new code.");
        setAttempt((n) => n + 1);
        return;
      }
      router.replace(next);
      router.refresh();
    });
  }

  if (step.kind === "code") {
    return (
      <div>
        <h1 className="moment2">Check your email</h1>
        <p className="body1 mt-3 text-ink-2">
          We sent a 6-digit code to <span className="font-medium text-ink">{step.email}</span>. It works for 5 minutes.
        </p>
        <div className="mt-8">
          <OtpInput key={attempt} label="Sign-in code" onComplete={(code) => verify(step.email, code)} />
        </div>
        {error && <div className="mt-4"><Banner tone="error">{error}</Banner></div>}
        <div className="mt-8 flex flex-col gap-3">
          {pending && <Button block loading disabled>Signing in</Button>}
          <Button variant="ghost" block disabled={pending} onClick={() => sendCode(step.email)}>Send a new code</Button>
          <Button variant="ghost" block disabled={pending} onClick={() => setStep({ kind: "email" })}>Use a different email</Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        sendCode(String(new FormData(e.currentTarget).get("email")).trim().toLowerCase());
      }}
    >
      <h1 className="moment2">{isNew ? "Start your school" : "Welcome back"}</h1>
      <p className="body1 mt-3 text-ink-2">{isNew ? "Enter your work email. We'll send a code, then you'll name your school." : "Enter your email and we'll send you a sign-in code."}</p>
      <div className="web mt-10 flex flex-col gap-5">
        <TextField name="email" type="email" label="Email" placeholder="you@school.edu.np" autoComplete="email" autoFocus required icon="mail" />
        {error && <Banner tone="error">{error}</Banner>}
        <Button type="submit" block size="lg" loading={pending}>Continue with email</Button>
        <>
            <div className="flex items-center gap-3 text-ink-3">
              <span className="h-px flex-1 bg-line" />
              <span className="label2">or</span>
              <span className="h-px flex-1 bg-line" />
            </div>
            <Link href="/coming-soon" className="cp-btn cp-btn--secondary cp-btn--lg cp-btn--block">
              <span>Continue with <span className="text-[#4285F4]">G</span><span className="text-[#EA4335]">o</span><span className="text-[#FBBC05]">o</span><span className="text-[#4285F4]">g</span><span className="text-[#34A853]">l</span><span className="text-[#EA4335]">e</span></span>
            </Link>
        </>
      </div>
    </form>
  );
}
