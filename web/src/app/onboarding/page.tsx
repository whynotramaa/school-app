import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireSession } from "@/server/context";
import { db } from "@/db";
import { member } from "@/db/schema";
import { eq } from "drizzle-orm";
import { todayBs } from "@campus/core/bs";
import { OnboardingForm } from "./onboarding-form";
import { LogoMark } from "@/components/logo";

export const metadata: Metadata = { title: "Set up your school" };

export default async function OnboardingPage() {
  const session = await requireSession();
  const [existing] = await db.select({ id: member.id }).from(member).where(eq(member.userId, session.user.id)).limit(1);
  if (existing) redirect("/app");
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-4 py-16">
      <div className="page-in w-full max-w-[520px]">
        <div className="mb-10 flex items-center gap-2.5">
          <LogoMark />
          <span className="title2">Campus</span>
        </div>
        <OnboardingForm defaultName={session.user.name} currentBsYear={todayBs().year} />
      </div>
    </div>
  );
}
