import Link from "next/link";
import { LogoMark } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[1fr_1.1fr] lg:p-2">
      <main className="flex flex-col bg-bg px-6 py-8 sm:px-12 lg:rounded-2xl lg:border lg:border-line lg:shadow-[var(--shadow-card)]">
        <Link href="/" className="flex items-center gap-2.5 self-start">
          <LogoMark />
          <span className="title2">Campus</span>
        </Link>
        <div className="page-in mx-auto my-auto w-full max-w-[380px] py-16">{children}</div>
        <p className="body3 text-ink-3">Protected by one-time codes. We never ask for your password.</p>
      </main>
      <aside className="relative hidden overflow-hidden lg:block">
        <div className="absolute inset-0 grid place-items-center p-16">
          <div className="max-w-md">
            <p className="moment1">Good morning,<br /><em className="accent-italic">principal.</em></p>
            <p className="body1 mt-6 text-ink-2">Today&apos;s attendance, pending approvals and fee collections are waiting on your dashboard.</p>
            <div className="mt-12 grid grid-cols-3 gap-4">
              {[["94%", "present today", "var(--module-attendance)"], ["12", "approvals", "var(--module-notices)"], ["₹8.4L", "collected", "var(--module-fees)"]].map(([value, label, color]) => (
                <div key={label} className="cp-card">
                  <span className="mb-5 block size-2 rounded-full" style={{ background: color }} />
                  <div className="title1 cp-num">{value}</div>
                  <div className="body3 mt-1.5 text-ink-2">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
