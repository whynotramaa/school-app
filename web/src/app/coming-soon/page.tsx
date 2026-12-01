import type { Metadata } from "next";
import Link from "next/link";
import { Archivo } from "next/font/google";
import { ModuleIcon } from "@/campus";

const display = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = { title: "Google sign-in is coming soon" };

export default function ComingSoon() {
  return (
    <main className={`${display.variable} banner relative grid min-h-dvh place-items-center overflow-hidden px-6 py-16 text-white`}>
      <div aria-hidden className="banner-rings" />
      <div aria-hidden className="banner-grain" />

      <div className="relative flex w-full max-w-3xl flex-col items-center text-center">
        <p className="flex flex-col items-center leading-none">
          <span className="text-[22px] font-bold tracking-[-0.02em]">campus</span>
          <span className="serif mt-1 text-[17px] text-[#fffdb4]">sign-in</span>
        </p>

        <div className="rise my-12" style={{ "--i": 1 } as React.CSSProperties}>
          <ModuleIcon name="messages" size={168} />
        </div>

        <h1 className="banner-display text-[clamp(72px,16vw,168px)]">Google sign-in</h1>
        <p className="banner-display mt-3 text-[clamp(28px,5.5vw,60px)]">
          is landing <span className="serif normal-case tracking-normal text-[#fffdb4]">soon</span>
        </p>
        <p className="body1 mt-8 max-w-md text-white/70">Until then, sign in with your email. We send a 6-digit code and you&apos;re in.</p>

        <Link href="/login" className="mt-12 inline-flex items-center gap-2 text-[15px] font-semibold tracking-[0.08em] uppercase transition-opacity hover:opacity-80">
          Sign in with email <span aria-hidden>›</span>
        </Link>
      </div>
    </main>
  );
}
